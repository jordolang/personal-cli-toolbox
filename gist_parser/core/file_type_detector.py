"""
File Type Detector Module

Detects file types and scripting languages from filename and content analysis.
Supports various script languages and command patterns.
"""

import re
from typing import Dict, Optional, Tuple
from pathlib import Path


class FileTypeDetector:
    """Detects file types and scripting languages"""
    
    # File extension to language mapping
    EXTENSION_MAP = {
        '.py': 'python',
        '.js': 'javascript',
        '.ts': 'typescript',
        '.sh': 'bash',
        '.bash': 'bash',
        '.zsh': 'zsh',
        '.fish': 'fish',
        '.ps1': 'powershell',
        '.psm1': 'powershell',
        '.rb': 'ruby',
        '.pl': 'perl',
        '.php': 'php',
        '.go': 'go',
        '.rs': 'rust',
        '.java': 'java',
        '.cpp': 'cpp',
        '.c': 'c',
        '.cs': 'csharp',
        '.swift': 'swift',
        '.kt': 'kotlin',
        '.scala': 'scala',
        '.r': 'r',
        '.R': 'r',
        '.sql': 'sql',
        '.yaml': 'yaml',
        '.yml': 'yaml',
        '.json': 'json',
        '.xml': 'xml',
        '.html': 'html',
        '.css': 'css',
        '.scss': 'scss',
        '.sass': 'sass',
        '.dockerfile': 'dockerfile',
        '.makefile': 'makefile',
        '.md': 'markdown',
        '.txt': 'text',
    }
    
    # Shebang patterns for different interpreters
    SHEBANG_PATTERNS = {
        r'#!/usr/bin/env python.*': 'python',
        r'#!/usr/bin/python.*': 'python',
        r'#!/usr/bin/env node': 'javascript',
        r'#!/usr/bin/env bash': 'bash',
        r'#!/bin/bash': 'bash',
        r'#!/bin/sh': 'bash',
        r'#!/usr/bin/env zsh': 'zsh',
        r'#!/usr/bin/env fish': 'fish',
        r'#!/usr/bin/env ruby': 'ruby',
        r'#!/usr/bin/env perl': 'perl',
        r'#!/usr/bin/env php': 'php',
    }
    
    # Content patterns for language detection
    CONTENT_PATTERNS = {
        'python': [
            r'import\s+\w+',
            r'from\s+\w+\s+import',
            r'def\s+\w+\s*\(',
            r'class\s+\w+\s*\(',
            r'if\s+__name__\s*==\s*["\']__main__["\']'
        ],
        'javascript': [
            r'function\s+\w+\s*\(',
            r'const\s+\w+\s*=',
            r'let\s+\w+\s*=',
            r'var\s+\w+\s*=',
            r'require\s*\(',
            r'module\.exports'
        ],
        'bash': [
            r'echo\s+',
            r'if\s*\[.*\]',
            r'for\s+\w+\s+in',
            r'while\s*\[.*\]',
            r'\$\w+',
            r'export\s+\w+'
        ],
        'powershell': [
            r'Write-Host',
            r'Get-\w+',
            r'Set-\w+',
            r'\$\w+\s*=',
            r'param\s*\(',
            r'function\s+\w+'
        ],
        'ruby': [
            r'def\s+\w+',
            r'class\s+\w+',
            r'require\s+["\']',
            r'puts\s+',
            r'@\w+',
            r'end\s*$'
        ]
    }
    
    def detect_file_type(self, filename: str, content: str) -> Tuple[str, float]:
        """
        Detect file type from filename and content
        
        Args:
            filename: Name of the file
            content: File content
            
        Returns:
            Tuple of (detected_type, confidence_score)
        """
        # First try extension-based detection
        extension = Path(filename).suffix.lower()
        if extension in self.EXTENSION_MAP:
            return self.EXTENSION_MAP[extension], 0.9
        
        # Try shebang detection
        shebang_type = self._detect_from_shebang(content)
        if shebang_type:
            return shebang_type, 0.95
        
        # Try content pattern detection
        content_type, confidence = self._detect_from_content(content)
        if content_type:
            return content_type, confidence
        
        # Special case for common filenames
        filename_lower = filename.lower()
        if filename_lower in ['dockerfile', 'makefile', 'rakefile']:
            return filename_lower, 0.8
        
        return 'text', 0.1
    
    def _detect_from_shebang(self, content: str) -> Optional[str]:
        """Detect language from shebang line"""
        lines = content.split('\n')
        if not lines:
            return None
            
        first_line = lines[0].strip()
        if not first_line.startswith('#!'):
            return None
            
        for pattern, language in self.SHEBANG_PATTERNS.items():
            if re.match(pattern, first_line):
                return language
                
        return None
    
    def _detect_from_content(self, content: str) -> Tuple[Optional[str], float]:
        """Detect language from content patterns"""
        scores = {}
        
        for language, patterns in self.CONTENT_PATTERNS.items():
            score = 0
            for pattern in patterns:
                matches = len(re.findall(pattern, content, re.MULTILINE))
                score += matches
            
            if score > 0:
                scores[language] = score
        
        if not scores:
            return None, 0.0
        
        # Find the language with highest score
        best_language = max(scores, key=scores.get)
        max_score = scores[best_language]
        
        # Normalize confidence (simple heuristic)
        confidence = min(0.8, max_score * 0.1)
        
        return best_language, confidence
    
    def is_executable(self, filename: str, content: str) -> bool:
        """
        Determine if a file contains executable content
        
        Args:
            filename: Name of the file
            content: File content
            
        Returns:
            True if file appears to be executable
        """
        file_type, _ = self.detect_file_type(filename, content)
        
        # Configuration and data files are not executable
        non_executable_types = {
            'json', 'yaml', 'xml', 'css', 'scss', 'sass', 
            'markdown', 'text', 'html'
        }
        
        if file_type in non_executable_types:
            return False
        
        # Check for shebang
        if content.strip().startswith('#!'):
            return True
        
        # Check for main function patterns
        main_patterns = [
            r'if\s+__name__\s*==\s*["\']__main__["\']',  # Python
            r'function\s+main\s*\(',  # Various languages
            r'int\s+main\s*\(',       # C/C++
            r'public\s+static\s+void\s+main',  # Java
        ]
        
        for pattern in main_patterns:
            if re.search(pattern, content):
                return True
        
        return True  # Default to executable for script files
