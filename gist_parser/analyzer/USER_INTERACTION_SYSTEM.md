# User Interaction System for Dependency Resolution

This document describes the user interaction system implemented for dependency resolution in the code block analyzer.

## Overview

The user interaction system provides a comprehensive mechanism for prompting users to resolve code dependencies interactively. It handles directory paths, filenames, configuration values, and provides validation, storage, and skip/default functionality.

## Components

### 1. UserInputHandler Class

The `UserInputHandler` class is the core component that manages all user interactions.

#### Key Methods:

- `prompt_directory_path(prompt_message, default=None, allow_skip=False)`: Prompts for directory paths with validation
- `prompt_filename(prompt_message, default=None, allow_skip=False)`: Prompts for filenames with validation
- `prompt_configuration_value(prompt_message, default=None, allow_skip=False)`: Prompts for configuration values
- `prompt_for_dependencies(user_input_needed)`: Comprehensive dependency resolution interface
- `store_response(key, response)`: Stores user responses for later use
- `get_responses()`: Returns all stored responses
- `clear_responses()`: Clears all stored responses

#### Features:

- **Input Validation**: Automatically validates directory and file paths
- **Skip Functionality**: Users can skip inputs by pressing Enter or typing 'skip'
- **Default Values**: Supports default values for all input types
- **Response Storage**: Stores all user responses with meaningful keys
- **Error Handling**: Provides clear error messages for invalid inputs

### 2. Dependency Resolution

The system handles three main types of dependencies:

#### Environment Variables
- Detects missing environment variables
- Prompts user to provide values
- Stores responses with `env_` prefix

#### File Paths
- Detects missing files
- Prompts for alternative paths
- Validates file existence
- Stores responses with `file_` prefix

#### External Commands
- Identifies external command dependencies
- Asks user to confirm command availability
- Stores confirmation status with `cmd_` prefix

### 3. Configuration Management

#### Saving Configuration
```python
save_user_config(responses, config_path)
```
- Saves user responses to JSON file
- Includes timestamp for tracking
- Handles errors gracefully

#### Loading Configuration
```python
load_user_config(config_path)
```
- Loads previously saved responses
- Returns empty dict if file not found
- Provides error handling

## Usage Examples

### Basic Usage

```python
from cli import UserInputHandler

handler = UserInputHandler()

# Prompt for directory
directory = handler.prompt_directory_path(
    "Enter project directory", 
    default="./project",
    allow_skip=True
)

# Prompt for filename
filename = handler.prompt_filename(
    "Enter config file",
    default="config.json"
)

# Store custom response
handler.store_response("custom_key", "custom_value")

# Get all responses
responses = handler.get_responses()
```

### Interactive Dependency Resolution

```python
# After code analysis
if result.get('user_input_needed'):
    handler = UserInputHandler()
    resolved_deps = handler.prompt_for_dependencies(result['user_input_needed'])
    
    # Save configuration for reuse
    save_user_config(handler.get_responses(), "user_config.json")
```

### CLI Integration

The system is integrated into the main CLI with the `--interactive` flag:

```bash
# Basic analysis with interactive dependency resolution
python cli.py -f script.py --interactive

# Save user responses for reuse
python cli.py -f script.py --interactive --save-config user_config_2024.json
```

## Input Validation

### Directory Validation
- Checks if path exists and is a directory
- Allows empty input when `allow_skip=True`
- Provides clear error messages

### File Validation
- Checks if path exists and is a file
- Allows empty input when `allow_skip=True`
- Provides clear error messages

### Configuration Values
- No specific validation (accepts any string)
- Supports defaults and skipping

## Error Handling

The system provides robust error handling:

- **Invalid Paths**: Clear messages when files/directories don't exist
- **Required Input**: Prompts until valid input provided (when skip not allowed)
- **Configuration Errors**: Graceful handling of save/load failures
- **User Interruption**: Handles Ctrl+C gracefully

## Skip and Default Behavior

### Skip Options
- Press Enter to use default value (if provided)
- Type 'skip' or 's' to skip input (if `allow_skip=True`)
- Empty input returns empty string when skipping allowed

### Default Values
- Displayed in brackets: `[default_value]`
- Used when user presses Enter without input
- Can be any string value

## Response Storage Format

User responses are stored with descriptive keys:

```json
{
  "env_API_KEY": "user_provided_api_key",
  "file_config.json": "/path/to/actual/config.json",
  "cmd_git": "available"
}
```

## Configuration File Format

Saved configurations include timestamp and responses:

```json
{
  "timestamp": "2024-01-15T10:30:00.123456",
  "responses": {
    "env_API_KEY": "user_provided_api_key",
    "file_config.json": "/path/to/actual/config.json",
    "cmd_git": "available"
  }
}
```

## Integration Points

The user interaction system integrates with:

1. **Code Analysis**: Uses analysis results to determine needed inputs
2. **CLI Interface**: Provides `--interactive` and `--save-config` options
3. **Output Formatting**: Includes resolved dependencies in output
4. **Script Generation**: Stored responses available for script generation

## Testing

Use the provided test files to verify functionality:

- `test_interactive.py`: Code with various dependency types
- `example_interactive_usage.py`: Comprehensive demonstration script

## Best Practices

1. **Always provide meaningful prompts**: Clear descriptions help users understand what's needed
2. **Use appropriate defaults**: Provide sensible defaults when possible
3. **Enable skipping for optional inputs**: Allow users to skip non-critical dependencies
4. **Store responses with descriptive keys**: Makes it easier to use responses later
5. **Handle errors gracefully**: Provide clear error messages and recovery options

## Future Enhancements

Potential improvements to consider:

1. **Configuration Templates**: Pre-defined configuration templates for common scenarios
2. **Dependency Auto-Resolution**: Automatic detection and resolution of some dependencies
3. **Batch Processing**: Handle multiple files with shared dependency resolution
4. **GUI Interface**: Optional graphical interface for dependency resolution
5. **Integration with Package Managers**: Automatic dependency installation suggestions
