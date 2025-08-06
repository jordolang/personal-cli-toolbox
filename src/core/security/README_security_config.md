# Security Configuration Management

This document describes the comprehensive security configuration management system implemented for the CLI toolbox project.

## Overview

The security configuration system provides:

- **Environment variable validation and sanitization**
- **Secrets management for sensitive data** (API keys, tokens)
- **Security headers for HTTP operations**
- **Rate limiting for command execution**
- **Audit logging for security-relevant operations**
- **Process and file permissions management** (principle of least privilege)

## Components

### 1. SecurityConfigManager (`config.ts`)

The main security configuration manager that handles all security settings and operations.

#### Key Features:

- **Encryption**: AES-256-GCM encryption for sensitive data
- **Rate Limiting**: Configurable rate limits for different operations
- **Audit Logging**: Comprehensive security event logging
- **Environment Validation**: Validates and sanitizes environment variables
- **Secrets Management**: Encrypted storage and retrieval of sensitive data

#### Usage:

```typescript
import { securityConfig } from './core/security';

// Validate environment variables
const validation = securityConfig.validateEnvironment();
if (!validation.valid) {
  console.error('Environment validation failed:', validation.errors);
}

// Store a secret
await securityConfig.setSecret('api_key', 'your-secret-key');

// Retrieve a secret
const apiKey = await securityConfig.getSecret('api_key');

// Check rate limit
if (securityConfig.checkRateLimit('commandExecution', 'git')) {
  // Execute command
}
```

### 2. ProcessPermissionsManager (`process-permissions.ts`)

Manages process execution with security constraints and implements the principle of least privilege.

#### Key Features:

- **Command Validation**: Whitelist/blacklist of allowed/blocked commands
- **Resource Limits**: Memory and execution time limits
- **Path Restrictions**: Allowed and restricted file system paths
- **Process Monitoring**: Real-time monitoring of spawned processes
- **Secure File Operations**: Temporary file creation with proper permissions

#### Usage:

```typescript
import { processPermissions } from './core/security';

// Execute a command with security constraints
const result = await processPermissions.executeProcess({
  command: 'git',
  args: ['status'],
  timeout: 10000
});

if (result.success) {
  console.log(result.stdout);
} else {
  console.error(result.stderr);
}

// Check file permissions
const fileCheck = processPermissions.checkFilePermissions('/path/to/file', 'read');
if (!fileCheck.allowed) {
  console.error('File access denied:', fileCheck.reason);
}
```

### 3. SecureHttpClient (`http-security.ts`)

Provides secure HTTP operations with built-in security headers and validation.

#### Key Features:

- **Security Headers**: Automatically applies security headers
- **Request Validation**: Validates URLs, headers, and request bodies
- **Rate Limiting**: Per-origin rate limiting for network requests
- **Certificate Validation**: SSL/TLS certificate validation
- **Sensitive Data Detection**: Automatically redacts sensitive information in logs

#### Usage:

```typescript
import { secureHttpClient } from './core/security';

// Make a secure GET request
const response = await secureHttpClient.get('https://api.example.com/data');

if (response.success) {
  const data = JSON.parse(response.body);
  console.log(data);
}

// Make a POST request with data
const postResponse = await secureHttpClient.post('https://api.example.com/submit', {
  name: 'John Doe',
  email: 'john@example.com'
});
```

## Configuration

### Default Security Configuration

The system comes with secure defaults:

```json
{
  "encryption": {
    "algorithm": "aes-256-gcm",
    "keyLength": 32,
    "ivLength": 16,
    "saltLength": 32,
    "iterations": 100000
  },
  "rateLimiting": {
    "commandExecution": {
      "maxRequests": 100,
      "windowMs": 60000,
      "enableBlacklist": true,
      "maxRetries": 3
    },
    "fileOperations": {
      "maxRequests": 50,
      "windowMs": 60000
    },
    "networkRequests": {
      "maxRequests": 30,
      "windowMs": 60000
    }
  },
  "auditLogging": {
    "enabled": true,
    "logLevel": "info",
    "maxLogSize": 10485760,
    "retentionDays": 30,
    "sensitiveFields": ["password", "token", "key", "secret", "credential"]
  },
  "filePermissions": {
    "defaultMode": 384,
    "allowedExtensions": [".txt", ".json", ".yaml", ".yml", ".md", ".js", ".ts"],
    "maxFileSize": 104857600,
    "autoCleanup": true
  },
  "httpSecurity": {
    "headers": {
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "X-XSS-Protection": "1; mode=block",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
      "Content-Security-Policy": "default-src 'self'"
    },
    "timeout": 30000,
    "maxRedirects": 5,
    "validateCertificates": true
  }
}
```

### Environment Variable Configuration

The system validates and sanitizes environment variables:

```typescript
// Required environment variables
const requiredVars = ['NODE_ENV', 'CONFIG_PATH'];

// Optional environment variables with validation
const validators = {
  'NODE_ENV': {
    allowedValues: ['development', 'production', 'test']
  },
  'PORT': {
    pattern: /^\d+$/,
    custom: (value: string) => {
      const port = parseInt(value);
      return port >= 1 && port <= 65535;
    }
  }
};

// Sanitizers for environment variables
const sanitizers = {
  'NODE_ENV': {
    trim: true,
    toLowerCase: true
  }
};
```

## File Structure

```
src/core/security/
├── config.ts                    # Main security configuration manager
├── process-permissions.ts       # Process permissions and execution
├── http-security.ts            # Secure HTTP client
├── index.ts                    # Module exports
├── README_security_config.md   # This documentation
├── validator.ts                # Legacy validation (existing)
├── file-security.ts           # Legacy file security (existing)
└── examples/
    └── secure-file-operations.ts # Usage examples
```

## Security Features

### 1. Principle of Least Privilege

- **Process Execution**: Commands are validated against allowlists/blocklists
- **File System Access**: Restricted to allowed paths with proper permissions
- **Network Access**: Controlled through origin validation and rate limiting
- **Resource Limits**: Memory and execution time constraints

### 2. Data Protection

- **Encryption**: Sensitive data encrypted at rest using AES-256-GCM
- **Secrets Management**: Centralized storage with automatic expiration
- **Audit Logging**: All security-relevant operations are logged
- **Data Sanitization**: Automatic redaction of sensitive information

### 3. Network Security

- **Security Headers**: Comprehensive HTTP security headers
- **Certificate Validation**: SSL/TLS certificate verification
- **Rate Limiting**: Per-origin request throttling
- **Input Validation**: Request and response validation

### 4. Monitoring and Logging

- **Audit Trails**: Detailed logging of security events
- **Real-time Monitoring**: Process and resource monitoring
- **Alerting**: Automatic detection of security violations
- **Log Rotation**: Automatic log cleanup and retention

## Configuration Files Location

- **Main Config**: `~/.config/cli-toolbox/security.json`
- **Secrets Store**: `~/.config/cli-toolbox/.secrets`
- **Encryption Key**: `~/.config/cli-toolbox/.encryption-key`
- **Audit Logs**: `~/.config/cli-toolbox/security.log`

## Best Practices

### 1. Environment Variables

- Always validate required environment variables on startup
- Sanitize input from environment variables
- Use specific validation patterns for sensitive data

### 2. Process Execution

- Use the secure process execution methods
- Always set appropriate timeouts
- Monitor resource usage for long-running processes

### 3. HTTP Operations

- Use the secure HTTP client for all network requests
- Validate SSL certificates in production
- Implement proper error handling and retry logic

### 4. Secrets Management

- Never store secrets in plain text
- Use appropriate expiration times for temporary secrets
- Regularly rotate encryption keys

### 5. File Operations

- Always validate file paths before operations
- Use secure temporary files for intermediate processing
- Set appropriate file permissions (600 for sensitive files)

## Error Handling

The security system includes comprehensive error handling:

```typescript
try {
  const result = await processPermissions.executeProcess({
    command: 'dangerous-command',
    args: ['--option']
  });
} catch (error) {
  if (error.message.includes('Command execution denied')) {
    // Handle security violation
    console.error('Security violation detected:', error.message);
  } else {
    // Handle other errors
    console.error('Process execution failed:', error.message);
  }
}
```

## Integration with Existing Systems

The security configuration system is designed to integrate seamlessly with existing code:

```typescript
// In your existing code
import { securityConfig, processPermissions, secureHttpClient } from './core/security';

// Initialize security
await securityConfig.loadConfig();
securityConfig.validateEnvironment();

// Use secure process execution
const gitStatus = await processPermissions.executeProcess({
  command: 'git',
  args: ['status']
});

// Use secure HTTP requests
const apiResponse = await secureHttpClient.get('https://api.example.com/data');
```

## Testing

The security system includes built-in testing capabilities:

```typescript
// Test network connectivity
const isConnected = await secureHttpClient.testConnectivity();

// Validate SSL certificate
const isCertValid = await secureHttpClient.validateSslCertificate('example.com');

// Test process execution
const testResult = await processPermissions.executeProcess({
  command: 'echo',
  args: ['Hello World']
});
```

## Updates and Maintenance

- **Configuration Updates**: Use `updateConfig()` methods to modify settings
- **Key Rotation**: Implement regular encryption key rotation
- **Log Maintenance**: Automatic log cleanup based on retention policies
- **Security Updates**: Regular review and update of security policies

This security configuration system provides a robust foundation for secure CLI operations while maintaining flexibility and ease of use.
