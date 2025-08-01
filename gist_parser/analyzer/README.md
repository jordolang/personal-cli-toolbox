# Code Block Analyzer

A comprehensive tool for analyzing code blocks and detecting their dependencies. This module classifies code blocks as "independent" or "dependent" based on various types of dependencies including import statements, file path references, environment variables, and external command calls.

## 🎯 Core Features

### Dependency Analysis
- **Import Statements**: Detects imports in Python, JavaScript, and Bash
- **File Path References**: Identifies file and directory paths used in code
- **Environment Variables**: Finds environment variable usage across languages
- **External Command Calls**: Detects system commands and external process calls

### Classification System
- **Independent Code Blocks**: Self-contained code with no external dependencies or all dependencies are satisfied
- **Dependent Code Blocks**: Code requiring user input, missing files, or unset environment variables

### Language Support
- **Python**: import/from statements, os.environ, subprocess calls, file operations
- **JavaScript**: require/import statements, process.env, exec/spawn calls
- **Bash**: source statements, environment variables, command calls
- **Extensible**: Easy to add support for additional languages

## 🚀 Quick Start

### Command Line Usage
```bash
# Analyze a single file
python cli.py -f script.py

# Analyze from stdin
echo "import os; print('hello')" | python cli.py

# Multiple code blocks with JSON output
python cli.py --multiple -f blocks.txt --format json

# Save analysis to file
python cli.py -f script.py -o analysis.json --format json
```

### Python API Usage
```python
from code_analyzer import CodeAnalyzer, DependencyDetectionSystem

# Analyze single code block
analyzer = CodeAnalyzer()
result = analyzer.classify_code_block(code)
print(f"Classification: {result['classification']}")

# Analyze multiple code blocks
system = DependencyDetectionSystem()
results = system.analyze_code_blocks([code1, code2, code3])
summary = system.get_dependency_summary(results)
```

## 📊 Example Output

### Independent Code Block
```
Language: python
Classification: INDEPENDENT
Has dependencies: False
Needs user input: False
```

### Dependent Code Block
```
Language: python
Classification: DEPENDENT
Has dependencies: True
Needs user input: True

Detected Dependencies:
  Import: os, requests
  Environment Variable: API_KEY, DATABASE_URL

User Input Needed:
  Missing Environment Variables: API_KEY, DATABASE_URL
  Missing Files: config.json
```

## 🏗️ Architecture

### Core Components
1. **CodeAnalyzer**: Main analysis engine with language-specific patterns
2. **DependencyDetectionSystem**: Handles multiple code blocks and generates summaries
3. **Classification Logic**: Determines if code blocks are independent or dependent
4. **CLI Interface**: Command-line tool for easy usage

### Dependency Types
- `IMPORT`: Import/require statements
- `FILE_PATH`: File and directory references
- `ENVIRONMENT_VARIABLE`: Environment variable usage
- `EXTERNAL_COMMAND`: System command calls

## 🧪 Testing

Run the comprehensive test suite:
```bash
python test_analyzer.py
```

Test coverage includes:
- Language detection
- Dependency analysis for each type
- Classification logic
- Bulk analysis functionality
- Edge cases and error handling

## 📚 API Reference

### CodeAnalyzer Class
- `detect_language(code)`: Detect programming language
- `analyze_imports(code, language)`: Find import statements
- `analyze_file_paths(code, language)`: Find file references
- `analyze_environment_variables(code, language)`: Find env vars
- `analyze_external_commands(code, language)`: Find command calls
- `classify_code_block(code)`: Complete analysis and classification

### DependencyDetectionSystem Class
- `analyze_code_blocks(code_blocks)`: Analyze multiple blocks
- `get_dependency_summary(results)`: Generate summary statistics

## 🔧 Configuration

The analyzer uses regex patterns for each language that can be extended:

```python
analyzer = CodeAnalyzer()
# Add custom patterns
analyzer.language_patterns['python']['imports'].append(r'custom_pattern')
```

## 🤝 Integration Examples

### Jupyter Notebook Integration
```python
# Analyze notebook cells
from code_analyzer import analyze_code_block

for cell in notebook_cells:
    if cell['cell_type'] == 'code':
        result = analyze_code_block(cell['source'])
        print(f"Cell {cell['id']}: {result['classification']}")
```

### CI/CD Pipeline Integration
```bash
# Check if code blocks are independent before deployment
python cli.py -f deployment_scripts.py --format json | jq '.classification'
```

## 📈 Performance

- **Fast Analysis**: Regex-based pattern matching for efficiency
- **Memory Efficient**: Processes code blocks individually
- **Scalable**: Handles large codebases through streaming

## 🛠️ Requirements

- Python 3.7+
- No external dependencies (uses only standard library)
- Optional: pytest for enhanced testing

## 📄 License

MIT License - feel free to use in your projects!

## 🤝 Contributing

Contributions welcome! Areas for improvement:
- Additional language support
- Enhanced dependency detection patterns
- Performance optimizations
- Integration examples

