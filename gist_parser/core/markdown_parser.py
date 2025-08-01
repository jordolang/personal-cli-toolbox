"""
Markdown Parser Module

This module provides functionality to parse Markdown content and identify various elements
such as code blocks, headers, lists, and regular text sections. It returns structured data
with block types and content for further processing.
"""

import re
from typing import List, Dict, Any, Optional, Tuple
from dataclasses import dataclass
from enum import Enum


class BlockType(Enum):
    """Enumeration of different Markdown block types."""
    HEADER = "header"
    CODE_BLOCK = "code_block"
    INDENTED_CODE = "indented_code"
    UNORDERED_LIST = "unordered_list"
    ORDERED_LIST = "ordered_list"
    BLOCKQUOTE = "blockquote"
    HORIZONTAL_RULE = "horizontal_rule"
    TABLE = "table"
    PARAGRAPH = "paragraph"
    BLANK_LINE = "blank_line"


@dataclass
class MarkdownBlock:
    """Represents a parsed Markdown block with its type and content."""
    block_type: BlockType
    content: str
    language: Optional[str] = None  # For code blocks
    level: Optional[int] = None     # For headers
    line_start: int = 0
    line_end: int = 0
    raw_content: str = ""


class MarkdownParser:
    """
    A parser for Markdown content that identifies different block types and extracts structured data.
    """
    
    def __init__(self):
        """Initialize the Markdown parser with regex patterns."""
        self._compile_patterns()
    
    def _compile_patterns(self):
        """Compile all regex patterns used for parsing."""
        # Fenced code blocks (```language or ~~~ )
        self.fenced_code_pattern = re.compile(
            r'^```(\w+)?\s*\n(.*?)\n```\s*$',
            re.MULTILINE | re.DOTALL
        )
        
        # Alternative fenced code blocks with tildes
        self.fenced_code_tilde_pattern = re.compile(
            r'^~~~(\w+)?\s*\n(.*?)\n~~~\s*$',
            re.MULTILINE | re.DOTALL
        )
        
        # Indented code blocks (4+ spaces or 1+ tabs)
        self.indented_code_pattern = re.compile(
            r'^((?:    |\t).*(?:\n|$))+',
            re.MULTILINE
        )
        
        # Headers (# ## ### etc.)
        self.header_pattern = re.compile(
            r'^(#{1,6})\s+(.+?)(?:\s*#*\s*)?$',
            re.MULTILINE
        )
        
        # Alternative header syntax (underlined with = or -)
        self.underlined_header_pattern = re.compile(
            r'^(.+)\n([=-])\2*\s*$',
            re.MULTILINE
        )
        
        # Unordered lists (-, *, +)
        self.unordered_list_pattern = re.compile(
            r'^([ \t]*)([-*+])\s+(.+)$',
            re.MULTILINE
        )
        
        # Ordered lists (1. 2. etc.)
        self.ordered_list_pattern = re.compile(
            r'^([ \t]*)(\d+)\.\s+(.+)$',
            re.MULTILINE
        )
        
        # Blockquotes (>)
        self.blockquote_pattern = re.compile(
            r'^(>+)\s*(.*)$',
            re.MULTILINE
        )
        
        # Horizontal rules (--- *** ___)
        self.horizontal_rule_pattern = re.compile(
            r'^[ \t]*([*\-_])\s*\1\s*\1[\s\1]*$',
            re.MULTILINE
        )
        
        # Tables (| column | column |)
        self.table_pattern = re.compile(
            r'^[ \t]*\|.*\|[ \t]*$',
            re.MULTILINE
        )
        
        # Blank lines
        self.blank_line_pattern = re.compile(r'^\s*$', re.MULTILINE)
    
    def parse(self, markdown_content: str) -> List[MarkdownBlock]:
        """
        Parse Markdown content and return a list of structured blocks.
        
        Args:
            markdown_content (str): The Markdown content to parse
            
        Returns:
            List[MarkdownBlock]: List of parsed Markdown blocks
        """
        blocks = []
        lines = markdown_content.split('\n')
        i = 0
        
        while i < len(lines):
            line = lines[i]
            line_start = i + 1
            
            # Check for fenced code blocks first (highest priority)
            if line.strip().startswith('```') or line.strip().startswith('~~~'):
                block, lines_consumed = self._parse_fenced_code_block(lines, i)
                if block:
                    block.line_start = line_start
                    block.line_end = line_start + lines_consumed - 1
                    blocks.append(block)
                    i += lines_consumed
                    continue
            
            # Check for headers
            header_block = self._parse_header(line, line_start)
            if header_block:
                blocks.append(header_block)
                i += 1
                continue
            
            # Check for underlined headers (requires next line)
            if i + 1 < len(lines):
                underlined_header = self._parse_underlined_header(lines[i:i+2], line_start)
                if underlined_header:
                    blocks.append(underlined_header)
                    i += 2
                    continue
            
            # Check for horizontal rules
            hr_block = self._parse_horizontal_rule(line, line_start)
            if hr_block:
                blocks.append(hr_block)
                i += 1
                continue
            
            # Check for lists
            list_block = self._parse_list_item(line, line_start)
            if list_block:
                blocks.append(list_block)
                i += 1
                continue
            
            # Check for blockquotes
            blockquote_block = self._parse_blockquote(line, line_start)
            if blockquote_block:
                blocks.append(blockquote_block)
                i += 1
                continue
            
            # Check for tables
            table_block = self._parse_table_row(line, line_start)
            if table_block:
                blocks.append(table_block)
                i += 1
                continue
            
            # Check for indented code blocks
            if line.startswith('    ') or line.startswith('\t'):
                block, lines_consumed = self._parse_indented_code_block(lines, i)
                if block:
                    block.line_start = line_start
                    block.line_end = line_start + lines_consumed - 1
                    blocks.append(block)
                    i += lines_consumed
                    continue
            
            # Check for blank lines
            if self.blank_line_pattern.match(line):
                blocks.append(MarkdownBlock(
                    block_type=BlockType.BLANK_LINE,
                    content="",
                    line_start=line_start,
                    line_end=line_start,
                    raw_content=line
                ))
                i += 1
                continue
            
            # Default to paragraph
            blocks.append(MarkdownBlock(
                block_type=BlockType.PARAGRAPH,
                content=line.strip(),
                line_start=line_start,
                line_end=line_start,
                raw_content=line
            ))
            i += 1
        
        return blocks
    
    def _parse_fenced_code_block(self, lines: List[str], start_idx: int) -> Tuple[Optional[MarkdownBlock], int]:
        """Parse a fenced code block starting at the given index."""
        start_line = lines[start_idx].strip()
        
        # Determine fence type and language
        if start_line.startswith('```'):
            fence_char = '`'
            language_match = re.match(r'^```(\w+)?', start_line)
        elif start_line.startswith('~~~'):
            fence_char = '~'
            language_match = re.match(r'^~~~(\w+)?', start_line)
        else:
            return None, 0
        
        language = language_match.group(1) if language_match and language_match.group(1) else None
        
        # Find the closing fence
        content_lines = []
        i = start_idx + 1
        
        while i < len(lines):
            line = lines[i]
            if line.strip() == fence_char * 3:
                # Found closing fence
                block = MarkdownBlock(
                    block_type=BlockType.CODE_BLOCK,
                    content='\n'.join(content_lines),
                    language=language,
                    raw_content='\n'.join(lines[start_idx:i+1])
                )
                return block, i - start_idx + 1
            content_lines.append(line)
            i += 1
        
        # No closing fence found, treat as paragraph
        return None, 0
    
    def _parse_indented_code_block(self, lines: List[str], start_idx: int) -> Tuple[Optional[MarkdownBlock], int]:
        """Parse an indented code block starting at the given index."""
        content_lines = []
        i = start_idx
        
        while i < len(lines):
            line = lines[i]
            if line.startswith('    ') or line.startswith('\t'):
                # Remove the indentation
                if line.startswith('    '):
                    content_lines.append(line[4:])
                else:
                    content_lines.append(line[1:])
                i += 1
            elif line.strip() == '':
                # Blank line in code block
                content_lines.append('')
                i += 1
            else:
                break
        
        if content_lines:
            block = MarkdownBlock(
                block_type=BlockType.INDENTED_CODE,
                content='\n'.join(content_lines).rstrip(),
                raw_content='\n'.join(lines[start_idx:i])
            )
            return block, i - start_idx
        
        return None, 0
    
    def _parse_header(self, line: str, line_number: int) -> Optional[MarkdownBlock]:
        """Parse a header line."""
        match = self.header_pattern.match(line)
        if match:
            level = len(match.group(1))
            content = match.group(2).strip()
            return MarkdownBlock(
                block_type=BlockType.HEADER,
                content=content,
                level=level,
                line_start=line_number,
                line_end=line_number,
                raw_content=line
            )
        return None
    
    def _parse_underlined_header(self, lines: List[str], line_number: int) -> Optional[MarkdownBlock]:
        """Parse an underlined header (setext style)."""
        if len(lines) < 2:
            return None
        
        match = self.underlined_header_pattern.match('\n'.join(lines))
        if match:
            content = match.group(1).strip()
            underline_char = match.group(2)
            level = 1 if underline_char == '=' else 2
            
            return MarkdownBlock(
                block_type=BlockType.HEADER,
                content=content,
                level=level,
                line_start=line_number,
                line_end=line_number + 1,
                raw_content='\n'.join(lines)
            )
        return None
    
    def _parse_list_item(self, line: str, line_number: int) -> Optional[MarkdownBlock]:
        """Parse a list item."""
        # Try unordered list first
        match = self.unordered_list_pattern.match(line)
        if match:
            indent = match.group(1)
            marker = match.group(2)
            content = match.group(3)
            return MarkdownBlock(
                block_type=BlockType.UNORDERED_LIST,
                content=content,
                level=len(indent),
                line_start=line_number,
                line_end=line_number,
                raw_content=line
            )
        
        # Try ordered list
        match = self.ordered_list_pattern.match(line)
        if match:
            indent = match.group(1)
            number = match.group(2)
            content = match.group(3)
            return MarkdownBlock(
                block_type=BlockType.ORDERED_LIST,
                content=content,
                level=len(indent),
                line_start=line_number,
                line_end=line_number,
                raw_content=line
            )
        
        return None
    
    def _parse_blockquote(self, line: str, line_number: int) -> Optional[MarkdownBlock]:
        """Parse a blockquote line."""
        match = self.blockquote_pattern.match(line)
        if match:
            level = len(match.group(1))
            content = match.group(2)
            return MarkdownBlock(
                block_type=BlockType.BLOCKQUOTE,
                content=content,
                level=level,
                line_start=line_number,
                line_end=line_number,
                raw_content=line
            )
        return None
    
    def _parse_horizontal_rule(self, line: str, line_number: int) -> Optional[MarkdownBlock]:
        """Parse a horizontal rule."""
        if self.horizontal_rule_pattern.match(line):
            return MarkdownBlock(
                block_type=BlockType.HORIZONTAL_RULE,
                content="---",
                line_start=line_number,
                line_end=line_number,
                raw_content=line
            )
        return None
    
    def _parse_table_row(self, line: str, line_number: int) -> Optional[MarkdownBlock]:
        """Parse a table row."""
        if self.table_pattern.match(line):
            # Extract cell content
            cells = [cell.strip() for cell in line.split('|')[1:-1]]
            return MarkdownBlock(
                block_type=BlockType.TABLE,
                content='|'.join(cells),
                line_start=line_number,
                line_end=line_number,
                raw_content=line
            )
        return None
    
    def get_code_blocks(self, markdown_content: str) -> List[MarkdownBlock]:
        """
        Extract only code blocks from Markdown content.
        
        Args:
            markdown_content (str): The Markdown content to parse
            
        Returns:
            List[MarkdownBlock]: List of code blocks only
        """
        blocks = self.parse(markdown_content)
        return [block for block in blocks if block.block_type in [BlockType.CODE_BLOCK, BlockType.INDENTED_CODE]]
    
    def get_headers(self, markdown_content: str) -> List[MarkdownBlock]:
        """
        Extract only headers from Markdown content.
        
        Args:
            markdown_content (str): The Markdown content to parse
            
        Returns:
            List[MarkdownBlock]: List of headers only
        """
        blocks = self.parse(markdown_content)
        return [block for block in blocks if block.block_type == BlockType.HEADER]
    
    def get_blocks_by_type(self, markdown_content: str, block_type: BlockType) -> List[MarkdownBlock]:
        """
        Extract blocks of a specific type from Markdown content.
        
        Args:
            markdown_content (str): The Markdown content to parse
            block_type (BlockType): The type of blocks to extract
            
        Returns:
            List[MarkdownBlock]: List of blocks of the specified type
        """
        blocks = self.parse(markdown_content)
        return [block for block in blocks if block.block_type == block_type]
    
    def to_dict(self, blocks: List[MarkdownBlock]) -> List[Dict[str, Any]]:
        """
        Convert parsed blocks to dictionary format for JSON serialization.
        
        Args:
            blocks (List[MarkdownBlock]): List of parsed blocks
            
        Returns:
            List[Dict[str, Any]]: List of block dictionaries
        """
        return [
            {
                'type': block.block_type.value,
                'content': block.content,
                'language': block.language,
                'level': block.level,
                'line_start': block.line_start,
                'line_end': block.line_end,
                'raw_content': block.raw_content
            }
            for block in blocks
        ]


# Convenience function for quick parsing
def parse_markdown(content: str) -> List[MarkdownBlock]:
    """
    Convenience function to parse Markdown content.
    
    Args:
        content (str): The Markdown content to parse
        
    Returns:
        List[MarkdownBlock]: List of parsed Markdown blocks
    """
    parser = MarkdownParser()
    return parser.parse(content)


# Example usage and testing
if __name__ == "__main__":
    # Example Markdown content for testing
    sample_markdown = """# Main Header

This is a regular paragraph with some text.

## Code Examples

Here's a Python code block:

```python
def hello_world():
    print("Hello, World!")
    return True
```

And here's some indented code:

    function greet(name) {
        console.log(`Hello, ${name}!`);
    }

### Lists and Other Elements

- First item
- Second item
  - Nested item
  - Another nested item

1. Numbered item
2. Another numbered item

> This is a blockquote
> with multiple lines

---

| Column 1 | Column 2 | Column 3 |
|----------|----------|----------|
| Data 1   | Data 2   | Data 3   |

Final paragraph.
"""
    
    # Test the parser
    parser = MarkdownParser()
    blocks = parser.parse(sample_markdown)
    
    print("Parsed Markdown Blocks:")
    print("=" * 50)
    
    for i, block in enumerate(blocks, 1):
        print(f"{i}. {block.block_type.value.upper()}")
        if block.level:
            print(f"   Level: {block.level}")
        if block.language:
            print(f"   Language: {block.language}")
        print(f"   Content: {repr(block.content[:50])}...")
        print(f"   Lines: {block.line_start}-{block.line_end}")
        print()
