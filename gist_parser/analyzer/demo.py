#!/usr/bin/env python3
"""
Quick demonstration of the Code Block Analyzer functionality
"""

from code_analyzer import CodeAnalyzer, DependencyDetectionSystem


def demo_basic_analysis():
    """Demonstrate basic code analysis functionality."""
    print("=" * 50)
    print("BASIC CODE ANALYSIS DEMO")
    print("=" * 50)
    
    analyzer = CodeAnalyzer()
    
    # Example 1: Independent code
    independent_code = """
def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

result = factorial(5)
print(f"5! = {result}")
    """
    
    result = analyzer.classify_code_block(independent_code)
    print("Independent Code Example:")
    print(f"  Classification: {result['classification'].upper()}")
    print(f"  Has dependencies: {result['has_dependencies']}")
    print(f"  Needs user input: {result['needs_user_input']}")
    
    # Example 2: Dependent code
    dependent_code = """
import os
import requests

api_key = os.environ['API_KEY']
response = requests.get(f'https://api.example.com/data?key={api_key}')

with open('output.json', 'w') as f:
    f.write(response.text)
    """
    
    result = analyzer.classify_code_block(dependent_code)
    print("\nDependent Code Example:")
    print(f"  Classification: {result['classification'].upper()}")
    print(f"  Has dependencies: {result['has_dependencies']}")
    print(f"  Needs user input: {result['needs_user_input']}")
    
    if result['user_input_needed']:
        print("  User input needed:")
        for category, items in result['user_input_needed'].items():
            print(f"    {category}: {', '.join(items)}")


def demo_language_detection():
    """Demonstrate language detection capabilities."""
    print("\n" + "=" * 50)
    print("LANGUAGE DETECTION DEMO")
    print("=" * 50)
    
    analyzer = CodeAnalyzer()
    
    examples = [
        ("Python", "import os\ndef hello():\n    print('Hello from Python!')"),
        ("JavaScript", "const fs = require('fs');\nconst hello = () => console.log('Hello from JS!');"),
        ("Bash", "#!/bin/bash\necho 'Hello from Bash!'\nif [ -f file.txt ]; then\n    echo 'File exists'\nfi"),
        ("Unknown", "SELECT * FROM users WHERE active = 1;")
    ]
    
    for expected, code in examples:
        detected = analyzer.detect_language(code)
        print(f"Expected: {expected:10} | Detected: {detected}")


def demo_dependency_types():
    """Demonstrate different types of dependency detection."""
    print("\n" + "=" * 50)
    print("DEPENDENCY TYPES DEMO")
    print("=" * 50)
    
    analyzer = CodeAnalyzer()
    
    # Python code with multiple dependency types
    complex_code = """
import os
import subprocess
from pathlib import Path

# Environment variables
api_key = os.environ['SECRET_KEY']
debug_mode = os.getenv('DEBUG', 'false')

# File operations
config_path = Path('config.yaml')
with open('data.json', 'r') as f:
    data = f.read()

# External commands
result = subprocess.run(['git', 'status'], capture_output=True)
os.system('ls -la')
    """
    
    analysis = analyzer.analyze_dependencies(complex_code)
    print("Complex Python Code Analysis:")
    print(f"Language: {analysis['language']}")
    
    for dep_type, deps in analysis['dependencies'].items():
        if deps:
            print(f"  {dep_type.replace('_', ' ').title()}: {', '.join(sorted(deps))}")


def demo_bulk_analysis():
    """Demonstrate bulk analysis of multiple code blocks."""
    print("\n" + "=" * 50)
    print("BULK ANALYSIS DEMO")
    print("=" * 50)
    
    system = DependencyDetectionSystem()
    
    code_blocks = [
        "def simple_function():\n    return 'Hello World'",  # Independent
        "import os\napi_key = os.environ['API_KEY']",  # Dependent
        "x = 1 + 1\nprint(x)",  # Independent
        "const fs = require('fs');\nfs.readFileSync('config.json');",  # Dependent
    ]
    
    results = system.analyze_code_blocks(code_blocks)
    summary = system.get_dependency_summary(results)
    
    print(f"Total blocks: {summary['total_blocks']}")
    print(f"Independent: {summary['independent_blocks']}")
    print(f"Dependent: {summary['dependent_blocks']}")
    print(f"Dependency ratio: {summary['dependency_ratio']:.1%}")
    
    print("\nBlock-by-block results:")
    for i, result in enumerate(results, 1):
        lang = result['analysis']['language']
        classification = result['classification']
        print(f"  Block {i}: {lang} - {classification.upper()}")


if __name__ == "__main__":
    demo_basic_analysis()
    demo_language_detection()
    demo_dependency_types()
    demo_bulk_analysis()
    
    print("\n" + "=" * 50)
    print("DEMO COMPLETE")
    print("=" * 50)
    print("Try running:")
    print("  python cli.py -f demo.py")
    print("  python example_usage.py")
    print("  python test_analyzer.py")
