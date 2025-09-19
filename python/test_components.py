import os
import pytest
from excel_parser.main import ExcelParser
from llm_analyzer.main import LLMAnalyzer

# Utility function to get test file path
def get_test_file_path(filename):
    return os.path.join(os.path.dirname(__file__), 'test_data', filename)

class TestExcelParser:
    def setup_method(self):
        self.parser = ExcelParser()

    def test_detect_sheet_names(self):
        """
        Test detecting sheet names in an Excel file
        """
        test_file = get_test_file_path('sample_sales.xlsx')
        sheet_names = self.parser._detect_sheet_names(test_file)
        
        assert isinstance(sheet_names, list), "Sheet names should be a list"
        assert len(sheet_names) > 0, "At least one sheet should be detected"

    def test_parse_sheet(self):
        """
        Test parsing a specific sheet from an Excel file
        """
        test_file = get_test_file_path('sample_sales.xlsx')
        sheet_result = self.parser._parse_sheet(test_file, 'Sales')
        
        assert 'sheet_name' in sheet_result
        assert 'total_rows' in sheet_result
        assert 'columns' in sheet_result
        assert 'sample_rows' in sheet_result
        assert len(sheet_result['sample_rows']) <= 10

    def test_parse_excel_file(self):
        """
        Test parsing an entire Excel file
        """
        test_file = get_test_file_path('sample_sales.xlsx')
        file_result = self.parser.parse_excel_file(test_file)
        
        assert file_result['success'] is True
        assert 'sheets' in file_result
        assert file_result['total_sheets'] > 0

    def test_nonexistent_file(self):
        """
        Test handling of nonexistent file
        """
        with pytest.raises(FileNotFoundError):
            self.parser.parse_excel_file('/path/to/nonexistent/file.xlsx')

class TestLLMAnalyzer:
    def setup_method(self):
        self.analyzer = LLMAnalyzer()

    def test_hash_string(self):
        """
        Test string hashing method
        """
        test_string = "Test Product"
        hash1 = self.analyzer._hash_string(test_string)
        hash2 = self.analyzer._hash_string(test_string)
        
        assert isinstance(hash1, str), "Hash should be a string"
        assert hash1 == hash2, "Same string should produce same hash"

    def test_analyze_with_llm(self):
        """
        Test product string analysis
        """
        test_string = "Red Wine Cabernet Sauvignon"
        result = self.analyzer.analyze_with_llm(test_string)
        
        assert 'canonical_name' in result
        assert 'category' in result
        assert 'confidence_score' in result
        assert 'metadata' in result

    def test_batch_analyze(self):
        """
        Test batch analysis of product strings
        """
        test_strings = [
            "Red Wine Cabernet Sauvignon", 
            "White Wine Chardonnay", 
            "Craft Beer IPA"
        ]
        results = self.analyzer.batch_analyze(test_strings)
        
        assert len(results) == len(test_strings)
        for result in results:
            assert 'canonical_name' in result
            assert 'category' in result
            assert 'confidence_score' in result

    def test_cache_mechanism(self):
        """
        Test caching mechanism for LLM analysis
        """
        test_string = "Unique Test Product"
        
        # First analysis should call LLM
        first_result = self.analyzer.analyze_with_llm(test_string)
        
        # Second analysis should retrieve from cache
        second_result = self.analyzer.analyze_with_llm(test_string)
        
        assert first_result == second_result, "Cached result should match original"

def test_environment_configuration():
    """
    Verify critical environment variables are set
    """
    assert os.getenv('DEEPSEEK_API_KEY'), "DeepSeek API key must be set"
    assert os.getenv('DEEPSEEK_API_ENDPOINT'), "DeepSeek API endpoint must be set"

if __name__ == "__main__":
    pytest.main([__file__])
