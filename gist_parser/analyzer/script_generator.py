#!/usr/bin/env python3
"""
Script Generator for Code Block Analyzer
Converts analyzed code blocks into executable scripts with dependency injection.
"""

import os
import re
import stat
from pathlib import Path
from typing import Dict, List, Any, Optional, Union
from enum import Enum

from code_analyzer import CodeAnalyzer, DependencyType


class ScriptFormat(Enum):
    """Supported script output formats."""
    PYTHON = "python"
    JAVASCRIPT = "javascript"
    BASH = "bash"
    BATCH = "batch"
    POWERSHELL = "powershell"


class ScriptGenerator:
    """Generate executable scripts from analyzed code blocks with dependency injection."""
    
    def __init__(self):
        self.analyzer = CodeAnalyzer()
        
        # Language-specific configurations
        self.language_config = {
            'python': {
                'extension': '.py',
                'shebang': '#!/usr/bin/env python3',
                'comment_single': '#',
                'comment_multi_start': '"""',
                'comment_multi_end': '"""',
                'executable': True,
            },
            'javascript': {
                'extension': '.js',
                'shebang': '#!/usr/bin/env node',
                'comment_single': '//',
                'comment_multi_start': '/*',
                'comment_multi_end': '*/',
                'executable': True,
            },
            'bash': {
                'extension': '.sh',
                'shebang': '#!/bin/bash',
                'comment_single': '#',
                'comment_multi_start': '<<COMMENT',
                'comment_multi_end': 'COMMENT',
                'executable': True,
            },
            'batch': {
                'extension': '.bat',
                'shebang': '@echo off',
                'comment_single': 'REM',
                'comment_multi_start': 'REM',
                'comment_multi_end': '',
                'executable': False,
            },
            'powershell': {
                'extension': '.ps1',
                'shebang': '',
                'comment_single': '#',
                'comment_multi_start': '<#',
                'comment_multi_end': '#>',
                'executable': False,
            },
        }
    
    def detect_script_format(self, language: str, code: str) -> ScriptFormat:
        """Detect the appropriate script format based on language and code content."""
        language = language.lower()
        
        if language == 'python':
            return ScriptFormat.PYTHON
        elif language == 'javascript':
            return ScriptFormat.JAVASCRIPT
        elif language == 'bash':
            return ScriptFormat.BASH
        elif 'batch' in language or '.bat' in code or '@echo off' in code:
            return ScriptFormat.BATCH
        elif 'powershell' in language or '.ps1' in code or 'PowerShell' in code:
            return ScriptFormat.POWERSHELL
        else:
            # Default fallback based on common patterns
            if 'def ' in code or 'import ' in code:
                return ScriptFormat.PYTHON
            elif 'function' in code and ('=>' in code or 'require(' in code):
                return ScriptFormat.JAVASCRIPT
            elif '#!/bin/bash' in code or 'echo ' in code:
                return ScriptFormat.BASH
            else:
                return ScriptFormat.PYTHON  # Default fallback
    
    def comment_out_text(self, text: str, language: str, is_multiline: bool = False) -> str:
        """Comment out text using appropriate syntax for the language."""
        if language not in self.language_config:
            language = 'python'  # Default fallback
        
        config = self.language_config[language]
        lines = text.strip().split('\n')
        
        if is_multiline and config['comment_multi_start']:
            # Use multi-line comments if available
            commented = [config['comment_multi_start']]
            commented.extend(lines)
            commented.append(config['comment_multi_end'])
            return '\n'.join(commented)
        else:
            # Use single-line comments
            comment_char = config['comment_single']
            commented_lines = []
            for line in lines:
                if line.strip():
                    commented_lines.append(f"{comment_char} {line}")
                else:
                    commented_lines.append("")
            return '\n'.join(commented_lines)
    
    def inject_dependency_values(self, code: str, resolved_dependencies: Dict[str, Any], 
                                language: str) -> str:
        """Inject resolved dependency values into the code."""
        modified_code = code
        
        # Inject environment variables
        if 'environment_variables' in resolved_dependencies:
            env_vars = resolved_dependencies['environment_variables']
            for var_name, var_value in env_vars.items():
                modified_code = self._inject_environment_variable(
                    modified_code, var_name, var_value, language
                )
        
        # Inject file path replacements
        if 'file_paths' in resolved_dependencies:
            file_paths = resolved_dependencies['file_paths']
            for old_path, new_path in file_paths.items():
                modified_code = self._inject_file_path(
                    modified_code, old_path, new_path, language
                )
        
        # Add command availability checks
        if 'commands' in resolved_dependencies:
            commands = resolved_dependencies['commands']
            command_checks = self._generate_command_checks(commands, language)
            if command_checks:
                modified_code = command_checks + '\n\n' + modified_code
        
        return modified_code
    
    def _inject_environment_variable(self, code: str, var_name: str, var_value: str, 
                                   language: str) -> str:
        """Inject environment variable values into code."""
        if language == 'python':
            # Replace os.environ['VAR'] and os.getenv('VAR') patterns
            patterns = [
                (rf'os\.environ\[["\']({re.escape(var_name)})["\'](?:\]|,\s*["\'][^"\']*["\'](?:\])?)', 
                 f'"{var_value}"'),
                (rf'os\.getenv\(["\']({re.escape(var_name)})["\'](?:,\s*["\'][^"\']*["\'])?\)', 
                 f'"{var_value}"'),
                (rf'getenv\(["\']({re.escape(var_name)})["\'](?:,\s*["\'][^"\']*["\'])?\)', 
                 f'"{var_value}"'),
            ]
        elif language == 'javascript':
            # Replace process.env.VAR and process.env['VAR'] patterns
            patterns = [
                (rf'process\.env\.{re.escape(var_name)}(?!\w)', f'"{var_value}"'),
                (rf'process\.env\[["\']({re.escape(var_name)})["\'](?:\])?', f'"{var_value}"'),
            ]
        elif language == 'bash':
            # Replace ${VAR} and $VAR patterns
            patterns = [
                (rf'\$\{{({re.escape(var_name)})\}}', var_value),
                (rf'\$({re.escape(var_name)})(?!\w)', var_value),
            ]
        else:
            return code
        
        modified_code = code
        for pattern, replacement in patterns:
            modified_code = re.sub(pattern, replacement, modified_code)
        
        return modified_code
    
    def _inject_file_path(self, code: str, old_path: str, new_path: str, language: str) -> str:
        """Inject file path replacements into code."""
        # Simple string replacement for file paths in quotes
        patterns = [
            (f'"{re.escape(old_path)}"', f'"{new_path}"'),
            (f"'{re.escape(old_path)}'", f"'{new_path}'"),
        ]
        
        modified_code = code
        for pattern, replacement in patterns:
            modified_code = re.sub(pattern, replacement, modified_code)
        
        return modified_code
    
    def _generate_command_checks(self, commands: Dict[str, bool], language: str) -> str:
        """Generate command availability checks."""
        available_commands = [cmd for cmd, available in commands.items() if available]
        if not available_commands:
            return ""
        
        if language == 'python':
            checks = []
            checks.append("import subprocess")
            checks.append("import sys")
            checks.append("")
            checks.append("# Check command availability")
            for cmd in available_commands:
                checks.append(f"try:")
                checks.append(f"    subprocess.run(['{cmd}', '--version'], capture_output=True, check=True)")
                checks.append(f"    print('✓ {cmd} is available')")
                checks.append(f"except (subprocess.CalledProcessError, FileNotFoundError):")
                checks.append(f"    print('✗ {cmd} is not available')")
                checks.append(f"    sys.exit(1)")
                checks.append("")
            return '\n'.join(checks)
        
        elif language == 'javascript':
            checks = []
            checks.append("const { execSync } = require('child_process');")
            checks.append("")
            checks.append("// Check command availability")
            for cmd in available_commands:
                checks.append(f"try {{")
                checks.append(f"    execSync('{cmd} --version', {{ stdio: 'ignore' }});")
                checks.append(f"    console.log('✓ {cmd} is available');")
                checks.append(f"}} catch (error) {{")
                checks.append(f"    console.error('✗ {cmd} is not available');")
                checks.append(f"    process.exit(1);")
                checks.append(f"}}")
                checks.append("")
            return '\n'.join(checks)
        
        elif language == 'bash':
            checks = []
            checks.append("# Check command availability")
            for cmd in available_commands:
                checks.append(f"if ! command -v {cmd} &> /dev/null; then")
                checks.append(f"    echo '✗ {cmd} is not available'")
                checks.append(f"    exit 1")
                checks.append(f"else")
                checks.append(f"    echo '✓ {cmd} is available'")
                checks.append(f"fi")
                checks.append("")
            return '\n'.join(checks)
        
        return ""
    
    def generate_script_header(self, language: str, title: str = None, 
                             description: str = None) -> str:
        """Generate script header with shebang and metadata."""
        if language not in self.language_config:
            language = 'python'
        
        config = self.language_config[language]
        header_lines = []
        
        # Add shebang if applicable
        if config['shebang']:
            header_lines.append(config['shebang'])
            header_lines.append("")
        
        # Add metadata as comments
        if title or description:
            comment_char = config['comment_single']
            header_lines.append(f"{comment_char} " + "="*50)
            if title:
                header_lines.append(f"{comment_char} {title}")
            if description:
                header_lines.append(f"{comment_char} {description}")
            header_lines.append(f"{comment_char} Generated by Code Block Analyzer")
            header_lines.append(f"{comment_char} " + "="*50)
            header_lines.append("")
        
        return '\n'.join(header_lines)
    
    def generate_script(self, code_blocks: List[str], analysis_results: List[Dict[str, Any]],
                       resolved_dependencies: Dict[str, Any] = None, 
                       output_format: ScriptFormat = None,
                       title: str = None, description: str = None) -> str:
        """Generate an executable script from analyzed code blocks."""
        if not code_blocks or not analysis_results:
            raise ValueError("Code blocks and analysis results are required")
        
        if len(code_blocks) != len(analysis_results):
            raise ValueError("Number of code blocks must match number of analysis results")
        
        # Determine the primary language and format
        languages = [result['analysis']['language'] for result in analysis_results]
        primary_language = max(set(languages), key=languages.count)  # Most common language
        
        if output_format is None:
            output_format = self.detect_script_format(primary_language, '\n'.join(code_blocks))
        
        script_language = output_format.value
        resolved_dependencies = resolved_dependencies or {}
        
        # Start building the script
        script_parts = []
        
        # Add header
        header = self.generate_script_header(
            script_language, 
            title or f"Generated {script_language.title()} Script",
            description or f"Converted from {len(code_blocks)} code block(s)"
        )
        script_parts.append(header)
        
        # Process each code block
        for i, (code_block, analysis_result) in enumerate(zip(code_blocks, analysis_results)):
            block_language = analysis_result['analysis']['language']
            classification = analysis_result['classification']
            
            # Add block separator comment
            separator = self.comment_out_text(
                f"Block {i+1}: {block_language} ({classification})",
                script_language
            )
            script_parts.append(separator)
            script_parts.append("")
            
            # Process the code block
            if classification == 'dependent' and resolved_dependencies:
                # Inject resolved dependencies
                processed_code = self.inject_dependency_values(
                    code_block, resolved_dependencies, block_language
                )
            else:
                processed_code = code_block
            
            # If the block language differs from script language, comment it out
            if block_language != script_language and block_language != 'unknown':
                # Comment out non-matching language blocks
                commented_code = self.comment_out_text(
                    f"Original {block_language} code:\n{processed_code}",
                    script_language,
                    is_multiline=True
                )
                script_parts.append(commented_code)
                
                # Add a note about language mismatch
                note = self.comment_out_text(
                    f"Note: This {block_language} code was preserved as comments "
                    f"because the target script format is {script_language}",
                    script_language
                )
                script_parts.append(note)
            else:
                # Add executable code
                script_parts.append(processed_code)
            
            script_parts.append("")
            script_parts.append("")
        
        return '\n'.join(script_parts)
    
    def save_script(self, script_content: str, output_path: str, 
                   script_format: ScriptFormat = None, make_executable: bool = True) -> str:
        """Save the generated script to a file with appropriate permissions."""
        # Determine file extension if not provided
        if script_format and '.' not in os.path.basename(output_path):
            config = self.language_config.get(script_format.value, {})
            extension = config.get('extension', '.txt')
            output_path += extension
        
        # Ensure directory exists
        output_dir = os.path.dirname(output_path)
        if output_dir:
            os.makedirs(output_dir, exist_ok=True)
        
        # Write the script
        with open(output_path, 'w', encoding='utf-8', newline='\n') as f:
            f.write(script_content)
        
        # Make executable if needed
        if make_executable and script_format:
            config = self.language_config.get(script_format.value, {})
            if config.get('executable', False):
                # Add execute permissions for owner, group, and others
                current_permissions = os.stat(output_path).st_mode
                os.chmod(output_path, current_permissions | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
        
        return output_path
    
    def generate_multiple_scripts(self, code_blocks: List[str], 
                                analysis_results: List[Dict[str, Any]],
                                resolved_dependencies: Dict[str, Any] = None,
                                output_dir: str = "generated_scripts",
                                base_name: str = "script") -> List[str]:
        """Generate separate scripts for each supported language found in the code blocks."""
        if not code_blocks or not analysis_results:
            raise ValueError("Code blocks and analysis results are required")
        
        # Group code blocks by language
        language_groups = {}
        for i, (code_block, analysis_result) in enumerate(zip(code_blocks, analysis_results)):
            language = analysis_result['analysis']['language']
            if language not in language_groups:
                language_groups[language] = {'blocks': [], 'results': [], 'indices': []}
            
            language_groups[language]['blocks'].append(code_block)
            language_groups[language]['results'].append(analysis_result)
            language_groups[language]['indices'].append(i)
        
        generated_files = []
        
        # Generate a script for each language group
        for language, group_data in language_groups.items():
            if language == 'unknown':
                continue  # Skip unknown language blocks
            
            try:
                # Determine output format
                output_format = self.detect_script_format(language, '\n'.join(group_data['blocks']))
                
                # Generate script content
                script_content = self.generate_script(
                    group_data['blocks'],
                    group_data['results'],
                    resolved_dependencies,
                    output_format,
                    title=f"{language.title()} Script Collection",
                    description=f"Generated from {len(group_data['blocks'])} {language} code block(s)"
                )
                
                # Determine output file path
                config = self.language_config.get(language, {})
                extension = config.get('extension', '.txt')
                output_file = os.path.join(output_dir, f"{base_name}_{language}{extension}")
                
                # Save the script
                saved_path = self.save_script(script_content, output_file, output_format)
                generated_files.append(saved_path)
                
            except Exception as e:
                print(f"Warning: Failed to generate script for {language}: {e}")
                continue
        
        return generated_files


class ScriptGenerationSystem:
    """High-level system for script generation with dependency management."""
    
    def __init__(self):
        self.generator = ScriptGenerator()
        self.analyzer = CodeAnalyzer()
    
    def generate_from_analysis(self, analysis_results: List[Dict[str, Any]], 
                             code_blocks: List[str],
                             resolved_dependencies: Dict[str, Any] = None,
                             output_format: ScriptFormat = None,
                             output_path: str = None) -> Dict[str, Any]:
        """Generate script from existing analysis results."""
        try:
            # Generate the script content
            script_content = self.generator.generate_script(
                code_blocks,
                analysis_results,
                resolved_dependencies,
                output_format
            )
            
            result = {
                'success': True,
                'script_content': script_content,
                'format': output_format.value if output_format else 'auto',
                'blocks_processed': len(code_blocks),
            }
            
            # Save to file if path provided
            if output_path:
                saved_path = self.generator.save_script(
                    script_content, 
                    output_path, 
                    output_format
                )
                result['output_path'] = saved_path
            
            return result
            
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'blocks_processed': 0,
            }
    
    def generate_from_raw_code(self, code_blocks: List[str],
                             resolved_dependencies: Dict[str, Any] = None,
                             output_format: ScriptFormat = None,
                             output_path: str = None) -> Dict[str, Any]:
        """Generate script from raw code blocks (will analyze first)."""
        try:
            # Analyze the code blocks first
            analysis_results = []
            for code_block in code_blocks:
                result = self.analyzer.classify_code_block(code_block)
                analysis_results.append(result)
            
            # Generate script using the analysis
            return self.generate_from_analysis(
                analysis_results,
                code_blocks,
                resolved_dependencies,
                output_format,
                output_path
            )
            
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'blocks_processed': 0,
            }
