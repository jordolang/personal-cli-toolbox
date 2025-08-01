#!/usr/bin/env python3
"""
Test script for the Markdown parser module.
"""

import sys
import os

# Add the core directory to the path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'core'))

from markdown_parser import MarkdownParser, BlockType, parse_markdown


def test_markdown_parser():
    """Test the Markdown parser with various Markdown elements."""
    
    # Test Markdown content
    test_content = """# Main Title

This is a regular paragraph with some **bold** and *italic* text.

## Code Examples

Here's a Python code block:

```python
def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)

# Usage example
print(fibonacci(10))
```

JavaScript example with tildes:

~~~javascript
function greetUser(name) {
    return `Hello, ${name}!`;
}
~~~

Indented code block:

    // This is indented code
    const numbers = [1, 2, 3, 4, 5];
    const doubled = numbers.map(x => x * 2);
    console.log(doubled);

### Lists and Formatting

Unordered list:
- First item
- Second item
  - Nested item with indentation
  - Another nested item
- Third item

Ordered list:
1. First numbered item
2. Second numbered item
   1. Nested numbered item
   2. Another nested item

### Blockquotes and Rules

> This is a blockquote
> that spans multiple lines
> and contains some important information.

---

### Tables

| Name | Age | City |
|------|-----|------|
| Alice | 30 | New York |
| Bob | 25 | San Francisco |
| Charlie | 35 | Chicago |

#### Alternative Header Syntax

Alternative Header
==================

Secondary Header
----------------

Final paragraph with some text to end the document.
"""

    print("Testing Markdown Parser")
    print("=" * 50)
    
    # Create parser instance
    parser = MarkdownParser()
    
    # Parse the content
    blocks = parser.parse(test_content)
    
    print(f"Total blocks parsed: {len(blocks)}")
    print("\nDetailed breakdown:")
    print("-" * 30)
    
    # Count blocks by type
    block_counts = {}
    for block in blocks:
        block_type = block.block_type.value
        block_counts[block_type] = block_counts.get(block_type, 0) + 1
    
    for block_type, count in sorted(block_counts.items()):
        print(f"{block_type}: {count}")
    
    print("\nFirst 10 blocks in detail:")
    print("-" * 40)
    
    for i, block in enumerate(blocks[:10], 1):
        print(f"{i}. Type: {block.block_type.value.upper()}")
        if block.level:
            print(f"   Level: {block.level}")
        if block.language:
            print(f"   Language: {block.language}")
        print(f"   Content: {repr(block.content[:60])}")
        if len(block.content) > 60:
            print("...")
        print(f"   Lines: {block.line_start}-{block.line_end}")
        print()
    
    # Test specific extraction methods
    print("\nCode blocks extraction:")
    print("-" * 25)
    code_blocks = parser.get_code_blocks(test_content)
    for i, block in enumerate(code_blocks, 1):
        print(f"{i}. Language: {block.language or 'None'}")
        print(f"   Type: {block.block_type.value}")
        print(f"   Content preview: {repr(block.content[:50])}...")
        print()
    
    print("Headers extraction:")
    print("-" * 18)
    headers = parser.get_headers(test_content)
    for i, block in enumerate(headers, 1):
        print(f"{i}. Level {block.level}: {block.content}")
    
    print(f"\nDictionary conversion test:")
    print("-" * 30)
    dict_blocks = parser.to_dict(blocks[:3])  # First 3 blocks
    for i, block_dict in enumerate(dict_blocks, 1):
        print(f"Block {i}: {block_dict}")


def test_edge_cases():
    """Test edge cases and special scenarios."""
    
    print("\n" + "=" * 50)
    print("Testing Edge Cases")
    print("=" * 50)
    
    parser = MarkdownParser()
    
    # Test unclosed code block
    unclosed_code = """# Header

```python
def incomplete_function():
    print("This code block is not closed")
    
Some text after
"""
    
    print("Testing unclosed code block:")
    blocks = parser.parse(unclosed_code)
    for block in blocks:
        print(f"- {block.block_type.value}: {repr(block.content[:30])}...")
    
    # Test empty content
    print("\nTesting empty content:")
    empty_blocks = parser.parse("")
    print(f"Empty content produces {len(empty_blocks)} blocks")
    
    # Test mixed indentation
    mixed_indent = """# Header

    This is indented with spaces
	This is indented with tab
    
Back to normal text
"""
    
    print("\nTesting mixed indentation:")
    blocks = parser.parse(mixed_indent)
    for block in blocks:
        if block.block_type != BlockType.BLANK_LINE:
            print(f"- {block.block_type.value}: {repr(block.content)}")


if __name__ == "__main__":
    test_markdown_parser()
    test_edge_cases()
    
    print("\n" + "=" * 50)
    print("All tests completed successfully!")
