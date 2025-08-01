"""
Test suite for the Code Block Analyzer
"""

import unittest
from code_analyzer import CodeAnalyzer, DependencyDetectionSystem, DependencyType, CodeBlockClassification


class TestCodeAnalyzer(unittest.TestCase):
    """Test cases for the CodeAnalyzer class."""
    
    def setUp(self):
        self.analyzer = CodeAnalyzer()
    
    def test_detect_language_python(self):
        """Test Python language detection."""
        python_code = """
import os
def hello():
    print("Hello World")
        """
        self.assertEqual(self.analyzer.detect_language(python_code), 'python')
    
    def test_detect_language_javascript(self):
        """Test JavaScript language detection."""
        js_code = """
const fs = require('fs');
const hello = () => {
    console.log("Hello World");
};
        """
        self.assertEqual(self.analyzer.detect_language(js_code), 'javascript')
    
    def test_detect_language_bash(self):
        """Test Bash language detection."""
        bash_code = """
#!/bin/bash
echo "Hello World"
if [ -f file.txt ]; then
    echo "File exists"
fi
        """
        self.assertEqual(self.analyzer.detect_language(bash_code), 'bash')
    
    def test_analyze_python_imports(self):
        """Test Python import analysis."""
        python_code = """
import os
import sys
from datetime import datetime
from collections import Counter
        """
        imports = self.analyzer.analyze_imports(python_code, 'python')
        expected = {'os', 'sys', 'datetime', 'collections'}
        self.assertEqual(imports, expected)
    
    def test_analyze_javascript_imports(self):
        """Test JavaScript import analysis."""
        js_code = """
import React from 'react';
const fs = require('fs');
import('./dynamic-module.js');
        """
        imports = self.analyzer.analyze_imports(js_code, 'javascript')
        expected = {'react', 'fs', './dynamic-module.js'}
        self.assertEqual(imports, expected)
    
    def test_analyze_environment_variables_python(self):
        """Test Python environment variable analysis."""
        python_code = """
import os
api_key = os.environ['API_KEY']
db_url = os.getenv('DATABASE_URL')
port = getenv('PORT')
        """
        env_vars = self.analyzer.analyze_environment_variables(python_code, 'python')
        expected = {'API_KEY', 'DATABASE_URL', 'PORT'}
        self.assertEqual(env_vars, expected)
    
    def test_analyze_environment_variables_javascript(self):
        """Test JavaScript environment variable analysis."""
        js_code = """
const apiKey = process.env.API_KEY;
const dbUrl = process.env['DATABASE_URL'];
        """
        env_vars = self.analyzer.analyze_environment_variables(js_code, 'javascript')
        expected = {'API_KEY', 'DATABASE_URL'}
        self.assertEqual(env_vars, expected)
    
    def test_analyze_file_paths_python(self):
        """Test Python file path analysis."""
        python_code = """
with open('config.json', 'r') as f:
    data = f.read()
import_data('data/users.csv')
        """
        file_paths = self.analyzer.analyze_file_paths(python_code, 'python')
        expected = {'config.json', 'data/users.csv'}
        self.assertEqual(file_paths, expected)
    
    def test_analyze_external_commands_python(self):
        """Test Python external command analysis."""
        python_code = """
import subprocess
import os
subprocess.run('ls -la')
os.system('git status')
result = os.popen('whoami')
        """
        commands = self.analyzer.analyze_external_commands(python_code, 'python')
        expected = {'ls -la', 'git status', 'whoami'}
        self.assertEqual(commands, expected)
    
    def test_classify_independent_code_block(self):
        """Test classification of independent code block."""
        independent_code = """
def calculate_fibonacci(n):
    if n <= 1:
        return n
    return calculate_fibonacci(n-1) + calculate_fibonacci(n-2)

print(calculate_fibonacci(10))
        """
        result = self.analyzer.classify_code_block(independent_code)
        self.assertEqual(result['classification'], 'independent')
        self.assertFalse(result['has_dependencies'])
        self.assertFalse(result['needs_user_input'])
    
    def test_classify_dependent_code_block(self):
        """Test classification of dependent code block."""
        dependent_code = """
import os
import requests

api_key = os.environ['API_KEY']
response = requests.get(f'https://api.example.com/data?key={api_key}')
with open('output.json', 'w') as f:
    f.write(response.text)
        """
        result = self.analyzer.classify_code_block(dependent_code)
        self.assertEqual(result['classification'], 'dependent')
        self.assertTrue(result['has_dependencies'])
        # This might be independent if API_KEY exists and files are accessible
    
    def test_comprehensive_dependency_analysis(self):
        """Test comprehensive dependency analysis."""
        complex_code = """
import os
import subprocess
from pathlib import Path

# Environment variables
api_key = os.environ['API_KEY']
db_host = os.getenv('DB_HOST', 'localhost')

# File operations
config_file = Path('config.yaml')
with open('data.json', 'r') as f:
    data = f.read()

# External command
result = subprocess.run(['git', 'status'], capture_output=True)
        """
        analysis = self.analyzer.analyze_dependencies(complex_code)
        
        self.assertEqual(analysis['language'], 'python')
        self.assertIn('os', analysis['dependencies']['import'])
        self.assertIn('subprocess', analysis['dependencies']['import'])
        self.assertIn('pathlib', analysis['dependencies']['import'])
        self.assertIn('API_KEY', analysis['dependencies']['environment_variable'])
        self.assertIn('DB_HOST', analysis['dependencies']['environment_variable'])


class TestDependencyDetectionSystem(unittest.TestCase):
    """Test cases for the DependencyDetectionSystem class."""
    
    def setUp(self):
        self.system = DependencyDetectionSystem()
    
    def test_analyze_multiple_code_blocks(self):
        """Test analysis of multiple code blocks."""
        code_blocks = [
            # Independent block
            """
def hello_world():
    return "Hello, World!"
            """,
            # Dependent block
            """
import os
api_key = os.environ['SECRET_API_KEY']
            """,
            # Another independent block
            """
x = 5
y = 10
result = x + y
print(result)
            """
        ]
        
        results = self.system.analyze_code_blocks(code_blocks)
        
        self.assertEqual(len(results), 3)
        self.assertEqual(results[0]['classification'], 'independent')
        self.assertEqual(results[1]['classification'], 'dependent')
        self.assertEqual(results[2]['classification'], 'independent')
    
    def test_dependency_summary(self):
        """Test dependency summary generation."""
        code_blocks = [
            "def simple(): pass",  # Independent
            "import os; key = os.environ['KEY']",  # Dependent
            "print('hello')",  # Independent
        ]
        
        results = self.system.analyze_code_blocks(code_blocks)
        summary = self.system.get_dependency_summary(results)
        
        self.assertEqual(summary['total_blocks'], 3)
        self.assertEqual(summary['independent_blocks'], 2)
        self.assertEqual(summary['dependent_blocks'], 1)
        self.assertAlmostEqual(summary['dependency_ratio'], 1/3)


if __name__ == '__main__':
    unittest.main()
