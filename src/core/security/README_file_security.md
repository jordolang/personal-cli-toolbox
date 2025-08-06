# File Security Utilities Documentation

## Overview

The File Security Utilities provide comprehensive security measures for safe file operations, protecting against various attack vectors including directory traversal, malicious file uploads, and unauthorized access.

## Features

### 🔒 Path Canonicalization
- Prevents directory traversal attacks (`../../../etc/passwd`)
- Resolves symbolic links to actual paths
- Validates paths against base directory restrictions
- Removes control characters and null bytes

### 🛡️ Permission Checking
- Verifies read/write/execute permissions before operations
- Cross-platform permission validation
- Secure access control enforcement

### 📁 Secure Temporary Files
- Cryptographically secure random filenames
- Automatic cleanup with configurable timeouts
- Process-isolated temporary directories
- Proper file descriptor management

### 📏 File Size Limits
- Configurable upload/download size restrictions
- Prevents resource exhaustion attacks
- Memory-efficient large file handling

### 🎯 MIME Type Validation
- Magic number-based file type detection
- Content-based MIME type verification
- Protection against file extension spoofing

### 🚫 Dangerous File Detection
- Blacklist of executable file extensions
- Content scanning for suspicious patterns
- Malicious script detection

## Usage Examples

### Basic File Operations

```typescript
import { FileSecurityManager, FileSecurityUtils } from '../core/security';

// Secure file reading
try {
  const fileData = await FileSecurityManager.secureReadFile('user-upload.txt', {
    maxFileSize: 1024 * 1024, // 1MB limit
    allowedExtensions: ['.txt', '.md'],
    baseDirectory: '/safe/uploads'
  });
  console.log('File content:', fileData.toString());
} catch (error) {
  console.error('Secure read failed:', FileSecurityUtils.getSafeErrorMessage(error));
}

// Secure file writing
await FileSecurityManager.secureWriteFile(
  'output.json', 
  JSON.stringify(data),
  {
    maxFileSize: 5 * 1024 * 1024, // 5MB limit
    allowedExtensions: ['.json'],
    createDirectories: true,
    baseDirectory: '/safe/outputs'
  }
);
```

### Path Validation

```typescript
// Validate and canonicalize paths
const safePath = await FileSecurityManager.canonicalizePath(
  userInput, 
  '/allowed/directory'
);

// Quick validation check
const isSafe = await FileSecurityUtils.isPathSafe(
  userInput, 
  '/allowed/directory'
);
```

### File Upload Validation

```typescript
// Comprehensive upload validation
try {
  const fileInfo = await FileSecurityManager.validateFileUpload(uploadPath, {
    maxFileSize: 10 * 1024 * 1024, // 10MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.pdf'],
    baseDirectory: '/uploads'
  });
  
  console.log('Upload valid:', fileInfo);
} catch (error) {
  console.error('Upload rejected:', error.safeMessage);
}
```

### Temporary File Management

```typescript
// Create secure temporary file
const tempFile = await FileSecurityManager.createSecureTempFile({
  prefix: 'processing-',
  suffix: '.tmp',
  maxAge: 30 * 60 * 1000, // 30 minutes
  mode: 0o600 // Owner read/write only
});

try {
  // Use temporary file
  fs.writeSync(tempFile.fd, 'temporary data');
  
  // Process file...
  
} finally {
  // Clean up
  await tempFile.cleanup();
}
```

### Permission Checking

```typescript
// Check file permissions
const permissions = await FileSecurityManager.checkFilePermissions('/path/to/file');

if (permissions.exists && permissions.readable) {
  // Safe to read
}

if (permissions.writable) {
  // Safe to write
}

// Convenience methods
const canRead = await FileSecurityUtils.canReadFile('/path/to/file');
const canWrite = await FileSecurityUtils.canWriteFile('/path/to/file');
```

### Comprehensive File Information

```typescript
// Get detailed file information with security checks
const fileInfo = await FileSecurityManager.getSecureFileInfo('/path/to/file', {
  maxFileSize: 100 * 1024 * 1024, // 100MB
  allowedExtensions: ['.txt', '.json', '.csv'],
  baseDirectory: '/safe/area'
});

console.log({
  path: fileInfo.path,
  canonicalPath: fileInfo.canonicalPath,
  size: fileInfo.size,
  mimeType: fileInfo.mimeType,
  extension: fileInfo.extension,
  permissions: fileInfo.permissions,
  lastModified: fileInfo.lastModified
});
```

## Security Features

### Directory Traversal Protection
```typescript
// These would throw FileSecurityError
await FileSecurityManager.canonicalizePath('../../../etc/passwd');
await FileSecurityManager.canonicalizePath('..\\..\\windows\\system32');
await FileSecurityManager.canonicalizePath('/safe/dir/../../../etc/shadow');
```

### File Type Validation
```typescript
// Dangerous extensions are automatically blocked
const dangerousExtensions = [
  '.exe', '.bat', '.cmd', '.sh', '.ps1',
  '.php', '.jsp', '.asp', '.js', '.vbs'
];

// MIME type validation prevents spoofing
await FileSecurityManager.getSecureFileInfo('evil.txt', {
  allowedMimeTypes: ['text/plain'] // Will fail if file is actually executable
});
```

### Malicious Content Detection
```typescript
// Scans for suspicious patterns
const suspiciousPatterns = [
  'eval(', 'exec(', 'system(',
  '<?php', '<script>', 'javascript:',
  '$_GET[', '$_POST['
];
```

### Secure Filename Generation
```typescript
// Generate safe filenames from user input
const safeFilename = FileSecurityUtils.createSecureFilename(
  'User Input with Dangerous <chars>',
  '.txt'
);
// Output: "User_Input_with_Dangerous_chars_1a2b3c4d_ef567890.txt"
```

## Error Handling

The file security utilities use structured error handling with safe error messages:

```typescript
try {
  await FileSecurityManager.secureReadFile(dangerousPath);
} catch (error) {
  if (error instanceof FileSecurityError) {
    console.log('Error code:', error.code);
    console.log('Safe message:', error.safeMessage); // Safe for user display
    console.log('Technical details:', error.message); // For logging
  }
}
```

### Common Error Codes
- `INVALID_PATH` - Path validation failed
- `PATH_TRAVERSAL` - Directory traversal attempt detected
- `FILE_NOT_FOUND` - Requested file doesn't exist
- `NO_READ_PERMISSION` - Insufficient read permissions
- `NO_WRITE_PERMISSION` - Insufficient write permissions
- `FILE_TOO_LARGE` - File exceeds size limits
- `DANGEROUS_FILE_TYPE` - Blocked file extension
- `EXTENSION_NOT_ALLOWED` - File extension not in whitelist
- `MIME_TYPE_NOT_ALLOWED` - MIME type not in whitelist
- `SUSPICIOUS_CONTENT` - Malicious content patterns detected

## Configuration Options

### FileSecurityOptions Interface
```typescript
interface FileSecurityOptions {
  maxFileSize?: number;        // Maximum file size in bytes
  allowedMimeTypes?: string[]; // Whitelist of MIME types
  allowedExtensions?: string[]; // Whitelist of file extensions
  baseDirectory?: string;       // Base directory for path validation
  allowAbsolutePaths?: boolean; // Allow absolute paths
  createDirectories?: boolean;  // Create parent directories if missing
}
```

### TempFileOptions Interface
```typescript
interface TempFileOptions {
  prefix?: string;    // Filename prefix
  suffix?: string;    // Filename suffix
  directory?: string; // Custom temp directory
  mode?: number;      // File permissions (octal)
  maxAge?: number;    // Auto-cleanup timeout (ms)
}
```

## Best Practices

1. **Always use base directory restrictions** for user-provided paths
2. **Set appropriate file size limits** to prevent resource exhaustion
3. **Use whitelist-based validation** for file types and extensions
4. **Clean up temporary files** explicitly or rely on auto-cleanup
5. **Log security violations** with full details for monitoring
6. **Display safe error messages** to users to avoid information leakage
7. **Validate both extension and MIME type** to prevent spoofing
8. **Use secure random names** for temporary files
9. **Set restrictive permissions** on created files and directories
10. **Regularly clean up** temporary directories

## Integration with Existing Security

The file security utilities integrate seamlessly with the existing security validation framework:

```typescript
import { 
  SecurityValidator, 
  FileSecurityManager,
  ValidationResult 
} from '../core/security';

// Validate user input before file operations
const pathValidation = SecurityValidator.validateFilePath(userPath);
if (pathValidation.isValid) {
  // Use validated path with file security
  const fileInfo = await FileSecurityManager.getSecureFileInfo(
    pathValidation.sanitizedValue!
  );
}
```

## Performance Considerations

- **MIME type detection** reads only the first 512 bytes
- **Content scanning** analyzes only the first 8KB
- **Path canonicalization** uses filesystem calls - cache results when possible
- **Temporary file cleanup** is asynchronous and non-blocking
- **Large file operations** are memory-efficient using streams where possible

## Platform Compatibility

The file security utilities are designed to work across platforms:
- **Windows**: Handles drive letters, UNC paths, and NTFS permissions
- **Unix/Linux**: Supports POSIX permissions and symbolic links
- **macOS**: Compatible with HFS+ and APFS filesystems

## Testing

The implementation includes comprehensive security testing:
- Directory traversal attack vectors
- Malicious file upload scenarios
- Permission boundary testing
- MIME type spoofing attempts
- Large file handling
- Temporary file cleanup verification

## Monitoring and Logging

For production deployments, consider:
- Monitoring failed security validations
- Logging suspicious file access patterns
- Alerting on repeated security violations
- Tracking temporary file usage and cleanup
- Auditing file permission changes
