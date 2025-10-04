import os
import pandas as pd
import logging
from typing import Dict, Any, List

class ExcelParser:
    def __init__(self):
        """
        Initialize the Excel parser with logging and configuration
        """
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
        )
        self.logger = logging.getLogger(__name__)

    def _detect_sheet_names(self, file_path: str) -> List[str]:
        """
        Detect sheet names in an Excel file
        """
        try:
            xls = pd.ExcelFile(file_path)
            return xls.sheet_names
        except Exception as e:
            self.logger.error(f"Error detecting sheet names: {e}")
            return []

    def _parse_sheet(self, file_path: str, sheet_name: str) -> Dict[str, Any]:
        """
        Parse a specific sheet from an Excel file
        """
        try:
            df = pd.read_excel(file_path, sheet_name=sheet_name)
            
            # Convert DataFrame to list of dictionaries, handling NaN values
            records = df.to_dict(orient='records')
            # Replace NaN with None for JSON serialization
            for record in records:
                for key, value in record.items():
                    if pd.isna(value):
                        record[key] = None
            
            return {
                'sheet_name': sheet_name,
                'total_rows': len(records),
                'columns': list(df.columns),
                'sample_rows': records[:10],  # First 10 rows as sample
                'data_types': {col: str(dtype) if pd.isna(dtype) else str(dtype) for col, dtype in df.dtypes.to_dict().items()}
            }
        except Exception as e:
            self.logger.error(f"Error parsing sheet {sheet_name}: {e}")
            return {
                'sheet_name': sheet_name,
                'error': str(e)
            }

    def parse_excel_file(self, file_path: str) -> Dict[str, Any]:
        """
        Main method to parse an entire Excel file
        """
        try:
            # Validate file exists
            if not os.path.exists(file_path):
                raise FileNotFoundError(f"File not found: {file_path}")

            # Detect sheet names
            sheet_names = self._detect_sheet_names(file_path)

            # Parse each sheet
            parsed_sheets = {
                sheet_name: self._parse_sheet(file_path, sheet_name) 
                for sheet_name in sheet_names
            }

            return {
                'success': True,
                'filename': os.path.basename(file_path),
                'total_sheets': len(sheet_names),
                'sheets': parsed_sheets
            }

        except Exception as e:
            self.logger.error(f"Error parsing Excel file: {e}")
            return {
                'success': False,
                'error': str(e),
                'filename': os.path.basename(file_path) if file_path else 'Unknown'
            }

# Instantiate for import
excel_parser = ExcelParser()
