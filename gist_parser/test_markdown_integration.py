#!/usr/bin/env python3
"""
Test script for the enhanced gist_parser with Markdown conversion functionality.
"""

import os
import tempfile
from pathlib import Path
from main import GistParserSystem


def test_local_file_processing():
    """Test processing a local Python file."""
    print("=" * 60)
    print("Testing Local File Processing")
    print("=" * 60)
    
    # Create a temporary Python file
    test_code = '''#!/usr/bin/env python3
"""
Simple test script for demonstration.
"""
import os
import sys
from pathlib import Path

def main():
    """Main function."""
    print("Hello, World!")
    print(f"Current directory: {os.getcwd()}")
    
    # List files in current directory
    files = list(Path(".").glob("*.py"))
    print(f"Python files found: {len(files)}")
    
    for file in files:
        print(f"  - {file}")

if __name__ == "__main__":
    main()
'''
    
    with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
        f.write(test_code)
        temp_file = f.name
    
    try:
        system = GistParserSystem()
        result = system.process_local_file(temp_file)
        
        if result:
            print("\n✅ Local file processing successful!")
            print(f"File: {result['file_path']}")
            print(f"Execution order: {result['execution_order']}")
            
            # Test Markdown conversion
            print("\n--- Converting to Markdown ---")
            markdown_content = system.convert_to_markdown(result, include_analysis=True)
            print("✅ Markdown conversion successful!")
            print(f"Markdown length: {len(markdown_content)} characters")
            
        else:
            print("❌ Local file processing failed!")
            
    finally:
        os.unlink(temp_file)


def test_markdown_parsing():
    """Test parsing a Markdown file with code blocks."""
    print("\n" + "=" * 60)
    print("Testing Markdown File Parsing")
    print("=" * 60)
    
    # Create a temporary Markdown file with code blocks
    markdown_content = '''# Test Document

This is a test document with multiple code blocks.

## Python Example

```python
def greet(name):
    """Greet someone."""
    print(f"Hello, {name}!")
    return True

if __name__ == "__main__":
    greet("World")
```

## Bash Script

```bash
#!/bin/bash
echo "Starting process..."
ls -la
echo "Process complete!"
```

## Configuration

```json
{
    "name": "test-config",
    "version": "1.0.0",
    "settings": {
        "debug": true,
        "port": 8080
    }
}
```

## Notes

This is just regular text, not a code block.
'''
    
    with tempfile.NamedTemporaryFile(mode='w', suffix='.md', delete=False) as f:
        f.write(markdown_content)
        temp_file = f.name
    
    try:
        system = GistParserSystem()
        result = system.parse_markdown_file(temp_file)
        
        if result:
            print("\n✅ Markdown parsing successful!")
            print(f"Source: {result['source_file']}")
            print(f"Code blocks found: {len(result['code_blocks'])}")
            print(f"Execution order: {result['execution_order']}")
            
            # Test script generation
            print("\n--- Generating execution script ---")
            with tempfile.NamedTemporaryFile(mode='w', suffix='.sh', delete=False) as script_file:
                script_path = script_file.name
            
            system.export_execution_script(result, script_path)
            
            with open(script_path, 'r') as f:
                script_content = f.read()
            
            print("✅ Script generation successful!")
            print(f"Script length: {len(script_content)} characters")
            
            os.unlink(script_path)
            
        else:
            print("❌ Markdown parsing failed!")
            
    finally:
        os.unlink(temp_file)


def test_cli_help():
    """Test that the CLI help works."""
    print("\n" + "=" * 60)
    print("Testing CLI Help")
    print("=" * 60)
    
    import subprocess
    import sys
    
    try:
        result = subprocess.run([sys.executable, 'main.py', '--help'], 
                               capture_output=True, text=True, timeout=10)
        
        if result.returncode == 0:
            print("✅ CLI help successful!")
            print("Help output preview:")
            print(result.stdout[:500] + "...")
        else:
            print("❌ CLI help failed!")
            print(f"Error: {result.stderr}")
            
    except subprocess.TimeoutExpired:
        print("❌ CLI help timed out!")
    except Exception as e:
        print(f"❌ CLI help error: {e}")


def main():
    """Run all tests."""
    print("Testing Enhanced Gist Parser with Markdown Integration")
    print("=" * 80)
    
    test_local_file_processing()
    test_markdown_parsing()
    test_cli_help()
    
    print("\n" + "=" * 80)
    print("✅ All tests completed!")
    print("\nUsage examples:")
    print("  python main.py --file script.py")
    print("  python main.py --file script.py --to-markdown analysis.md")
    print("  python main.py --from-markdown README.md --output-script combined.sh")
    print("  python main.py --help")


if __name__ == "__main__":
    main()
