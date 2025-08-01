# Markdown Parser Module

A comprehensive Markdown parser that identifies and extracts structured data from Markdown content, including code blocks, headers, lists, and other elements.

## Features

### Supported Markdown Elements

- **Headers**: Both `#` style and underlined (`===` / `---`) headers
- **Code Blocks**: 
  - Fenced code blocks with ``` or ~~~
  - Language specifications (e.g., ```python)
  - Indented code blocks (4+ spaces or tabs)
- **Lists**: 
  - Unordered lists (-, *, +)
  - Ordered lists (1., 2., etc.)
  - Nested lists with proper indentation handling
- **Blockquotes**: Single and multi-level (>, >>)
- **Tables**: Pipe-separated tables
- **Horizontal Rules**: --- *** ___
- **Paragraphs**: Regular text content
- **Blank Lines**: Empty lines for proper document structure

### Key Classes

#### `MarkdownParser`
Main parser class with methods for parsing and extracting specific elements.

#### `MarkdownBlock`
Data structure representing a parsed Markdown block with:
- `block_type`: Type of the block (header, code_block, etc.)
- `content`: The actual content
- `language`: Programming language for code blocks
- `level`: Header level or list indentation level
- `line_start`/`line_end`: Line numbers in original document
- `raw_content`: Original raw text

#### `BlockType`
Enumeration of all supported block types:
- `HEADER`
- `CODE_BLOCK`
- `INDENTED_CODE`
- `UNORDERED_LIST`
- `ORDERED_LIST`
- `BLOCKQUOTE`
- `HORIZONTAL_RULE`
- `TABLE`
- `PARAGRAPH`
- `BLANK_LINE`

## Usage Examples

### Basic Parsing

```python
from core.markdown_parser import MarkdownParser, parse_markdown

# Using the parser class
parser = MarkdownParser()
blocks = parser.parse(markdown_content)

# Using the convenience function
blocks = parse_markdown(markdown_content)
```

### Extract Specific Elements

```python
# Get only code blocks
code_blocks = parser.get_code_blocks(markdown_content)

# Get only headers
headers = parser.get_headers(markdown_content)

# Get blocks by specific type
tables = parser.get_blocks_by_type(markdown_content, BlockType.TABLE)
```

### Convert to Dictionary Format

```python
# Convert blocks to dictionaries for JSON serialization
dict_blocks = parser.to_dict(blocks)
```

### Working with Code Blocks

```python
code_blocks = parser.get_code_blocks(markdown_content)
for block in code_blocks:
    print(f"Language: {block.language}")
    print(f"Type: {block.block_type.value}")
    print(f"Content: {block.content}")
    print(f"Lines: {block.line_start}-{block.line_end}")
```

## Regex Patterns Used

The parser uses carefully crafted regex patterns to identify:

1. **Fenced Code Blocks**: `^```(\w+)?\s*\n(.*?)\n```\s*$`
2. **Headers**: `^(#{1,6})\s+(.+?)(?:\s*#*\s*)?$`
3. **Lists**: `^([ \t]*)([-*+])\s+(.+)$` and `^([ \t]*)(\d+)\.\s+(.+)$`
4. **Blockquotes**: `^(>+)\s*(.*)$`
5. **Horizontal Rules**: `^[ \t]*([*\-_])\s*\1\s*\1[\s\1]*$`
6. **Tables**: `^[ \t]*\|.*\|[ \t]*$`

## Edge Cases Handled

- Unclosed code blocks (treated as regular paragraphs)
- Mixed indentation (spaces and tabs)
- Empty content
- Malformed Markdown elements
- Nested list structures
- Multi-line blockquotes

## Testing

Run the test script to verify functionality:

```bash
python test_markdown_parser.py
```

The test script includes:
- Basic parsing tests with various Markdown elements
- Code block extraction
- Header extraction
- Edge case handling
- Dictionary conversion

## Integration

The parser is designed to integrate seamlessly with the existing gist parser project structure and can be imported and used alongside other parsing modules in the `core` directory.
