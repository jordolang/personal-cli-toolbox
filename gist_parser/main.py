"""
Main entry point for the Gist Parser system.
Handles fetching, parsing, and ordering of gists based on user requirements.
"""

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Dict, Any, List, Optional
from core.gist_fetcher import GitHubGistFetcher, GistMetadata
from core.parsers import ScriptParser, ParsedFile
from core.gist_order_handler import GistOrderHandler, OrderedGist
from core.markdown_parser import MarkdownParser, BlockType


class GistParserSystem:
    """Main system for parsing GitHub gists"""
    
    def __init__(self, github_token: str = None, username: str = "jordolang"):
        """Initialize the gist parser system"""
        self.fetcher = GitHubGistFetcher(username=username, token=github_token)
        self.parser = ScriptParser()
        self.order_handler = GistOrderHandler()
    
    def process_gist(self, gist_url_or_id: str) -> Dict[str, Any]:
        """
        Process a complete gist: fetch, order, and parse all files
        
        Args:
            gist_url_or_id: Gist URL or ID to process
            
        Returns:
            Dictionary containing processed gist information
        """
        try:
            # Fetch gist metadata and content
            print(f"Fetching gist: {gist_url_or_id}")
            gist_metadata = self.fetcher.fetch_gist(gist_url_or_id)
            
            # Extract file content for ordering
            file_contents = {filename: gist_file.content 
                           for filename, gist_file in gist_metadata.files.items()}
            
            # Order files by dependencies and priority
            print("Analyzing file dependencies and ordering...")
            ordered_gist = self.order_handler.order_files_by_dependency(file_contents)
            
            # Parse each file
            parsed_files = {}
            print("\nParsing files...")
            
            for filename in ordered_gist.execution_order:
                print(f"  Processing: {filename}")
                file_content = ordered_gist.files[filename]
                
                try:
                    parsed_file = self.parser.parse_file(filename, file_content)
                    parsed_files[filename] = parsed_file
                    
                    # Print summary
                    print(f"    Type: {parsed_file.file_type}")
                    print(f"    Executable: {parsed_file.is_executable}")
                    print(f"    Dependencies: {len(parsed_file.dependencies)}")
                    print(f"    Comments: {len(parsed_file.comments)}")
                    
                except Exception as e:
                    print(f"    Error parsing {filename}: {e}")
                    continue
            
            return {
                'gist_metadata': gist_metadata,
                'ordered_gist': ordered_gist,
                'parsed_files': parsed_files,
                'execution_order': ordered_gist.execution_order,
                'dependency_graph': ordered_gist.dependency_graph
            }
            
        except Exception as e:
            print(f"Error processing gist: {e}")
            return None
    
    def print_detailed_analysis(self, result: Dict[str, Any]):
        """Print detailed analysis of the processed gist"""
        if not result:
            print("No result to analyze")
            return
        
        gist_metadata = result['gist_metadata']
        parsed_files = result['parsed_files']
        dependency_graph = result['dependency_graph']
        
        print("\n" + "="*80)
        print("DETAILED GIST ANALYSIS")
        print("="*80)
        
        print(f"\nGist Information:")
        print(f"  ID: {gist_metadata.id}")
        print(f"  Description: {gist_metadata.description}")
        print(f"  Owner: {gist_metadata.owner}")
        print(f"  Public: {gist_metadata.public}")
        print(f"  Files: {len(gist_metadata.files)}")
        
        print(f"\nExecution Order:")
        for i, filename in enumerate(result['execution_order'], 1):
            print(f"  {i}. {filename}")
        
        if dependency_graph:
            print(f"\nDependency Graph:")
            for filename, deps in dependency_graph.items():
                if deps:
                    print(f"  {filename} depends on: {', '.join(deps)}")
        
        print(f"\nFile Analysis:")
        for filename, parsed_file in parsed_files.items():
            print(f"\n  📄 {filename}")
            print(f"     Type: {parsed_file.file_type}")
            print(f"     Executable: {'✅' if parsed_file.is_executable else '❌'}")
            print(f"     Lines: {len(parsed_file.instructions)}")
            print(f"     Executable lines: {len(parsed_file.executable_content)}")
            print(f"     Comments: {len(parsed_file.comments)}")
            print(f"     Dependencies: {len(parsed_file.dependencies)}")
            
            if parsed_file.dependencies:
                print(f"     📦 Dependencies: {', '.join(parsed_file.dependencies[:3])}" + 
                     ("..." if len(parsed_file.dependencies) > 3 else ""))
            
            if parsed_file.metadata:
                interesting_metadata = {k: v for k, v in parsed_file.metadata.items() 
                                       if k not in ['original_content']}
                if interesting_metadata:
                    print(f"     ℹ️  Metadata: {interesting_metadata}")
    
    def export_execution_script(self, result: Dict[str, Any], output_file: str = None):
        """Export executable files as a combined script"""
        if not result:
            print("No result to export")
            return
        
        parsed_files = result['parsed_files']
        execution_order = result['execution_order']
        
        script_lines = []
        script_lines.append("#!/bin/bash")
        script_lines.append("# Generated execution script")
        
        # Add source information based on available data
        if 'gist_metadata' in result:
            script_lines.append(f"# Gist: {result['gist_metadata'].html_url}")
        elif 'file_path' in result:
            script_lines.append(f"# Source: {result['file_path']}")
        elif 'source_file' in result:
            script_lines.append(f"# Source: {result['source_file']} (Markdown extraction)")
        
        script_lines.append("# Generated by gist-parser\n")
        
        for filename in execution_order:
            if filename in parsed_files:
                parsed_file = parsed_files[filename]
                if parsed_file.is_executable and parsed_file.executable_content:
                    script_lines.append(f"\n# === {filename} ===")
                    
                    if parsed_file.file_type == 'python':
                        script_lines.append(f"python3 << 'EOF_{filename.replace('.', '_').upper()}'")
                        script_lines.extend(parsed_file.executable_content)
                        script_lines.append(f"EOF_{filename.replace('.', '_').upper()}")
                    elif parsed_file.file_type in ['bash', 'sh']:
                        script_lines.extend(parsed_file.executable_content)
                    else:
                        script_lines.append(f"# Unsupported execution type: {parsed_file.file_type}")
                        script_lines.extend([f"# {line}" for line in parsed_file.executable_content])
        
        combined_script = "\n".join(script_lines)
        
        if output_file:
            with open(output_file, 'w') as f:
                f.write(combined_script)
            print(f"Execution script saved to: {output_file}")
        else:
            print("\n" + "="*60)
            print("COMBINED EXECUTION SCRIPT")
            print("="*60)
            print(combined_script)
    
    def process_local_file(self, file_path: str) -> Optional[Dict[str, Any]]:
        """Process a local file and parse its content"""
        try:
            file_path = Path(file_path)
            if not file_path.exists():
                print(f"Error: File '{file_path}' does not exist")
                return None
            
            print(f"Processing local file: {file_path}")
            
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # Create a simple file structure similar to gist
            file_contents = {file_path.name: content}
            
            # Order files (single file case)
            ordered_gist = self.order_handler.order_files_by_dependency(file_contents)
            
            # Parse the file
            parsed_files = {}
            try:
                parsed_file = self.parser.parse_file(file_path.name, content)
                parsed_files[file_path.name] = parsed_file
                
                print(f"  Type: {parsed_file.file_type}")
                print(f"  Executable: {parsed_file.is_executable}")
                print(f"  Dependencies: {len(parsed_file.dependencies)}")
                print(f"  Comments: {len(parsed_file.comments)}")
                
            except Exception as e:
                print(f"Error parsing {file_path.name}: {e}")
                return None
            
            return {
                'file_path': str(file_path),
                'ordered_gist': ordered_gist,
                'parsed_files': parsed_files,
                'execution_order': ordered_gist.execution_order,
                'dependency_graph': ordered_gist.dependency_graph
            }
            
        except Exception as e:
            print(f"Error processing local file: {e}")
            return None
    
    def convert_to_markdown(self, result: Dict[str, Any], output_file: str = None, include_analysis: bool = True) -> str:
        """Convert processed gist or file to Markdown format"""
        if not result:
            print("No result to convert")
            return ""
        
        markdown_lines = []
        
        # Add header based on source type
        if 'gist_metadata' in result:
            # Gist conversion
            gist_metadata = result['gist_metadata']
            markdown_lines.append(f"# Gist: {gist_metadata.description or 'Untitled'}")
            markdown_lines.append(f"")
            markdown_lines.append(f"**Source:** [{gist_metadata.html_url}]({gist_metadata.html_url})")
            markdown_lines.append(f"**Owner:** {gist_metadata.owner}")
            markdown_lines.append(f"**Public:** {'Yes' if gist_metadata.public else 'No'}")
            markdown_lines.append(f"**Files:** {len(gist_metadata.files)}")
        else:
            # Local file conversion
            file_path = result.get('file_path', 'Unknown')
            markdown_lines.append(f"# File: {Path(file_path).name}")
            markdown_lines.append(f"")
            markdown_lines.append(f"**Source:** `{file_path}`")
        
        markdown_lines.append(f"**Generated:** {self._get_timestamp()}")
        markdown_lines.append(f"")
        
        # Add execution order if multiple files
        execution_order = result['execution_order']
        if len(execution_order) > 1:
            markdown_lines.append(f"## Execution Order")
            markdown_lines.append(f"")
            for i, filename in enumerate(execution_order, 1):
                markdown_lines.append(f"{i}. `{filename}`")
            markdown_lines.append(f"")
        
        # Add dependency graph if available
        dependency_graph = result.get('dependency_graph', {})
        if dependency_graph and any(deps for deps in dependency_graph.values()):
            markdown_lines.append(f"## Dependencies")
            markdown_lines.append(f"")
            for filename, deps in dependency_graph.items():
                if deps:
                    markdown_lines.append(f"- `{filename}` depends on: {', '.join(f'`{dep}`' for dep in deps)}")
            markdown_lines.append(f"")
        
        # Add files content
        parsed_files = result['parsed_files']
        for filename in execution_order:
            if filename in parsed_files:
                parsed_file = parsed_files[filename]
                
                markdown_lines.append(f"## File: {filename}")
                markdown_lines.append(f"")
                
                if include_analysis:
                    markdown_lines.append(f"**Type:** {parsed_file.file_type}")
                    markdown_lines.append(f"**Executable:** {'Yes' if parsed_file.is_executable else 'No'}")
                    markdown_lines.append(f"**Lines:** {len(parsed_file.instructions)}")
                    markdown_lines.append(f"**Dependencies:** {len(parsed_file.dependencies)}")
                    
                    if parsed_file.dependencies:
                        deps_list = ', '.join(f'`{dep}`' for dep in parsed_file.dependencies[:5])
                        if len(parsed_file.dependencies) > 5:
                            deps_list += f" ... and {len(parsed_file.dependencies) - 5} more"
                        markdown_lines.append(f"**Key Dependencies:** {deps_list}")
                    
                    markdown_lines.append(f"")
                
                # Add the actual content
                content = '\n'.join(parsed_file.instructions)
                
                # Detect language for code block
                language = self._detect_markdown_language(parsed_file.file_type, filename)
                
                markdown_lines.append(f"```{language}")
                markdown_lines.append(content)
                markdown_lines.append(f"```")
                markdown_lines.append(f"")
        
        markdown_content = '\n'.join(markdown_lines)
        
        if output_file:
            with open(output_file, 'w', encoding='utf-8') as f:
                f.write(markdown_content)
            print(f"Markdown conversion saved to: {output_file}")
        
        return markdown_content
    
    def parse_markdown_file(self, file_path: str) -> Optional[Dict[str, Any]]:
        """Parse a Markdown file and extract code blocks"""
        try:
            file_path = Path(file_path)
            if not file_path.exists():
                print(f"Error: File '{file_path}' does not exist")
                return None
            
            print(f"Parsing Markdown file: {file_path}")
            
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # Parse the markdown
            md_parser = MarkdownParser()
            blocks = md_parser.parse(content)
            
            # Extract code blocks
            code_blocks = [block for block in blocks if block.block_type in [BlockType.CODE_BLOCK, BlockType.INDENTED_CODE]]
            
            if not code_blocks:
                print("No code blocks found in the Markdown file")
                return None
            
            print(f"Found {len(code_blocks)} code blocks")
            
            # Create file structure from code blocks
            file_contents = {}
            parsed_files = {}
            
            for i, block in enumerate(code_blocks):
                # Generate filename based on language or index
                language = block.language or 'text'
                filename = f"block_{i+1}.{self._get_file_extension(language)}"
                file_contents[filename] = block.content
                
                print(f"  Processing code block {i+1}: {language} ({len(block.content.split())} lines)")
                
                try:
                    parsed_file = self.parser.parse_file(filename, block.content)
                    parsed_files[filename] = parsed_file
                    
                    print(f"    Type: {parsed_file.file_type}")
                    print(f"    Executable: {parsed_file.is_executable}")
                    
                except Exception as e:
                    print(f"    Error parsing code block: {e}")
                    continue
            
            # Order the extracted code blocks
            ordered_gist = self.order_handler.order_files_by_dependency(file_contents)
            
            return {
                'source_file': str(file_path),
                'markdown_blocks': blocks,
                'code_blocks': code_blocks,
                'ordered_gist': ordered_gist,
                'parsed_files': parsed_files,
                'execution_order': ordered_gist.execution_order,
                'dependency_graph': ordered_gist.dependency_graph
            }
            
        except Exception as e:
            print(f"Error parsing Markdown file: {e}")
            return None
    
    def _detect_markdown_language(self, file_type: str, filename: str) -> str:
        """Detect appropriate language identifier for Markdown code blocks"""
        # Language mapping
        language_map = {
            'python': 'python',
            'javascript': 'javascript',
            'bash': 'bash',
            'sh': 'bash',
            'powershell': 'powershell',
            'sql': 'sql',
            'json': 'json',
            'yaml': 'yaml',
            'xml': 'xml',
            'html': 'html',
            'css': 'css',
            'java': 'java',
            'cpp': 'cpp',
            'c': 'c',
            'go': 'go',
            'rust': 'rust',
            'php': 'php',
            'ruby': 'ruby',
            'swift': 'swift',
            'typescript': 'typescript'
        }
        
        # Try file type first
        if file_type in language_map:
            return language_map[file_type]
        
        # Try file extension
        ext = Path(filename).suffix.lower().lstrip('.')
        if ext in language_map:
            return language_map[ext]
        
        # Default to text
        return 'text'
    
    def _get_file_extension(self, language: str) -> str:
        """Get appropriate file extension for a language"""
        extension_map = {
            'python': 'py',
            'javascript': 'js',
            'bash': 'sh',
            'powershell': 'ps1',
            'sql': 'sql',
            'json': 'json',
            'yaml': 'yml',
            'xml': 'xml',
            'html': 'html',
            'css': 'css',
            'java': 'java',
            'cpp': 'cpp',
            'c': 'c',
            'go': 'go',
            'rust': 'rs',
            'php': 'php',
            'ruby': 'rb',
            'swift': 'swift',
            'typescript': 'ts'
        }
        
        return extension_map.get(language, 'txt')
    
    def _get_timestamp(self) -> str:
        """Get current timestamp for documentation"""
        from datetime import datetime
        return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def main():
    """Enhanced CLI interface with Markdown conversion support"""
    parser = argparse.ArgumentParser(
        description="Parse and analyze GitHub Gists or local files with optional Markdown conversion",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Process a GitHub Gist
  %(prog)s https://gist.github.com/user/1234567890
  
  # Process a local file
  %(prog)s --file script.py
  
  # Convert gist to Markdown
  %(prog)s https://gist.github.com/user/1234567890 --to-markdown output.md
  
  # Parse Markdown file and extract code blocks
  %(prog)s --from-markdown README.md --output-script combined.sh
  
  # Process local file and convert to Markdown
  %(prog)s --file script.py --to-markdown script_analysis.md
        """
    )
    
    # Input source options (mutually exclusive)
    input_group = parser.add_mutually_exclusive_group(required=True)
    input_group.add_argument(
        "gist_url_or_id",
        nargs="?",
        help="GitHub Gist URL or ID to process"
    )
    input_group.add_argument(
        "-f", "--file",
        help="Local file to process"
    )
    input_group.add_argument(
        "--from-markdown",
        help="Parse Markdown file and extract code blocks"
    )
    
    # Output options
    parser.add_argument(
        "-o", "--output-script",
        help="Output file for generated execution script"
    )
    parser.add_argument(
        "--to-markdown",
        help="Convert processed content to Markdown format and save to file"
    )
    parser.add_argument(
        "--format",
        choices=["human", "json", "markdown"],
        default="human",
        help="Output format for analysis (default: human)"
    )
    
    # Analysis options
    parser.add_argument(
        "--no-analysis",
        action="store_true",
        help="Skip detailed analysis in output"
    )
    parser.add_argument(
        "--include-dependencies",
        action="store_true",
        help="Include dependency analysis in Markdown output"
    )
    parser.add_argument(
        "--verbose",
        action="store_true",
        help="Enable verbose output during processing"
    )
    
    # GitHub options
    parser.add_argument(
        "--github-token",
        help="GitHub personal access token (alternatively use GITHUB_TOKEN env var)"
    )
    parser.add_argument(
        "--username",
        default="jordolang",
        help="GitHub username for gist operations (default: jordolang)"
    )
    
    args = parser.parse_args()
    
    # Handle empty gist_url_or_id when other options are used
    if not any([args.gist_url_or_id, args.file, args.from_markdown]):
        parser.error("Must specify either a gist URL/ID, --file, or --from-markdown")
    
    # Get GitHub token from args or environment
    github_token = args.github_token or os.getenv("GITHUB_TOKEN")
    if not github_token and args.gist_url_or_id:
        print("Warning: No GITHUB_TOKEN found. Only public gists will be accessible.")
    
    # Initialize system
    system = GistParserSystem(github_token=github_token, username=args.username)
    
    # Process input based on type
    result = None
    
    if args.gist_url_or_id:
        # Process GitHub Gist
        if not args.verbose:
            # Suppress processing output for cleaner results
            import io
            from contextlib import redirect_stdout
            f = io.StringIO()
            with redirect_stdout(f):
                result = system.process_gist(args.gist_url_or_id)
        else:
            result = system.process_gist(args.gist_url_or_id)
            
    elif args.file:
        # Process local file
        if args.verbose:
            print(f"Processing local file: {args.file}")
        result = system.process_local_file(args.file)
        
    elif args.from_markdown:
        # Parse Markdown file
        if args.verbose:
            print(f"Parsing Markdown file: {args.from_markdown}")
        result = system.parse_markdown_file(args.from_markdown)
    
    if not result:
        print("Failed to process input", file=sys.stderr)
        sys.exit(1)
    
    # Handle output based on format and options
    if args.format == "json":
        # JSON output
        output_data = {
            'execution_order': result.get('execution_order', []),
            'dependency_graph': result.get('dependency_graph', {}),
            'files': {}
        }
        
        parsed_files = result.get('parsed_files', {})
        for filename, parsed_file in parsed_files.items():
            output_data['files'][filename] = {
                'type': parsed_file.file_type,
                'executable': parsed_file.is_executable,
                'dependencies': parsed_file.dependencies,
                'lines': len(parsed_file.instructions)
            }
        
        print(json.dumps(output_data, indent=2))
        
    elif args.format == "markdown" or args.to_markdown:
        # Markdown output
        markdown_content = system.convert_to_markdown(
            result, 
            output_file=args.to_markdown,
            include_analysis=not args.no_analysis
        )
        
        if not args.to_markdown:
            print(markdown_content)
            
    else:
        # Human-readable output (default)
        if not args.no_analysis:
            if 'gist_metadata' in result:
                system.print_detailed_analysis(result)
            else:
                # Print analysis for local files or markdown extractions
                print("\n" + "="*80)
                print("FILE ANALYSIS")
                print("="*80)
                
                if 'file_path' in result:
                    print(f"\nSource: {result['file_path']}")
                elif 'source_file' in result:
                    print(f"\nSource: {result['source_file']} (Markdown extraction)")
                    print(f"Code blocks found: {len(result.get('code_blocks', []))}")
                
                execution_order = result.get('execution_order', [])
                print(f"\nExecution Order:")
                for i, filename in enumerate(execution_order, 1):
                    print(f"  {i}. {filename}")
                
                dependency_graph = result.get('dependency_graph', {})
                if dependency_graph and any(deps for deps in dependency_graph.values()):
                    print(f"\nDependency Graph:")
                    for filename, deps in dependency_graph.items():
                        if deps:
                            print(f"  {filename} depends on: {', '.join(deps)}")
                
                parsed_files = result.get('parsed_files', {})
                print(f"\nFile Analysis:")
                for filename, parsed_file in parsed_files.items():
                    print(f"\n  📄 {filename}")
                    print(f"     Type: {parsed_file.file_type}")
                    print(f"     Executable: {'✅' if parsed_file.is_executable else '❌'}")
                    print(f"     Lines: {len(parsed_file.instructions)}")
                    print(f"     Dependencies: {len(parsed_file.dependencies)}")
                    
                    if parsed_file.dependencies:
                        print(f"     📦 Dependencies: {', '.join(parsed_file.dependencies[:3])}" + 
                             ("..." if len(parsed_file.dependencies) > 3 else ""))
    
    # Generate execution script if requested
    if args.output_script:
        system.export_execution_script(result, args.output_script)
        print(f"\nExecution script saved to: {args.output_script}")


if __name__ == "__main__":
    main()

