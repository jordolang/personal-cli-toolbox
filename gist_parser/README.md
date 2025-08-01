# GitHub Gist Parser

A modular parser system designed to fetch, analyze, and process GitHub gists with intelligent file ordering and multi-language support.

## Features

### ✅ Core Capabilities
- **GitHub API Integration**: Fetch gist content via HTTPS authentication
- **Multi-Language Support**: Parse Python, JavaScript, Bash, and more
- **Intelligent File Ordering**: Dependency-based execution order
- **Metadata Extraction**: Comments, instructions, dependencies
- **Extensible Architecture**: Plugin-based parser system

### 🔧 Supported Languages
- Python (.py)
- JavaScript/TypeScript (.js, .ts)
- Bash/Shell (.sh, .bash)
- Configuration files (.json, .yaml, .env)
- Generic text files

## Architecture

```
gist_parser/
├── core/
│   ├── gist_fetcher.py      # GitHub API client
│   ├── parsers.py           # Language-specific parsers
│   ├── file_type_detector.py # File type detection
│   └── gist_order_handler.py # Dependency ordering
├── main.py                  # CLI interface
└── requirements.txt
```

## Installation

```bash
# Install dependencies
pip install -r requirements.txt

# Set GitHub token (optional for public gists)
export GITHUB_TOKEN="your_github_token_here"
```

## Usage

### Command Line Interface

```bash
# Parse a gist and display analysis
python main.py <gist_url_or_id>

# Export as executable script
python main.py <gist_url_or_id> output_script.sh

# Examples
python main.py https://gist.github.com/username/gist_id
python main.py abc123def456 my_script.sh
```

### Programmatic Usage

```python
from gist_parser import GistParserSystem

# Initialize system
parser = GistParserSystem(github_token="your_token")

# Process a gist
result = parser.process_gist("gist_url_or_id")

# Print detailed analysis
parser.print_detailed_analysis(result)

# Export executable script
parser.export_execution_script(result, "output.sh")
```

## System Components

### 1. GitHubGistFetcher
- Authenticates with GitHub API using HTTPS
- Supports both public and private gists
- Extracts gist metadata and file content
- Handles various URL formats

### 2. FileTypeDetector
- Detects file types from extensions and content
- Analyzes shebang lines and code patterns
- Determines if files are executable
- Supports 20+ file types and languages

### 3. Language Parsers
- **PythonFileParser**: Extracts imports, docstrings, main blocks
- **BashFileParser**: Identifies source commands and dependencies
- **JavaScriptFileParser**: Handles require/import statements
- **GenericFileParser**: Fallback for unsupported types

### 4. GistOrderHandler
- Builds dependency graphs from file analysis
- Performs topological sorting for execution order
- Applies priority-based ordering (config → scripts → tests)
- Handles circular dependencies gracefully

## Example Output

```
Fetching gist: https://gist.github.com/example/abc123
Analyzing file dependencies and ordering...

Parsing files...
  Processing: requirements.txt
    Type: text
    Executable: False
    Dependencies: 0
    Comments: 0
  Processing: setup.py
    Type: python
    Executable: True
    Dependencies: 2
    Comments: 5

================================================================================
DETAILED GIST ANALYSIS
================================================================================

Gist Information:
  ID: abc123def456
  Description: Python project setup
  Owner: username
  Public: True
  Files: 3

Execution Order:
  1. requirements.txt
  2. setup.py
  3. main.py

File Analysis:
  📄 setup.py
     Type: python
     Executable: ✅
     Lines: 25
     Dependencies: 2
     📦 Dependencies: import setuptools, from pathlib import Path
```

## Configuration

### Environment Variables
- `GITHUB_TOKEN`: Personal access token for GitHub API
- `GIST_PARSER_DEBUG`: Enable debug logging

### File Priority System
The system uses intelligent priority ordering:
1. **Config files** (Dockerfile, .env, .json): Priority 1-3
2. **Setup files** (setup.py, install.sh): Priority 5
3. **Main scripts**: Priority 10
4. **Application files**: Priority 15
5. **Tests**: Priority 25

## Extension Points

### Adding New Language Parsers

```python
from gist_parser.core.parsers import BaseFileParser, ParsedFile

class CustomFileParser(BaseFileParser):
    def parse(self, filename: str, file_content: str) -> ParsedFile:
        # Implement your parsing logic
        return ParsedFile(...)

# Register the parser
system = GistParserSystem()
system.parser.register_parser('custom_lang', CustomFileParser())
```

### Custom File Type Detection

```python
from gist_parser.core.file_type_detector import FileTypeDetector

# Extend the detector
detector = FileTypeDetector()
detector.EXTENSION_MAP['.custom'] = 'custom_lang'
```

## Authentication

The system uses your GitHub account (jordolang) with HTTPS protocol as specified in your rules. Ensure you have appropriate permissions for private gists.

## Requirements

- Python 3.7+
- requests library
- pathlib (built-in)
- GitHub account with API access

## Contributing

The modular architecture supports easy extension:
- Add new parsers in `core/parsers.py`
- Extend file detection in `core/file_type_detector.py`
- Customize ordering logic in `core/gist_order_handler.py`

## License

This project is designed for personal use with GitHub gists. Ensure compliance with GitHub's Terms of Service when using the API.
