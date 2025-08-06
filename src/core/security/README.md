# Security Validation Module

This module provides comprehensive input validation and sanitization for the CLI Music Downloader project, implementing robust security measures to prevent various types of attacks.

## Overview

The security validation system consists of several components:

- **SecurityValidator**: Core validation class with comprehensive security patterns
- **MusicDownloaderValidator**: Specialized validator for music downloader inputs
- **ValidationUtils**: Utility functions for common validation tasks
- **InputValidator** (enhanced): Music-specific validation with security integration

## Features

### 🛡️ Security Protections

1. **Command Injection Prevention**
   - Detects and blocks shell metacharacters
   - Sanitizes command arguments
   - Prevents execution of malicious commands

2. **Path Traversal Prevention**
   - Normalizes file paths
   - Blocks `../` and `..\\` sequences
   - Validates paths against base directories
   - Handles URL-encoded traversal attempts

3. **Script Injection Prevention**
   - Blocks HTML script tags
   - Prevents JavaScript and VBScript protocols
   - Removes dangerous HTML elements

4. **SQL Injection Prevention**
   - Detects SQL command patterns
   - Blocks SQL keywords and operators
   - Prevents comment-based injections

5. **File System Security**
   - Validates filenames against OS restrictions
   - Blocks reserved system names
   - Enforces character and length limits
   - Ensures safe file extensions

### 📝 Input Validation

1. **Length Validation**
   - Configurable minimum/maximum lengths
   - Prevents buffer overflow attacks
   - Handles empty input validation

2. **Character Restrictions**
   - Whitelist-based character validation
   - Removes control characters
   - Enforces allowed character patterns

3. **Format Validation**
   - Audio format whitelist checking
   - File extension validation
   - Network input validation (URLs, IPs, ports)

4. **Metadata Sanitization**
   - Key-value pair validation
   - Content sanitization
   - Threat detection in metadata

## Usage Examples

### Basic Text Validation

```typescript
import { SecurityValidator } from './validator';

const result = SecurityValidator.validateTextInput(userInput, {
  maxLength: 100,
  minLength: 1,
  forbiddenPatterns: [/script/gi, /onclick/gi]
});

if (!result.isValid) {
  console.error('Validation failed:', result.errors);
}
```

### File Path Validation

```typescript
const pathResult = SecurityValidator.validateFilePath(userPath, {
  allowAbsolute: true,
  allowRelative: true,
  maxLength: 260,
  allowedExtensions: ['.mp3', '.wav', '.flac'],
  baseDirectory: '/safe/directory'
});

if (pathResult.isValid) {
  const safePath = pathResult.sanitizedValue;
  // Use safePath for file operations
}
```

### Audio Query Validation

```typescript
import { InputValidator } from '../../music/downloader';

try {
  InputValidator.validateSongQuery('The Beatles Hey Jude');
  // Query is safe to use
} catch (error) {
  console.error('Invalid query:', error.message);
}
```

### Command Argument Sanitization

```typescript
import { ValidationUtils } from './validator';

const safeArg = ValidationUtils.sanitizeCommandArg(userInput);
// safeArg is now safe to use in shell commands
```

## Security Patterns

### Command Injection Patterns

- Command substitution: `$(command)`, `` `command` ``
- Command chaining: `;`, `&&`, `||`, `|`, `&`
- Redirection: `>`, `>>`, `<`, `<<`
- Variable expansion: `${var}`, `$var`

### Path Traversal Patterns

- Directory traversal: `../`, `..\\`, `..%2f`
- URL encoding: `%2e%2e%2f`, `%252e%252e%252f`
- Mixed separators: `..\/`, `..\\`

### Script Injection Patterns

- HTML tags: `<script>`, `<iframe>`, `<object>`
- Event handlers: `onclick=`, `onload=`, `onerror=`
- Protocol handlers: `javascript:`, `vbscript:`

## File Extension Whitelists

### Audio Files
- `.mp3`, `.wav`, `.flac`, `.m4a`, `.aac`, `.ogg`, `.wma`, `.mp4`

### Image Files
- `.jpg`, `.jpeg`, `.png`, `.gif`, `.bmp`, `.webp`, `.svg`

### Text Files
- `.txt`, `.md`, `.json`, `.yaml`, `.yml`, `.xml`, `.csv`

## Configuration

### Validation Options

```typescript
interface ValidationOptions {
  maxLength?: number;          // Maximum input length
  minLength?: number;          // Minimum input length
  allowedChars?: RegExp;       // Allowed character pattern
  forbiddenPatterns?: RegExp[]; // Forbidden patterns
  caseSensitive?: boolean;     // Case-sensitive validation
  trimWhitespace?: boolean;    // Trim whitespace
  allowEmpty?: boolean;        // Allow empty input
}
```

### File Path Options

```typescript
interface FilePathOptions {
  allowAbsolute?: boolean;     // Allow absolute paths
  allowRelative?: boolean;     // Allow relative paths
  maxLength?: number;          // Maximum path length
  allowedExtensions?: string[]; // Allowed file extensions
  baseDirectory?: string;      // Base directory constraint
}
```

## Error Handling

The validation system provides detailed error reporting:

```typescript
interface ValidationResult {
  isValid: boolean;           // Overall validation status
  sanitizedValue?: string;    // Sanitized/safe value
  errors: string[];          // Validation errors
  warnings: string[];        // Validation warnings
}
```

### Common Error Types

1. **Input Length Errors**
   - "Input too short (minimum X characters)"
   - "Input too long (maximum X characters)"

2. **Security Errors**
   - "Potential command injection detected"
   - "Path contains directory traversal patterns"
   - "Script injection patterns found"

3. **Format Errors**
   - "Unsupported audio format"
   - "Invalid file extension"
   - "Reserved system name"

## Best Practices

### 1. Always Validate User Input
```typescript
// ❌ Don't use raw user input
const command = `yt-dlp "${userQuery}"`;

// ✅ Validate and sanitize first
const safeQuery = InputValidator.preventCommandInjection(userQuery);
const command = `yt-dlp "${safeQuery}"`;
```

### 2. Use Path Traversal Prevention
```typescript
// ❌ Don't trust user paths
const filePath = path.join(baseDir, userPath);

// ✅ Validate paths first
const safePath = InputValidator.preventPathTraversal(userPath, baseDir);
const filePath = path.join(baseDir, safePath);
```

### 3. Sanitize Filenames
```typescript
// ❌ Don't use raw filenames
const filename = userInput + '.mp3';

// ✅ Sanitize for file operations
const safeFilename = ValidationUtils.sanitizeFilename(userInput) + '.mp3';
```

### 4. Log Security Events
```typescript
const result = SecurityValidator.validateTextInput(input);
if (result.warnings.length > 0) {
  logger.warn(`Security warnings: ${result.warnings.join('; ')}`);
}
```

## Integration with Music Downloader

The security validation is fully integrated with the music downloader:

1. **Input Validation**: All user inputs are validated before processing
2. **Path Safety**: Output paths are validated and normalized
3. **Command Safety**: All command arguments are sanitized
4. **Metadata Safety**: Downloaded metadata is validated and sanitized
5. **Logging**: Security events are logged for monitoring

## Testing

To test the validation system:

```typescript
// Test command injection detection
const result = SecurityValidator.validateTextInput('test; rm -rf /');
console.assert(!result.isValid, 'Should detect command injection');

// Test path traversal detection
const pathResult = SecurityValidator.validateFilePath('../../../etc/passwd');
console.assert(!pathResult.isValid, 'Should detect path traversal');

// Test filename sanitization
const safeName = ValidationUtils.sanitizeFilename('song<>name|test');
console.assert(!safeName.includes('<'), 'Should remove forbidden characters');
```

## Future Enhancements

- Rate limiting for repeated validation failures
- Integration with external threat intelligence
- Advanced pattern learning from security events
- Custom validation rules per deployment environment
- Integration with security monitoring systems

## Contributing

When adding new validation rules:

1. Add patterns to the appropriate category in `SecurityValidator`
2. Write comprehensive tests for new patterns
3. Update documentation with examples
4. Consider performance impact of complex patterns
5. Validate against false positives with legitimate content
