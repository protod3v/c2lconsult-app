import os
import logging
from typing import Dict, Any, List
import openai
import sqlite3
import hashlib
import json

class LLMAnalyzer:
    def __init__(self):
        # OpenRouter API Configuration
        self.api_key = os.getenv('OPENROUTER_API_KEY', '')
        self.base_url = os.getenv('OPENROUTER_API_ENDPOINT', 'https://openrouter.ai/api/v1')
        
        # Configure OpenAI-compatible client for OpenRouter
        self.client = openai.OpenAI(
            api_key=self.api_key,
            base_url=self.base_url
        )
        
        # Cache database setup
        self.cache_db_path = os.path.join(os.path.dirname(__file__), '..', 'normalization_cache.db')
        self._setup_cache_db()
        
        # Logging
        logging.basicConfig(level=logging.INFO)
        self.logger = logging.getLogger(__name__)

    def _setup_cache_db(self):
        """Initialize SQLite cache database"""
        with sqlite3.connect(self.cache_db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS normalization_cache (
                    original_hash TEXT PRIMARY KEY,
                    original_string TEXT,
                    canonical_name TEXT,
                    category TEXT,
                    confidence_score REAL,
                    metadata TEXT,
                    last_seen DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            conn.commit()

    def _hash_string(self, string: str) -> str:
        """Generate a consistent hash for caching"""
        return hashlib.md5(string.lower().encode()).hexdigest()

    def _check_cache(self, original_string: str) -> Dict[str, Any] | None:
        """Check if the string is already in the normalization cache"""
        original_hash = self._hash_string(original_string)
        
        with sqlite3.connect(self.cache_db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                SELECT canonical_name, category, confidence_score, metadata 
                FROM normalization_cache 
                WHERE original_hash = ?
            ''', (original_hash,))
            
            result = cursor.fetchone()
            
            if result:
                return {
                    'canonical_name': result[0],
                    'category': result[1],
                    'confidence_score': result[2],
                    'metadata': json.loads(result[3]) if result[3] else {}
                }
        
        return None

    def _update_cache(self, original_string: str, result: Dict[str, Any]):
        """Update or insert a new entry in the normalization cache"""
        original_hash = self._hash_string(original_string)
        
        with sqlite3.connect(self.cache_db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT OR REPLACE INTO normalization_cache 
                (original_hash, original_string, canonical_name, category, confidence_score, metadata)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (
                original_hash, 
                original_string, 
                result.get('canonical_name', ''),
                result.get('category', ''),
                result.get('confidence_score', 0.0),
                json.dumps(result.get('metadata', {}))
            ))
            conn.commit()

    def analyze_with_llm(self, original_string: str, context: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Analyze a product string using OpenRouter LLM (DeepSeek model)
        Checks cache first, then calls LLM if no cached result
        """
        # Check cache first
        cached_result = self._check_cache(original_string)
        if cached_result:
            return cached_result

        try:
            # Prepare prompt for product normalization
            prompt = f"""
            Normalize the following product name and provide additional details:
            Product: {original_string}

            Please provide:
            - Canonical Name (cleaned, standardized version)
            - Category
            - Confidence Score (0.0 - 1.0)
            - Additional Metadata

            Response format:
            {{
                "canonical_name": "...",
                "category": "...",
                "confidence_score": 0.0,
                "metadata": {{...}}
            }}
            """

            response = self.client.chat.completions.create(
                model="deepseek/deepseek-chat",
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": "You are a helpful assistant that normalizes product names."},
                    {"role": "user", "content": prompt}
                ]
            )

            result = json.loads(response.choices[0].message.content)
            
            # Update cache
            self._update_cache(original_string, result)
            
            return result

        except Exception as e:
            self.logger.error(f"LLM Analysis Error: {e}")
            return {
                'canonical_name': original_string,
                'category': 'Unknown',
                'confidence_score': 0.1,
                'metadata': {'error': str(e)}
            }

    def batch_analyze(self, strings: List[str], context: Dict[str, Any] = None) -> List[Dict[str, Any]]:
        """
        Batch process multiple product strings
        """
        return [self.analyze_with_llm(s, context) for s in strings]

    def process_excel_sample(self, sample_data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Process a sample of Excel data to detect schema and potential normalizations
        """
        try:
            # Analyze a subset of data to detect potential schemas
            sample_strings = [str(row.get('name', '')) for row in sample_data[:10]]
            
            normalized_results = self.batch_analyze(sample_strings)
            
            # Detect potential schema
            schema_hints = {
                'columns': list(sample_data[0].keys()) if sample_data else [],
                'sample_normalizations': normalized_results
            }
            
            return {
                'success': True,
                'schema_hints': schema_hints
            }

        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }

# Instantiate for import
llm_analyzer = LLMAnalyzer()
