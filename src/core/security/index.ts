/**
 * Security Module Exports
 * 
 * This module provides comprehensive security management including:
 * - Input validation and sanitization
 * - Environment variable validation and sanitization
 * - Secrets management for sensitive data (API keys, tokens)
 * - Security headers for HTTP operations
 * - Rate limiting for command execution
 * - Audit logging for security-relevant operations
 * - Process and file permissions management
 * - Secure HTTP client operations
 */

// Configuration and core security
export {
  SecurityConfigManager,
  AuditLogger,
  securityConfig
} from './config';

// Process permissions and execution
export {
  ProcessPermissionsManager,
  processPermissions
} from './process-permissions';

// HTTP security
export {
  SecureHttpClient,
  secureHttpClient
} from './http-security';

// Legacy validation components
export {
  SecurityValidator,
  MusicDownloaderValidator,
  ValidationUtils
} from './validator';

export {
  FileSecurityManager,
  FileSecurityUtils,
  FileSecurityError
} from './file-security';

// Type exports - Configuration
export type {
  SecurityConfig,
  EncryptionConfig,
  RateLimitingConfig,
  AuditLoggingConfig,
  FilePermissionsConfig,
  HttpSecurityConfig,
  SecretsManagementConfig,
  EnvironmentValidationConfig,
  EnvironmentValidator,
  EnvironmentSanitizer,
  AuditLogEntry,
  RateLimitEntry,
  SecretEntry
} from './config';

// Type exports - Process Permissions
export type {
  ProcessPermissions,
  ProcessExecutionOptions,
  ProcessExecutionResult,
  FilePermissionCheck
} from './process-permissions';

// Type exports - HTTP Security
export type {
  SecureHttpOptions,
  SecureHttpResponse,
  HttpRequestValidation
} from './http-security';

// Type exports - Legacy validation
export type { ValidationResult, ValidationOptions } from './validator';
export type { 
  FileSecurityOptions,
  SecureFileInfo,
  TempFileOptions,
  TempFileHandle
} from './file-security';
