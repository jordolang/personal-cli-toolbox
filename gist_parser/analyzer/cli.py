#!/usr/bin/env python3
"""
Command Line Interface for Code Block Analyzer
Allows users to analyze code blocks from files or stdin.
"""

import argparse
import json
import os
import sys
from datetime import datetime
from pathlib import Path
from typing import List

from code_analyzer import CodeAnalyzer, DependencyDetectionSystem
from script_generator import ScriptGenerator, ScriptGenerationSystem, ScriptFormat


class UserInputHandler:
    """Handle user inputs for dependency resolution."""

    def __init__(self):
        self.responses = {}

    def prompt_directory_path(self, prompt_message: str, default: str = None, allow_skip: bool = False) -> str:
        """Prompt user for directory path input with validation."""
        return self._prompt_user_input(prompt_message, default, validate=self._validate_directory, allow_skip=allow_skip)

    def prompt_filename(self, prompt_message: str, default: str = None, allow_skip: bool = False) -> str:
        """Prompt user for filename input with validation."""
        return self._prompt_user_input(prompt_message, default, validate=self._validate_file, allow_skip=allow_skip)

    def prompt_configuration_value(self, prompt_message: str, default: str = None, allow_skip: bool = False) -> str:
        """Prompt user for configuration value input."""
        return self._prompt_user_input(prompt_message, default, allow_skip=allow_skip)

    def _prompt_user_input(self, prompt_message: str, default: str = None, validate=None, allow_skip: bool = False) -> str:
        """Generic method to prompt user input with validation and skip option."""
        skip_text = " (press Enter to skip)" if allow_skip else ""
        default_text = f" [{default}]" if default else ""
        
        while True:
            user_input = input(f"{prompt_message}{default_text}{skip_text}: ").strip()
            
            # Handle empty input
            if not user_input:
                if default is not None:
                    return default
                elif allow_skip:
                    return ""
                else:
                    print("Input is required. Please provide a value.")
                    continue
            
            # Handle skip command
            if allow_skip and user_input.lower() in ['skip', 's']:
                return ""
            
            # Validate input if validator is provided
            if validate and not validate(user_input):
                print("Invalid input. Please try again.")
                continue
            
            return user_input

    def _validate_directory(self, path: str) -> bool:
        """Validate that the path is an existing directory."""
        if not path:  # Allow empty for skip
            return True
        return os.path.isdir(path)

    def _validate_file(self, path: str) -> bool:
        """Validate that the path is an existing file."""
        if not path:  # Allow empty for skip
            return True
        return os.path.isfile(path)

    def store_response(self, key: str, response: str):
        """Store user response for later use."""
        self.responses[key] = response

    def get_responses(self) -> dict:
        """Get all stored user responses."""
        return self.responses

    def clear_responses(self):
        """Clear all stored responses."""
        self.responses.clear()

    def prompt_for_dependencies(self, user_input_needed: dict) -> dict:
        """Prompt user to resolve all detected dependencies."""
        resolved_dependencies = {}
        
        print("\n" + "=" * 50)
        print("DEPENDENCY RESOLUTION")
        print("=" * 50)
        print("The code has dependencies that need to be resolved.")
        print("Please provide the required information or type 'skip' to ignore.\n")
        
        # Handle missing environment variables
        if 'missing_environment_variables' in user_input_needed:
            print("Missing Environment Variables:")
            resolved_dependencies['environment_variables'] = {}
            for var in user_input_needed['missing_environment_variables']:
                value = self.prompt_configuration_value(
                    f"Value for environment variable '{var}'",
                    allow_skip=True
                )
                if value:
                    resolved_dependencies['environment_variables'][var] = value
                    self.store_response(f"env_{var}", value)
        
        # Handle missing files
        if 'missing_files' in user_input_needed:
            print("\nMissing Files:")
            resolved_dependencies['file_paths'] = {}
            for file_path in user_input_needed['missing_files']:
                new_path = self.prompt_filename(
                    f"Provide alternative path for '{file_path}'",
                    default=file_path,
                    allow_skip=True
                )
                if new_path:
                    resolved_dependencies['file_paths'][file_path] = new_path
                    self.store_response(f"file_{file_path}", new_path)
        
        # Handle external commands
        if 'external_commands_to_verify' in user_input_needed:
            print("\nExternal Commands to Verify:")
            resolved_dependencies['commands'] = {}
            for command in user_input_needed['external_commands_to_verify']:
                confirmed = input(f"Confirm that command '{command}' is available [y/n/skip]: ").strip().lower()
                if confirmed in ['y', 'yes']:
                    resolved_dependencies['commands'][command] = True
                    self.store_response(f"cmd_{command}", "available")
                elif confirmed not in ['skip', 's']:
                    resolved_dependencies['commands'][command] = False
                    self.store_response(f"cmd_{command}", "unavailable")
        
        return resolved_dependencies


def read_code_from_file(file_path: str) -> str:
    """Read code from a file."""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return f.read()
    except FileNotFoundError:
        print(f"Error: File '{file_path}' not found.", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"Error reading file '{file_path}': {e}", file=sys.stderr)
        sys.exit(1)


def read_code_from_stdin() -> str:
    """Read code from stdin."""
    try:
        return sys.stdin.read()
    except KeyboardInterrupt:
        print("\nOperation cancelled.", file=sys.stderr)
        sys.exit(1)


def parse_code_blocks(text: str, delimiter: str = "---") -> List[str]:
    """Parse multiple code blocks separated by a delimiter."""
    blocks = text.split(delimiter)
    return [block.strip() for block in blocks if block.strip()]


def save_user_config(responses: dict, config_path: str):
    """Save user responses to a configuration file."""
    try:
        config_data = {
            'timestamp': datetime.now().isoformat(),
            'responses': responses
        }
        with open(config_path, 'w', encoding='utf-8') as f:
            json.dump(config_data, f, indent=2)
        print(f"\nUser configuration saved to {config_path}")
    except Exception as e:
        print(f"Warning: Could not save configuration to {config_path}: {e}", file=sys.stderr)


def load_user_config(config_path: str) -> dict:
    """Load user responses from a configuration file."""
    try:
        with open(config_path, 'r', encoding='utf-8') as f:
            config_data = json.load(f)
        return config_data.get('responses', {})
    except FileNotFoundError:
        print(f"Configuration file {config_path} not found.", file=sys.stderr)
        return {}
    except Exception as e:
        print(f"Warning: Could not load configuration from {config_path}: {e}", file=sys.stderr)
        return {}


def format_output(result: dict, format_type: str = "human") -> str:
    """Format the output based on the specified format."""
    if format_type == "json":
        return json.dumps(result, indent=2, default=str)
    elif format_type == "compact":
        return json.dumps(result, default=str)
    else:  # human-readable format
        return format_human_readable(result)


def format_human_readable(result: dict) -> str:
    """Format result in human-readable format."""
    if 'results' in result:  # Bulk analysis
        return format_bulk_analysis(result)
    else:  # Single analysis
        return format_single_analysis(result)


def format_single_analysis(result: dict) -> str:
    """Format single code block analysis result."""
    output = []
    
    output.append("=" * 50)
    output.append("CODE BLOCK ANALYSIS")
    output.append("=" * 50)
    
    output.append(f"Language: {result['analysis']['language']}")
    output.append(f"Classification: {result['classification'].upper()}")
    output.append(f"Has dependencies: {result['has_dependencies']}")
    output.append(f"Needs user input: {result['needs_user_input']}")
    
    # Show detected dependencies
    dependencies = result['analysis']['dependencies']
    dep_found = False
    for dep_type, deps in dependencies.items():
        if deps:
            if not dep_found:
                output.append("\nDetected Dependencies:")
                dep_found = True
            output.append(f"  {dep_type.replace('_', ' ').title()}: {', '.join(sorted(deps))}")
    
    # Show user input needed
    if result['user_input_needed']:
        output.append("\nUser Input Needed:")
        for category, items in result['user_input_needed'].items():
            output.append(f"  {category.replace('_', ' ').title()}: {', '.join(items)}")
    
    return "\n".join(output)


def format_bulk_analysis(result: dict) -> str:
    """Format bulk analysis results."""
    output = []
    
    output.append("=" * 60)
    output.append("BULK CODE BLOCK ANALYSIS")
    output.append("=" * 60)
    
    # Summary
    summary = result['summary']
    output.append(f"Total blocks analyzed: {summary['total_blocks']}")
    output.append(f"Independent blocks: {summary['independent_blocks']}")
    output.append(f"Dependent blocks: {summary['dependent_blocks']}")
    output.append(f"Dependency ratio: {summary['dependency_ratio']:.2%}")
    
    # Aggregated user input needed
    if summary['aggregated_user_input_needed']:
        output.append("\nAggregated User Input Needed:")
        for category, items in summary['aggregated_user_input_needed'].items():
            if items:
                output.append(f"  {category.replace('_', ' ').title()}: {', '.join(items)}")
    
    # Individual results
    output.append("\n" + "=" * 60)
    output.append("INDIVIDUAL BLOCK RESULTS")
    output.append("=" * 60)
    
    for i, block_result in enumerate(result['results'], 1):
        output.append(f"\n--- Block {i} ---")
        output.append(f"Language: {block_result['analysis']['language']}")
        output.append(f"Classification: {block_result['classification'].upper()}")
        
        dependencies = block_result['analysis']['dependencies']
        for dep_type, deps in dependencies.items():
            if deps:
                output.append(f"  {dep_type.replace('_', ' ').title()}: {', '.join(sorted(deps))}")
        
        if block_result['user_input_needed']:
            output.append("  User input needed:")
            for category, items in block_result['user_input_needed'].items():
                output.append(f"    {category.replace('_', ' ').title()}: {', '.join(items)}")
    
    return "\n".join(output)


def main():
    """Main CLI function."""
    parser = argparse.ArgumentParser(
        description="Analyze code blocks for dependencies and classify them as independent or dependent",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  %(prog)s -f script.py
  %(prog)s -f script.py --format json
  %(prog)s --multiple -f blocks.txt --delimiter "---"
  cat script.py | %(prog)s
  echo "import os; print('hello')" | %(prog)s
        """
    )
    
    # Input options
    input_group = parser.add_mutually_exclusive_group()
    input_group.add_argument(
        "-f", "--file",
        help="Input file containing code to analyze"
    )
    input_group.add_argument(
        "--stdin",
        action="store_true",
        help="Read from stdin (default if no file specified)"
    )
    
    # Analysis options
    parser.add_argument(
        "--multiple",
        action="store_true",
        help="Analyze multiple code blocks separated by delimiter"
    )
    parser.add_argument(
        "--delimiter",
        default="---",
        help="Delimiter to separate multiple code blocks (default: ---)"
    )
    
    # Output options
    parser.add_argument(
        "--format",
        choices=["human", "json", "compact"],
        default="human",
        help="Output format (default: human)"
    )
    parser.add_argument(
        "-o", "--output",
        help="Output file (default: stdout)"
    )
    parser.add_argument(
        "--verbose",
        action="store_true",
        help="Verbose output with detailed analysis"
    )
    
    # Interactive options
    parser.add_argument(
        "--interactive",
        action="store_true",
        help="Prompt for dependency resolution interactively"
    )
    parser.add_argument(
        "--save-config",
        help="Save user responses to a configuration file for reuse"
    )
    
    # Script generation options
    parser.add_argument(
        "--generate-script",
        action="store_true",
        help="Generate executable script from analyzed code blocks"
    )
    parser.add_argument(
        "--script-format",
        choices=["python", "javascript", "bash", "batch", "powershell"],
        help="Target script format (auto-detected if not specified)"
    )
    parser.add_argument(
        "--script-output",
        help="Output file for generated script"
    )
    parser.add_argument(
        "--script-title",
        help="Title for the generated script"
    )
    parser.add_argument(
        "--script-description",
        help="Description for the generated script"
    )
    parser.add_argument(
        "--multiple-scripts",
        action="store_true",
        help="Generate separate scripts for each language detected"
    )
    parser.add_argument(
        "--script-dir",
        default="generated_scripts",
        help="Directory for multiple generated scripts (default: generated_scripts)"
    )
    
    args = parser.parse_args()
    
    # Read input
    if args.file:
        code_text = read_code_from_file(args.file)
    else:
        code_text = read_code_from_stdin()
    
    if not code_text.strip():
        print("Error: No code provided for analysis.", file=sys.stderr)
        sys.exit(1)
    
    # Initialize user input handler for interactive mode
    input_handler = UserInputHandler()
    
    # Analyze code
    if args.multiple:
        code_blocks = parse_code_blocks(code_text, args.delimiter)
        if not code_blocks:
            print("Error: No code blocks found after parsing.", file=sys.stderr)
            sys.exit(1)
        
        detection_system = DependencyDetectionSystem()
        results = detection_system.analyze_code_blocks(code_blocks)
        summary = detection_system.get_dependency_summary(results)
        
        # Interactive dependency resolution for bulk analysis
        if args.interactive and summary.get('aggregated_user_input_needed'):
            resolved_deps = input_handler.prompt_for_dependencies(summary['aggregated_user_input_needed'])
            summary['resolved_dependencies'] = resolved_deps
        
        result = {
            'results': results,
            'summary': summary
        }
    else:
        analyzer = CodeAnalyzer()
        result = analyzer.classify_code_block(code_text)
        
        # Interactive dependency resolution for single analysis
        if args.interactive and result.get('user_input_needed'):
            resolved_deps = input_handler.prompt_for_dependencies(result['user_input_needed'])
            result['resolved_dependencies'] = resolved_deps
    
    # Save configuration if requested
    if args.save_config and input_handler.get_responses():
        save_user_config(input_handler.get_responses(), args.save_config)
    
    # Generate script if requested
    if args.generate_script:
        try:
            script_generator = ScriptGenerator()
            
            # Get resolved dependencies from interactive mode or empty dict
            resolved_deps = None
            if args.multiple:
                resolved_deps = result['summary'].get('resolved_dependencies', {})
                analysis_results = result['results']
            else:
                resolved_deps = result.get('resolved_dependencies', {})
                analysis_results = [result]
                code_blocks = [code_text] if not args.multiple else code_blocks
            
            # Determine script format
            script_format = None
            if args.script_format:
                script_format = ScriptFormat(args.script_format)
            
            if args.multiple_scripts:
                # Generate multiple scripts, one per language
                generated_files = script_generator.generate_multiple_scripts(
                    code_blocks,
                    analysis_results,
                    resolved_deps,
                    args.script_dir,
                    "generated_script"
                )
                
                print(f"\nGenerated {len(generated_files)} script(s):")
                for file_path in generated_files:
                    print(f"  - {file_path}")
            else:
                # Generate single script
                script_content = script_generator.generate_script(
                    code_blocks,
                    analysis_results,
                    resolved_deps,
                    script_format,
                    args.script_title,
                    args.script_description
                )
                
                if args.script_output:
                    # Save script to file
                    saved_path = script_generator.save_script(
                        script_content,
                        args.script_output,
                        script_format
                    )
                    print(f"\nGenerated script saved to: {saved_path}")
                else:
                    # Output script to stdout
                    print("\n" + "=" * 60)
                    print("GENERATED SCRIPT")
                    print("=" * 60)
                    print(script_content)
                    
        except Exception as e:
            print(f"Error generating script: {e}", file=sys.stderr)
            sys.exit(1)
    
    # Format and output analysis result (unless script generation was primary focus)
    if not args.generate_script or args.verbose:
        formatted_output = format_output(result, args.format)
        
        if args.output:
            try:
                with open(args.output, 'w', encoding='utf-8') as f:
                    f.write(formatted_output)
                print(f"Analysis saved to {args.output}")
            except Exception as e:
                print(f"Error writing to file '{args.output}': {e}", file=sys.stderr)
                sys.exit(1)
        elif not args.generate_script:  # Don't show analysis if script was generated
            print(formatted_output)


if __name__ == "__main__":
    main()
