import os
import logging
from typing import Dict, Any, List
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import json
import tempfile
import sqlite3
from pathlib import Path

# Import our components
from excel_parser.main import ExcelParser
from llm_analyzer.main import LLMAnalyzer

# Load environment variables
from dotenv import load_dotenv
load_dotenv()

# Set up logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    filename=os.getenv('LOG_FILE', 'logs/app.log')
)
logger = logging.getLogger(__name__)

# Initialize components
excel_parser = ExcelParser()
llm_analyzer = LLMAnalyzer()

app = FastAPI(
    title="C2L Consult Python Service",
    description="Python backend service for Excel parsing and LLM analysis",
    version=os.getenv('APP_VERSION', '0.1.0')
)

# Configure CORS
allowed_origins = os.getenv('CORS_ALLOWED_ORIGINS', '').split(',')
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {
        "message": "C2L Consult Python Service is running",
        "version": os.getenv('APP_VERSION', '0.1.0'),
        "debug": os.getenv('DEBUG', 'false')
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "python-backend",
        "components": {
            "excel_parser": "available",
            "llm_analyzer": "available"
        },
        "version": os.getenv('APP_VERSION', '0.1.0')
    }

@app.post("/api/parse-excel")
async def parse_excel_file(file: UploadFile = File(...)):
    """
    Parse an uploaded Excel file and return structured analysis
    """
    try:
        # Validate file type
        if not file.filename.lower().endswith(('.xlsx', '.xls')):
            raise HTTPException(status_code=400, detail="Only Excel files (.xlsx, .xls) are supported")
        
        # Save uploaded file to temporary location
        with tempfile.NamedTemporaryFile(delete=False, suffix=Path(file.filename).suffix) as tmp_file:
            content = await file.read()
            tmp_file.write(content)
            tmp_file_path = tmp_file.name
        
        try:
            # Parse the Excel file
            result = excel_parser.parse_excel_file(tmp_file_path)
            
            # Clean up temporary file
            os.unlink(tmp_file_path)
            
            return JSONResponse(content=result)
            
        except Exception as e:
            # Clean up on error
            if os.path.exists(tmp_file_path):
                os.unlink(tmp_file_path)
            raise e
            
    except Exception as e:
        logger.error(f"Error parsing Excel file: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to parse Excel file: {str(e)}")

@app.post("/api/analyze-product")
async def analyze_product(data: Dict[str, Any]):
    """
    Analyze a product string using LLM for normalization
    """
    try:
        original_string = data.get("original_string")
        context = data.get("context")
        
        if not original_string:
            raise HTTPException(status_code=400, detail="original_string is required")
        
        result = llm_analyzer.analyze_with_llm(original_string, context)
        return result
        
    except Exception as e:
        logger.error(f"Error analyzing product: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to analyze product: {str(e)}")

@app.post("/api/batch-analyze")
async def batch_analyze_products(data: Dict[str, Any]):
    """
    Analyze multiple product strings in batch
    """
    try:
        strings = data.get("strings", [])
        context = data.get("context")
        
        if not strings:
            raise HTTPException(status_code=400, detail="strings array is required")
        
        max_batch_size = int(os.getenv('MAX_BATCH_SIZE', 100))
        if len(strings) > max_batch_size:
            raise HTTPException(status_code=400, detail=f"Batch size limited to {max_batch_size} items")
        
        results = llm_analyzer.batch_analyze(strings, context)
        return {"results": results}
        
    except Exception as e:
        logger.error(f"Error in batch analysis: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to batch analyze: {str(e)}")

@app.post("/api/process-excel-sample")
async def process_excel_sample(data: Dict[str, Any]):
    """
    Process Excel sample data through LLM for schema detection
    """
    try:
        sample_data = data.get("sample_data")
        
        if not sample_data:
            raise HTTPException(status_code=400, detail="sample_data is required")
        
        result = llm_analyzer.process_excel_sample(sample_data)
        return result
        
    except Exception as e:
        logger.error(f"Error processing Excel sample: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to process Excel sample: {str(e)}")

@app.get("/api/cache-stats")
async def get_cache_stats():
    """
    Get statistics about the normalization cache
    """
    try:
        # This would query the SQLite database for cache statistics
        cache_db_path = os.path.join(os.path.dirname(__file__), 'normalization_cache.db')
        
        with sqlite3.connect(cache_db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM normalization_cache")
            total_entries = cursor.fetchone()[0]
            
            cursor.execute("SELECT COUNT(*) FROM normalization_cache WHERE confidence_score > 0.8")
            high_confidence_entries = cursor.fetchone()[0]
        
        return {
            "cache_implementation": "SQLite",
            "cache_location": cache_db_path,
            "total_entries": total_entries,
            "high_confidence_entries": high_confidence_entries
        }
        
    except Exception as e:
        logger.error(f"Error getting cache stats: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get cache stats: {str(e)}")

@app.get("/api/pending-suggestions")
async def get_pending_suggestions(limit: int = 50):
    """
    Get pending normalization suggestions for human review
    """
    try:
        cache_db_path = os.path.join(os.path.dirname(__file__), 'normalization_cache.db')
        
        with sqlite3.connect(cache_db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT original_string, canonical_name, category, confidence_score 
                FROM normalization_cache 
                WHERE confidence_score < 0.7 
                LIMIT ?
            """, (limit,))
            
            suggestions = [
                {
                    "original_string": row[0],
                    "canonical_name": row[1],
                    "category": row[2],
                    "confidence_score": row[3]
                } for row in cursor.fetchall()
            ]
        
        return {
            "pending_suggestions": suggestions,
            "limit": limit
        }
        
    except Exception as e:
        logger.error(f"Error getting pending suggestions: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get pending suggestions: {str(e)}")

if __name__ == "__main__":
    # Run the FastAPI server
    uvicorn.run(
        "main:app",
        host=os.getenv('PYTHON_API_HOST', '0.0.0.0'),
        port=int(os.getenv('PYTHON_API_PORT', 8000)),
        log_level=os.getenv('LOG_LEVEL', 'info').lower(),
        reload=os.getenv('DEBUG', 'false').lower() == 'true'
    )
