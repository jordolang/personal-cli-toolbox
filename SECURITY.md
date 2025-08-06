# Security Policy

## Supported Versions

We currently support the following versions of Personal CLI Toolbox with security updates:

| Version | Supported          |
| ------- | ------------------ |
| 1.x.x   | :white_check_mark: |
| < 1.0   | :x:                |

## Security Features

Personal CLI Toolbox implements multiple layers of security to protect against common vulnerabilities:

### Command Injection Prevention
- **Shell metacharacter filtering**: Removes dangerous characters like `;`, `&`, `|`, `` ` ``, `$()`, etc.
- **Command whitelist validation**: Only allows pre-approved executables to run
- **Array-based argument passing**: Uses `spawn()` with `shell: false` to prevent shell interpretation
- **Input sanitization**: All user inputs are sanitized before command execution

### Path Traversal Protection
- **Path normalization**: Uses `path.normalize()` to resolve path components safely
- **Directory traversal blocking**: Prevents `../` and `..\\` sequences in file paths
- **URL encoding detection**: Blocks encoded traversal attempts like `%2e%2e%2f`
- **Base directory constraints**: Restricts file operations to authorized directories

### Input Validation & Sanitization
- **Comprehensive pattern detection**: Identifies SQL injection, script injection, and command injection patterns
- **File extension whitelisting**: Only allows safe file extensions for operations
- **Length validation**: Enforces configurable input length limits
- **Character restrictions**: Removes or blocks dangerous characters

### File System Security
- **Filename sanitization**: Removes or replaces invalid filename characters
- **Reserved name blocking**: Prevents use of system-reserved filenames
- **Extension validation**: Validates file extensions against whitelists
- **Safe file operations**: All file I/O operations are validated for security

## Reporting a Vulnerability

We take security vulnerabilities seriously. If you discover a security issue, please follow these steps:

### 1. **DO NOT** create a public GitHub issue
Security vulnerabilities should not be disclosed publicly until they have been addressed.

### 2. Send a detailed report to our security team
**Email**: [Insert security contact email]
**PGP Key**: [Insert PGP key if available]

### 3. Include the following information:
- **Description**: Clear description of the vulnerability
- **Impact**: Potential impact and attack scenarios
- **Steps to reproduce**: Detailed steps to reproduce the issue
- **Affected versions**: Which versions are affected
- **Suggested fix**: If you have suggestions for fixing the issue
- **Supporting materials**: Screenshots, logs, or proof-of-concept code

### 4. Example vulnerability report:
```
Subject: [SECURITY] Command Injection Vulnerability in Script Runner

Description:
A command injection vulnerability exists in the script runner module that allows 
arbitrary command execution through malicious script names.

Affected Component: src/cli/script-runner.ts
Affected Versions: All versions <= 1.2.3

Steps to Reproduce:
1. Create a script file named: `test; rm -rf /tmp/*; echo pwned`
2. Run: pct run "test; rm -rf /tmp/*; echo pwned"
3. Observe command injection execution

Impact:
High - Allows arbitrary command execution with user privileges

Suggested Fix:
Implement strict filename validation and sanitization before script execution.
```

## Response Timeline

We are committed to responding to security reports promptly:

- **Initial response**: Within 48 hours
- **Vulnerability assessment**: Within 7 days  
- **Fix development**: Within 30 days (depending on complexity)
- **Security update release**: As soon as fix is ready and tested
- **Public disclosure**: 90 days after fix is released (or sooner if agreed upon)

## Security Update Process

When we receive and confirm a security vulnerability:

1. **Acknowledgment**: We'll acknowledge receipt of your report
2. **Assessment**: Our team will assess the vulnerability and determine severity
3. **Fix development**: We'll develop and test a fix
4. **Coordinated disclosure**: We'll work with you on disclosure timing
5. **Security advisory**: We'll publish a security advisory after the fix
6. **CVE assignment**: We'll request a CVE if applicable

## Security Best Practices

### For Users
- **Keep updated**: Always use the latest version of Personal CLI Toolbox
- **Secure environment**: Run in a secure, isolated environment when possible
- **Input validation**: Be cautious with untrusted input and script files
- **Permissions**: Run with minimal necessary permissions
- **Monitoring**: Monitor system logs for suspicious activity

### For Contributors
- **Security review**: All code changes undergo security review
- **Input validation**: Always validate and sanitize user inputs
- **Principle of least privilege**: Use minimal permissions necessary
- **Secure coding**: Follow secure coding practices and guidelines
- **Dependency security**: Keep dependencies updated and secure

## Known Security Considerations

### High-Risk Operations
- **Script execution**: Running arbitrary scripts carries inherent risks
- **Command execution**: Direct command execution should be carefully controlled
- **File operations**: File I/O operations must be validated for path traversal
- **Network operations**: API calls and downloads should validate inputs

### Mitigation Strategies
- **Input sanitization**: All user inputs are sanitized before use
- **Command whitelisting**: Only approved commands can be executed
- **Path validation**: All file paths are validated and normalized
- **Error handling**: Comprehensive error handling prevents information disclosure

## Security Testing

We perform regular security testing including:

### Automated Testing
- **Static analysis**: Code is analyzed for security vulnerabilities
- **Dependency scanning**: Dependencies are scanned for known vulnerabilities
- **Unit tests**: Security-focused unit tests for validation functions
- **Integration tests**: End-to-end security testing

### Manual Testing
- **Penetration testing**: Regular manual security assessments
- **Code review**: All security-critical code is manually reviewed
- **Threat modeling**: Regular threat modeling exercises
- **Red team exercises**: Periodic security exercises

## Security Contact

For security-related questions or concerns:

- **Security Email**: [Insert security contact]
- **Maintainer**: @jordolang
- **Response Time**: 48 hours maximum

## Acknowledgments

We appreciate security researchers and users who help improve the security of Personal CLI Toolbox. Contributors who report valid security vulnerabilities will be acknowledged in our security advisories (unless they prefer to remain anonymous).

## Legal

This security policy is governed by responsible disclosure principles. We commit to working with security researchers in good faith to address legitimate security concerns.

---

**Last Updated**: December 2024
**Version**: 1.0
