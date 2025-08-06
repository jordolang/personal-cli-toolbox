/**
 * Security Configuration Management
 * 
 * Provides comprehensive security settings management including:
 * - Environment variable validation and sanitization
 * - Secrets management for sensitive data
 * - Security headers for HTTP operations
 * - Rate limiting for command execution
 * - Audit logging for security-relevant operations
 * - Principle of least privilege for file/process permissions
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { EventEmitter } from 'events';

// Types
export interface SecurityConfig {
  encryption: EncryptionConfig;
  rateLimiting: RateLimitingConfig;
  auditLogging: AuditLoggingConfig;
  filePermissions: FilePermissionsConfig;
  httpSecurity: HttpSecurityConfig;
  secretsManagement: SecretsManagementConfig;
  environmentValidation: EnvironmentValidationConfig;
}

export interface EncryptionConfig {
  algorithm: string;
  keyLength: number;
  ivLength: number;
  saltLength: number;
  iterations: number;
}

export interface RateLimitingConfig {
  commandExecution: {
    maxRequests: number;
    windowMs: number;
    enableBlacklist: boolean;
    maxRetries: number;
  };
  fileOperations: {
    maxRequests: number;
    windowMs: number;
  };
  networkRequests: {
    maxRequests: number;
    windowMs: number;
  };
}

export interface AuditLoggingConfig {
  enabled: boolean;
  logLevel: 'error' | 'warn' | 'info' | 'debug';
  logFile: string;
  maxLogSize: number;
  retentionDays: number;
  includeStackTrace: boolean;
  sensitiveFields: string[];
}

export interface FilePermissionsConfig {
  defaultMode: number;
  restrictedPaths: string[];
  allowedExtensions: string[];
  maxFileSize: number;
  temporaryDirectory: string;
  autoCleanup: boolean;
}

export interface HttpSecurityConfig {
  headers: Record<string, string>;
  allowedOrigins: string[];
  timeout: number;
  maxRedirects: number;
  validateCertificates: boolean;
}

export interface SecretsManagementConfig {
  encryptionEnabled: boolean;
  keyRotationInterval: number;
  backupSecrets: boolean;
  maskedFields: string[];
  secretsPath: string;
}

export interface EnvironmentValidationConfig {
  requiredVars: string[];
  optionalVars: string[];
  validators: Record<string, EnvironmentValidator>;
  sanitizers: Record<string, EnvironmentSanitizer>;
}

export interface EnvironmentValidator {
  pattern?: RegExp;
  minLength?: number;
  maxLength?: number;
  allowedValues?: string[];
  custom?: (value: string) => boolean;
}

export interface EnvironmentSanitizer {
  trim?: boolean;
  toLowerCase?: boolean;
  toUpperCase?: boolean;
  removeSpecialChars?: boolean;
  custom?: (value: string) => string;
}

export interface AuditLogEntry {
  timestamp: Date;
  level: string;
  operation: string;
  userId?: string;
  resource?: string;
  success: boolean;
  details?: any;
  ip?: string;
  userAgent?: string;
}

export interface RateLimitEntry {
  key: string;
  count: number;
  resetTime: number;
  blocked: boolean;
}

export interface SecretEntry {
  key: string;
  value: string;
  encrypted: boolean;
  lastModified: Date;
  expiresAt?: Date;
}

/**
 * Main Security Configuration Manager
 */
export class SecurityConfigManager extends EventEmitter {
  private config: SecurityConfig;
  private configPath: string;
  private secretsStore: Map<string, SecretEntry> = new Map();
  private rateLimitStore: Map<string, RateLimitEntry> = new Map();
  private auditLogger: AuditLogger;
  private encryptionKey: Buffer | null = null;

  constructor(configPath?: string) {
    super();
    this.configPath = configPath || path.join(os.homedir(), '.config', 'cli-toolbox', 'security.json');
    this.config = this.loadDefaultConfig();
    this.auditLogger = new AuditLogger(this.config.auditLogging);
    this.initializeSecurityFeatures();
  }

  /**
   * Load default security configuration
   */
  private loadDefaultConfig(): SecurityConfig {
    return {
      encryption: {
        algorithm: 'aes-256-gcm',
        keyLength: 32,
        ivLength: 16,
        saltLength: 32,
        iterations: 100000
      },
      rateLimiting: {
        commandExecution: {
          maxRequests: 100,
          windowMs: 60000, // 1 minute
          enableBlacklist: true,
          maxRetries: 3
        },
        fileOperations: {
          maxRequests: 50,
          windowMs: 60000
        },
        networkRequests: {
          maxRequests: 30,
          windowMs: 60000
        }
      },
      auditLogging: {
        enabled: true,
        logLevel: 'info',
        logFile: path.join(os.homedir(), '.config', 'cli-toolbox', 'security.log'),
        maxLogSize: 10 * 1024 * 1024, // 10MB
        retentionDays: 30,
        includeStackTrace: false,
        sensitiveFields: ['password', 'token', 'key', 'secret', 'credential']
      },
      filePermissions: {
        defaultMode: 0o600, // Owner read/write only
        restrictedPaths: ['/etc', '/sys', '/proc', '/dev'],
        allowedExtensions: ['.txt', '.json', '.yaml', '.yml', '.md', '.js', '.ts'],
        maxFileSize: 100 * 1024 * 1024, // 100MB
        temporaryDirectory: path.join(os.tmpdir(), 'cli-toolbox-temp'),
        autoCleanup: true
      },
      httpSecurity: {
        headers: {
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
          'X-XSS-Protection': '1; mode=block',
          'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
          'Content-Security-Policy': "default-src 'self'"
        },
        allowedOrigins: ['localhost', '127.0.0.1'],
        timeout: 30000,
        maxRedirects: 5,
        validateCertificates: true
      },
      secretsManagement: {
        encryptionEnabled: true,
        keyRotationInterval: 30 * 24 * 60 * 60 * 1000, // 30 days
        backupSecrets: true,
        maskedFields: ['password', 'token', 'key', 'secret', 'api_key', 'access_token'],
        secretsPath: path.join(os.homedir(), '.config', 'cli-toolbox', '.secrets')
      },
      environmentValidation: {
        requiredVars: [],
        optionalVars: ['NODE_ENV', 'LOG_LEVEL', 'CONFIG_PATH'],
        validators: {
          'NODE_ENV': {
            allowedValues: ['development', 'production', 'test']
          },
          'LOG_LEVEL': {
            allowedValues: ['error', 'warn', 'info', 'debug']
          },
          'PORT': {
            pattern: /^\d+$/,
            custom: (value: string) => {
              const port = parseInt(value);
              return port >= 1 && port <= 65535;
            }
          }
        },
        sanitizers: {
          'NODE_ENV': {
            trim: true,
            toLowerCase: true
          },
          'LOG_LEVEL': {
            trim: true,
            toLowerCase: true
          }
        }
      }
    };
  }

  /**
   * Initialize security features
   */
  private async initializeSecurityFeatures(): Promise<void> {
    try {
      // Load existing configuration
      await this.loadConfig();
      
      // Initialize encryption key
      await this.initializeEncryption();
      
      // Load secrets
      await this.loadSecrets();
      
      // Setup audit logging
      this.auditLogger.log('info', 'security_init', 'Security configuration initialized', true);
      
      // Schedule cleanup tasks
      this.scheduleCleanupTasks();
      
    } catch (error: any) {
      this.auditLogger.log('error', 'security_init', 'Failed to initialize security features', false, { error: error.message });
      throw error;
    }
  }

  /**
   * Load configuration from file
   */
  async loadConfig(): Promise<void> {
    try {
      if (fs.existsSync(this.configPath)) {
        const configData = fs.readFileSync(this.configPath, 'utf8');
        const loadedConfig = JSON.parse(configData);
        this.config = { ...this.config, ...loadedConfig };
      } else {
        await this.saveConfig();
      }
    } catch (error: any) {
      this.auditLogger.log('error', 'config_load', 'Failed to load security configuration', false, { error: error.message });
      throw new Error(`Failed to load security configuration: ${error.message}`);
    }
  }

  /**
   * Save configuration to file
   */
  async saveConfig(): Promise<void> {
    try {
      const configDir = path.dirname(this.configPath);
      if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true, mode: 0o700 });
      }
      
      fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2), { mode: 0o600 });
      this.auditLogger.log('info', 'config_save', 'Security configuration saved', true);
    } catch (error: any) {
      this.auditLogger.log('error', 'config_save', 'Failed to save security configuration', false, { error: error.message });
      throw new Error(`Failed to save security configuration: ${error.message}`);
    }
  }

  /**
   * Initialize encryption system
   */
  private async initializeEncryption(): Promise<void> {
    const keyPath = path.join(path.dirname(this.configPath), '.encryption-key');
    
    try {
      if (fs.existsSync(keyPath)) {
        this.encryptionKey = fs.readFileSync(keyPath);
      } else {
        // Generate new encryption key
        this.encryptionKey = crypto.randomBytes(this.config.encryption.keyLength);
        fs.writeFileSync(keyPath, this.encryptionKey, { mode: 0o600 });
        this.auditLogger.log('info', 'encryption_init', 'New encryption key generated', true);
      }
    } catch (error: any) {
      this.auditLogger.log('error', 'encryption_init', 'Failed to initialize encryption', false, { error: error.message });
      throw error;
    }
  }

  /**
   * Environment Variable Validation and Sanitization
   */
  validateEnvironment(): { valid: boolean; errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // Check required variables
    for (const varName of this.config.environmentValidation.requiredVars) {
      const value = process.env[varName];
      if (!value) {
        errors.push(`Required environment variable ${varName} is missing`);
        continue;
      }
      
      const validator = this.config.environmentValidation.validators[varName];
      if (validator && !this.validateEnvironmentValue(varName, value, validator)) {
        errors.push(`Environment variable ${varName} failed validation`);
      }
    }
    
    // Check optional variables
    for (const varName of this.config.environmentValidation.optionalVars) {
      const value = process.env[varName];
      if (value) {
        const validator = this.config.environmentValidation.validators[varName];
        if (validator && !this.validateEnvironmentValue(varName, value, validator)) {
          warnings.push(`Environment variable ${varName} failed validation`);
        }
      }
    }
    
    const result = { valid: errors.length === 0, errors, warnings };
    this.auditLogger.log(result.valid ? 'info' : 'warn', 'env_validation', 'Environment validation completed', result.valid, result);
    
    return result;
  }

  /**
   * Validate individual environment variable
   */
  private validateEnvironmentValue(_name: string, value: string, validator: EnvironmentValidator): boolean {
    if (validator.pattern && !validator.pattern.test(value)) {
      return false;
    }
    
    if (validator.minLength && value.length < validator.minLength) {
      return false;
    }
    
    if (validator.maxLength && value.length > validator.maxLength) {
      return false;
    }
    
    if (validator.allowedValues && !validator.allowedValues.includes(value)) {
      return false;
    }
    
    if (validator.custom && !validator.custom(value)) {
      return false;
    }
    
    return true;
  }

  /**
   * Sanitize environment variables
   */
  sanitizeEnvironment(): void {
    const sanitizers = this.config.environmentValidation.sanitizers;
    
    for (const [varName, sanitizer] of Object.entries(sanitizers)) {
      const value = process.env[varName];
      if (value) {
        let sanitized = value;
        
        if (sanitizer.trim) {
          sanitized = sanitized.trim();
        }
        
        if (sanitizer.toLowerCase) {
          sanitized = sanitized.toLowerCase();
        }
        
        if (sanitizer.toUpperCase) {
          sanitized = sanitized.toUpperCase();
        }
        
        if (sanitizer.removeSpecialChars) {
          sanitized = sanitized.replace(/[^a-zA-Z0-9_-]/g, '');
        }
        
        if (sanitizer.custom) {
          sanitized = sanitizer.custom(sanitized);
        }
        
        if (sanitized !== value) {
          process.env[varName] = sanitized;
          this.auditLogger.log('info', 'env_sanitization', `Environment variable ${varName} sanitized`, true);
        }
      }
    }
  }

  /**
   * Secrets Management
   */
  async setSecret(key: string, value: string, expiresAt?: Date): Promise<void> {
    try {
      const encrypted = this.config.secretsManagement.encryptionEnabled ? 
        this.encrypt(value) : value;
      
      const secretEntry: SecretEntry = {
        key,
        value: encrypted,
        encrypted: this.config.secretsManagement.encryptionEnabled,
        lastModified: new Date(),
        ...(expiresAt && { expiresAt })
      };
      
      this.secretsStore.set(key, secretEntry);
      await this.saveSecrets();
      
      this.auditLogger.log('info', 'secret_set', `Secret ${key} stored`, true, { 
        key, 
        encrypted: secretEntry.encrypted,
        expiresAt 
      });
    } catch (error: any) {
      this.auditLogger.log('error', 'secret_set', `Failed to store secret ${key}`, false, { error: error.message });
      throw error;
    }
  }

  async getSecret(key: string): Promise<string | null> {
    try {
      const secretEntry = this.secretsStore.get(key);
      if (!secretEntry) {
        return null;
      }
      
      // Check expiration
      if (secretEntry.expiresAt && secretEntry.expiresAt < new Date()) {
        await this.deleteSecret(key);
        this.auditLogger.log('warn', 'secret_expired', `Secret ${key} expired and removed`, true, { key });
        return null;
      }
      
      const value = secretEntry.encrypted ? 
        this.decrypt(secretEntry.value) : secretEntry.value;
      
      this.auditLogger.log('info', 'secret_get', `Secret ${key} retrieved`, true, { key });
      return value;
    } catch (error: any) {
      this.auditLogger.log('error', 'secret_get', `Failed to retrieve secret ${key}`, false, { error: error.message });
      throw error;
    }
  }

  async deleteSecret(key: string): Promise<boolean> {
    try {
      const existed = this.secretsStore.delete(key);
      if (existed) {
        await this.saveSecrets();
        this.auditLogger.log('info', 'secret_delete', `Secret ${key} deleted`, true, { key });
      }
      return existed;
    } catch (error: any) {
      this.auditLogger.log('error', 'secret_delete', `Failed to delete secret ${key}`, false, { error: error.message });
      throw error;
    }
  }

  /**
   * Load secrets from file
   */
  private async loadSecrets(): Promise<void> {
    try {
      if (fs.existsSync(this.config.secretsManagement.secretsPath)) {
        const secretsData = fs.readFileSync(this.config.secretsManagement.secretsPath, 'utf8');
        const secrets = JSON.parse(secretsData);
        
        for (const [key, secretEntry] of Object.entries(secrets)) {
          this.secretsStore.set(key, secretEntry as SecretEntry);
        }
      }
    } catch (error: any) {
      this.auditLogger.log('error', 'secrets_load', 'Failed to load secrets', false, { error: error.message });
    }
  }

  /**
   * Save secrets to file
   */
  private async saveSecrets(): Promise<void> {
    try {
      const secretsDir = path.dirname(this.config.secretsManagement.secretsPath);
      if (!fs.existsSync(secretsDir)) {
        fs.mkdirSync(secretsDir, { recursive: true, mode: 0o700 });
      }
      
      const secrets = Object.fromEntries(this.secretsStore);
      fs.writeFileSync(
        this.config.secretsManagement.secretsPath, 
        JSON.stringify(secrets, null, 2), 
        { mode: 0o600 }
      );
    } catch (error: any) {
      this.auditLogger.log('error', 'secrets_save', 'Failed to save secrets', false, { error: error.message });
      throw error;
    }
  }

  /**
   * Encrypt data
   */
  private encrypt(data: string): string {
    if (!this.encryptionKey) {
      throw new Error('Encryption key not initialized');
    }
    
    const iv = crypto.randomBytes(this.config.encryption.ivLength);
    const cipher = crypto.createCipher(this.config.encryption.algorithm, this.encryptionKey);
    
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    return iv.toString('hex') + ':' + encrypted;
  }

  /**
   * Decrypt data
   */
  private decrypt(encryptedData: string): string {
    if (!this.encryptionKey) {
      throw new Error('Encryption key not initialized');
    }
    
    const [ivHex, encrypted] = encryptedData.split(':');
    if (!ivHex || !encrypted) {
      throw new Error('Invalid encrypted data format');
    }
    const decipher = crypto.createDecipher(this.config.encryption.algorithm, this.encryptionKey);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }

  /**
   * Rate Limiting
   */
  checkRateLimit(operation: 'commandExecution' | 'fileOperations' | 'networkRequests', key: string = 'default'): boolean {
    const config = this.config.rateLimiting[operation];
    const rateLimitKey = `${operation}:${key}`;
    const now = Date.now();
    
    let entry = this.rateLimitStore.get(rateLimitKey);
    
    if (!entry || now > entry.resetTime) {
      // Reset or create new entry
      entry = {
        key: rateLimitKey,
        count: 1,
        resetTime: now + config.windowMs,
        blocked: false
      };
      this.rateLimitStore.set(rateLimitKey, entry);
      return true;
    }
    
    if (entry.count >= config.maxRequests) {
      entry.blocked = true;
      this.auditLogger.log('warn', 'rate_limit_exceeded', `Rate limit exceeded for ${operation}`, false, { 
        operation, 
        key, 
        count: entry.count,
        maxRequests: config.maxRequests 
      });
      return false;
    }
    
    entry.count++;
    return true;
  }

  /**
   * Schedule cleanup tasks
   */
  private scheduleCleanupTasks(): void {
    // Clean up expired rate limit entries every minute
    setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of Array.from(this.rateLimitStore.entries())) {
        if (now > entry.resetTime) {
          this.rateLimitStore.delete(key);
        }
      }
    }, 60000);

    // Clean up temporary files if auto cleanup is enabled
    if (this.config.filePermissions.autoCleanup) {
      setInterval(() => {
        this.cleanupTemporaryFiles();
      }, 60000 * 60); // Every hour
    }
  }

  /**
   * Cleanup temporary files
   */
  private cleanupTemporaryFiles(): void {
    try {
      const tempDir = this.config.filePermissions.temporaryDirectory;
      if (fs.existsSync(tempDir)) {
        const files = fs.readdirSync(tempDir);
        const oneHourAgo = Date.now() - (60 * 60 * 1000);
        
        for (const file of files) {
          const filePath = path.join(tempDir, file);
          const stats = fs.statSync(filePath);
          
          if (stats.mtime.getTime() < oneHourAgo) {
            fs.unlinkSync(filePath);
            this.auditLogger.log('info', 'temp_cleanup', `Temporary file cleaned up: ${file}`, true);
          }
        }
      }
    } catch (error: any) {
      this.auditLogger.log('error', 'temp_cleanup', 'Failed to cleanup temporary files', false, { error: error.message });
    }
  }

  /**
   * Get security configuration
   */
  getConfig(): SecurityConfig {
    return { ...this.config };
  }

  /**
   * Update security configuration
   */
  async updateConfig(updates: Partial<SecurityConfig>): Promise<void> {
    this.config = { ...this.config, ...updates };
    await this.saveConfig();
    this.auditLogger.log('info', 'config_update', 'Security configuration updated', true);
  }

  /**
   * Get security headers for HTTP operations
   */
  getSecurityHeaders(): Record<string, string> {
    return { ...this.config.httpSecurity.headers };
  }

  /**
   * Validate file operation permissions
   */
  validateFileOperation(filePath: string, operation: 'read' | 'write' | 'execute' | 'delete'): boolean {
    const resolvedPath = path.resolve(filePath);
    
    // Check restricted paths
    for (const restrictedPath of this.config.filePermissions.restrictedPaths) {
      if (resolvedPath.startsWith(restrictedPath)) {
        this.auditLogger.log('warn', 'file_access_denied', `Access denied to restricted path: ${resolvedPath}`, false, { 
          filePath: resolvedPath, 
          operation 
        });
        return false;
      }
    }
    
    // Check file extension for write operations
    if (operation === 'write') {
      const ext = path.extname(filePath).toLowerCase();
      if (this.config.filePermissions.allowedExtensions.length > 0 && 
          !this.config.filePermissions.allowedExtensions.includes(ext)) {
        this.auditLogger.log('warn', 'file_extension_denied', `File extension not allowed: ${ext}`, false, { 
          filePath: resolvedPath, 
          extension: ext 
        });
        return false;
      }
    }
    
    this.auditLogger.log('info', 'file_access_granted', `File operation permitted: ${operation} on ${resolvedPath}`, true, { 
      filePath: resolvedPath, 
      operation 
    });
    return true;
  }
}

/**
 * Audit Logger for security events
 */
export class AuditLogger {
  private config: AuditLoggingConfig;
  private logStream: fs.WriteStream | null = null;

  constructor(config: AuditLoggingConfig) {
    this.config = config;
    this.initializeLogger();
  }

  private initializeLogger(): void {
    if (this.config.enabled) {
      const logDir = path.dirname(this.config.logFile);
      if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true, mode: 0o700 });
      }
      
      this.logStream = fs.createWriteStream(this.config.logFile, { 
        flags: 'a',
        mode: 0o600
      });
    }
  }

  log(level: string, operation: string, message: string, success: boolean, details?: any): void {
    if (!this.config.enabled) return;
    
    const logEntry: AuditLogEntry = {
      timestamp: new Date(),
      level,
      operation,
      success,
      details: this.sanitizeDetails(details)
    };

    const logLine = JSON.stringify(logEntry) + '\n';
    
    if (this.logStream) {
      this.logStream.write(logLine);
    }
    
    // Also log to console based on level
    if (this.shouldLogToConsole(level)) {
      console.log(`[${logEntry.timestamp.toISOString()}] ${level.toUpperCase()}: ${message}`);
    }
  }

  private sanitizeDetails(details: any): any {
    if (!details) return details;
    
    const sanitized = { ...details };
    
    for (const field of this.config.sensitiveFields) {
      if (sanitized[field]) {
        sanitized[field] = '[REDACTED]';
      }
    }
    
    return sanitized;
  }

  private shouldLogToConsole(level: string): boolean {
    const levels = ['error', 'warn', 'info', 'debug'];
    const configLevel = levels.indexOf(this.config.logLevel);
    const messageLevel = levels.indexOf(level);
    
    return messageLevel <= configLevel;
  }

  close(): void {
    if (this.logStream) {
      this.logStream.end();
      this.logStream = null;
    }
  }
}

// Export default instance
export const securityConfig = new SecurityConfigManager();
