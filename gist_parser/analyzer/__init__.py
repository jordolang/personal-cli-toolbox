"""
Code Block Analyzer Package
Provides functionality to analyze code blocks for dependencies and classify them.

This package includes:
- CodeAnalyzer: Main analyzer class
- DependencyDetectionSystem: System for analyzing multiple code blocks
- DependencyType: Enum for dependency types
- CodeBlockClassification: Enum for code block classifications
"""

from .code_analyzer import (
    CodeAnalyzer,
    DependencyDetectionSystem,
    DependencyType,
    CodeBlockClassification
)

__version__ = "1.0.0"
__author__ = "Assistant"
__email__ = "assistant@example.com"
__description__ = "A tool for analyzing code block dependencies and classifying them as independent or dependent"

# Public API
__all__ = [
    'CodeAnalyzer',
    'DependencyDetectionSystem', 
    'DependencyType',
    'CodeBlockClassification',
    'analyze_code_block',
    'bulk_analyze_code_blocks'
]


def analyze_code_block(code: str) -> dict:
    """
    Convenience function to analyze a single code block.
    
    Args:
        code (str): The code block to analyze
        
    Returns:
        dict: Analysis results including classification and dependencies
    """
    analyzer = CodeAnalyzer()
    return analyzer.classify_code_block(code)


def bulk_analyze_code_blocks(code_blocks: list) -> dict:
    """
    Convenience function to analyze multiple code blocks.
    
    Args:
        code_blocks (list): List of code blocks to analyze
        
    Returns:
        dict: Analysis results and summary for all code blocks
    """
    detection_system = DependencyDetectionSystem()
    results = detection_system.analyze_code_blocks(code_blocks)
    summary = detection_system.get_dependency_summary(results)
    
    return {
        'results': results,
        'summary': summary
    }
