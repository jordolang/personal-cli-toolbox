#!/usr/bin/env python3
"""
Example demonstrating how to use the UserInputHandler class
for dependency resolution in various scenarios.
"""

import os
import sys
from pathlib import Path

# Add the current directory to sys.path to import our modules
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from cli import UserInputHandler
from code_analyzer import CodeAnalyzer

def demo_basic_user_input():
    """Demonstrate basic user input functionality."""
    print("=== Basic User Input Demo ===")
    
    handler = UserInputHandler()
    
    # Prompt for a directory path
    directory = handler.prompt_directory_path(
        "Enter a directory path", 
        default=".", 
        allow_skip=True
    )
    print(f"Selected directory: {directory}")
    
    # Prompt for a filename
    filename = handler.prompt_filename(
        "Enter a filename",
        default="example.txt",
        allow_skip=True
    )
    print(f"Selected filename: {filename}")
    
    # Prompt for configuration value
    config_value = handler.prompt_configuration_value(
        "Enter a configuration value",
        default="default_value",
        allow_skip=True
    )
    print(f"Configuration value: {config_value}")
    
    # Show stored responses
    print(f"Stored responses: {handler.get_responses()}")

def demo_dependency_resolution():
    """Demonstrate dependency resolution with real analysis."""
    print("\n=== Dependency Resolution Demo ===")
    
    # Sample code with dependencies
    sample_code = '''
import os
import json
import subprocess

# Missing environment variables
api_key = os.getenv("MISSING_API_KEY")
db_url = os.environ["MISSING_DB_URL"]

# Missing files
with open("missing_config.json") as f:
    config = json.load(f)

with open("/path/to/missing/data.csv") as f:
    data = f.read()

# External commands
result = subprocess.run("git status", shell=True)
output = subprocess.run("docker ps", shell=True)
'''
    
    # Analyze the code
    analyzer = CodeAnalyzer()
    result = analyzer.classify_code_block(sample_code)
    
    print("Analysis results:")
    print(f"Classification: {result['classification']}")
    print(f"Has dependencies: {result['has_dependencies']}")
    print(f"Needs user input: {result['needs_user_input']}")
    
    if result['user_input_needed']:
        print("\nUser input needed:")
        for category, items in result['user_input_needed'].items():
            print(f"  {category}: {items}")
        
        # Use interactive resolution
        handler = UserInputHandler()
        resolved_deps = handler.prompt_for_dependencies(result['user_input_needed'])
        
        print("\nResolved dependencies:")
        for category, resolutions in resolved_deps.items():
            print(f"  {category}: {resolutions}")
        
        print(f"\nAll stored responses: {handler.get_responses()}")

def demo_configuration_saving():
    """Demonstrate saving and loading user configuration."""
    print("\n=== Configuration Saving Demo ===")
    
    handler = UserInputHandler()
    
    # Simulate collecting some responses
    handler.store_response("env_API_KEY", "test_api_key_123")
    handler.store_response("file_config.json", "./config/config.json")
    handler.store_response("cmd_git", "available")
    
    # Save configuration
    config_file = "user_responses.json"
    from cli import save_user_config, load_user_config
    
    save_user_config(handler.get_responses(), config_file)
    
    # Load configuration
    loaded_responses = load_user_config(config_file)
    print(f"Loaded responses: {loaded_responses}")
    
    # Clean up
    if os.path.exists(config_file):
        os.remove(config_file)
        print(f"Cleaned up {config_file}")

def main():
    """Run all demonstrations."""
    print("User Interaction System Demonstration")
    print("=" * 50)
    
    try:
        demo_basic_user_input()
        demo_dependency_resolution()
        demo_configuration_saving()
        
        print("\n=== Demo Complete ===")
        print("The user interaction system provides:")
        print("1. Prompting for directory paths, filenames, and configuration values")
        print("2. Input validation with file/directory existence checks")
        print("3. Skip/default value handling")
        print("4. Response storage for script generation")
        print("5. Configuration saving/loading for reuse")
        
    except KeyboardInterrupt:
        print("\nDemo interrupted by user.")
    except Exception as e:
        print(f"Demo error: {e}")

if __name__ == "__main__":
    main()
