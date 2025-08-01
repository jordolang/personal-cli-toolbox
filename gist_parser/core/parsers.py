"""
Script Parser Module

Contains parsers for various scripting languages and file types.
Identifies executable sections and extracts metadata.
Supports additional parsers as plugins for extensibility.
"""

from typing import List, Dict, Optional, Any
from dataclasses import dataclass
import re
from .file_type_detector import FileTypeDetector


@dataclass
class ParsedFile:
    """Represents a parsed file with extracted metadata"""
    filename: str
    file_type: str
    executable_content: List[str]
    comments: List[str]
    instructions: List[str]
    dependencies: List[str]
    metadata: Dict[str, Any]
    is_executable: bool


class BaseFileParser:
    """Base class for file parsers"""
    
    def parse(self, filename: str, file_content: str) -> ParsedFile:
        raise NotImplementedError("Must implement parse method")


class PythonFileParser(BaseFileParser):
    """Parser for Python files"""

    def parse(self, filename: str, file_content: str) -> ParsedFile:
        instructions = file_content.splitlines()
        comments = []
        dependencies = []
        executable_content = []
        metadata = {}
        
        # Extract docstrings, comments, and dependencies
        in_multiline_comment = False
        multiline_delim = None
        
        for line in instructions:
            stripped = line.strip()
            
            # Handle multiline strings/docstrings
            if not in_multiline_comment:
                if stripped.startswith('"""') or stripped.startswith("'''"):
                    in_multiline_comment = True
                    multiline_delim = stripped[:3]
                    comments.append(line)
                    continue
            else:
                comments.append(line)
                if stripped.endswith(multiline_delim):
                    in_multiline_comment = False
                continue
            
            # Single line comments
            if stripped.startswith('#'):
                comments.append(line)
                continue
            
            # Dependencies (imports)
            if stripped.startswith(('import ', 'from ')):
                dependencies.append(stripped)
            
            # Executable content (non-empty, non-comment lines)
            if stripped and not stripped.startswith('#'):
                executable_content.append(line)
        
        # Extract metadata
        if any('if __name__ == "__main__"' in line for line in instructions):
            metadata['has_main'] = True
            
        # Check for shebang
        if instructions and instructions[0].startswith('#!'):
            metadata['shebang'] = instructions[0]
        
        return ParsedFile(
            filename=filename,
            file_type='python',
            executable_content=executable_content,
            comments=comments,
            instructions=instructions,
            dependencies=dependencies,
            metadata=metadata,
            is_executable=bool(executable_content)
        )


class BashFileParser(BaseFileParser):
    """Parser for Bash/Shell files"""
    
    def parse(self, filename: str, file_content: str) -> ParsedFile:
        instructions = file_content.splitlines()
        comments = []
        dependencies = []
        executable_content = []
        metadata = {}
        
        for line in instructions:
            stripped = line.strip()
            
            # Comments
            if stripped.startswith('#'):
                comments.append(line)
                continue
            
            # Dependencies (source, require, etc.)
            if stripped.startswith(('source ', '. ', 'require ')):
                dependencies.append(stripped)
            
            # Executable content
            if stripped and not stripped.startswith('#'):
                executable_content.append(line)
        
        # Extract metadata
        if instructions and instructions[0].startswith('#!'):
            metadata['shebang'] = instructions[0]
        
        return ParsedFile(
            filename=filename,
            file_type='bash',
            executable_content=executable_content,
            comments=comments,
            instructions=instructions,
            dependencies=dependencies,
            metadata=metadata,
            is_executable=bool(executable_content)
        )


class JavaScriptFileParser(BaseFileParser):
    """Parser for JavaScript files"""
    
    def parse(self, filename: str, file_content: str) -> ParsedFile:
        instructions = file_content.splitlines()
        comments = []
        dependencies = []
        executable_content = []
        metadata = {}
        
        in_multiline_comment = False
        
        for line in instructions:
            stripped = line.strip()
            
            # Handle multiline comments
            if '/*' in stripped and not in_multiline_comment:
                in_multiline_comment = True
                comments.append(line)
                if '*/' in stripped:
                    in_multiline_comment = False
                continue
            elif in_multiline_comment:
                comments.append(line)
                if '*/' in stripped:
                    in_multiline_comment = False
                continue
            
            # Single line comments
            if stripped.startswith('//'):
                comments.append(line)
                continue
            
            # Dependencies (require, import)
            if any(stripped.startswith(dep) for dep in ['require(', 'import ', 'const ', 'let ', 'var '] if 'require(' in dep or 'import' in dep):
                dependencies.append(stripped)
            
            # Executable content
            if stripped and not stripped.startswith('//'):
                executable_content.append(line)
        
        # Check for shebang
        if instructions and instructions[0].startswith('#!'):
            metadata['shebang'] = instructions[0]
        
        return ParsedFile(
            filename=filename,
            file_type='javascript',
            executable_content=executable_content,
            comments=comments,
            instructions=instructions,
            dependencies=dependencies,
            metadata=metadata,
            is_executable=bool(executable_content)
        )


class GenericFileParser(BaseFileParser):
    """Generic parser for unsupported file types"""
    
    def parse(self, filename: str, file_content: str) -> ParsedFile:
        instructions = file_content.splitlines()
        
        return ParsedFile(
            filename=filename,
            file_type='generic',
            executable_content=instructions,
            comments=[],
            instructions=instructions,
            dependencies=[],
            metadata={'original_content': file_content},
            is_executable=True  # Assume generic files might be executable
        )


class ScriptParser:
    """Main script parser that delegates to specific file parsers based on file type"""

    def __init__(self):
        self.file_detector = FileTypeDetector()
        self.parsers: Dict[str, BaseFileParser] = {
            'python': PythonFileParser(),
            'bash': BashFileParser(),
            'javascript': JavaScriptFileParser(),
            'generic': GenericFileParser(),
        }

    def parse_file(self, filename: str, file_content: str) -> ParsedFile:
        """Parse a file based on its detected type"""
        file_type, confidence = self.file_detector.detect_file_type(filename, file_content)
        
        # Use generic parser if no specific parser available
        if file_type not in self.parsers:
            file_type = 'generic'
        
        parser = self.parsers[file_type]
        parsed_file = parser.parse(filename, file_content)
        
        # Add detection metadata
        parsed_file.metadata['detected_type'] = file_type
        parsed_file.metadata['detection_confidence'] = confidence
        parsed_file.is_executable = self.file_detector.is_executable(filename, file_content)
        
        return parsed_file

    def register_parser(self, file_type: str, parser: BaseFileParser) -> None:
        """Register a new parser for a specific file type"""
        self.parsers[file_type] = parser

