import * as path from 'path';

/**
 * Comprehensive Input Validation and Sanitization Module
 * Provides centralized security functions for validating and sanitizing all user inputs
 */

export interface ValidationResult {
  isValid: boolean;
  sanitizedValue?: string;
  errors: string[];
  warnings: string[];
}

export interface ValidationOptions {
  maxLength?: number;
  minLength?: number;
  allowedChars?: RegExp;
  forbiddenPatterns?: RegExp[];
  caseSensitive?: boolean;
  trimWhitespace?: boolean;
  allowEmpty?: boolean;
}

/**
 * Core Security Validator Class
 * Handles all input validation and sanitization operations
 */
export class SecurityValidator {
  // Security patterns for detecting various injection attempts
  private static readonly COMMAND_INJECTION_PATTERNS = [
    /(\$\(.*\))/g,                    // Command substitution $(...)
    /(`.*`)/g,                       // Backtick command execution
    /(;|\|\||&&|&|\|)/g,             // Command chaining operators
    /(>|>>|<|<<)/g,                  // Redirection operators
    /(\$\{.*\})/g,                   // Variable expansion ${...}
    /(\$[A-Za-z_][A-Za-z0-9_]*)/g,   // Environment variables
    /(\\x[0-9a-fA-F]{2})/g,          // Hex encoding
    /(\\[0-7]{3})/g,                 // Octal encoding
    /(\x00|\x0a|\x0d)/g,             // Null bytes and control chars
  ];

  private static readonly PATH_TRAVERSAL_PATTERNS = [
    /(\.\.\/)/g,                     // Parent directory traversal
    /(\.\.\\)/g,                     // Windows parent directory traversal
    /(\.\.[\/\\])/g,                 // Mixed path separators
    /(\/\.\.)/g,                     // Unix parent directory
    /(\\\.\.)/g,                     // Windows parent directory
    /(%2e%2e%2f)/gi,                 // URL encoded ../
    /(%2e%2e%5c)/gi,                 // URL encoded ..\
    /(%252e%252e%252f)/gi,           // Double URL encoded ../
    /(\.{2,})/g,                     // Multiple dots
  ];

  private static readonly SCRIPT_INJECTION_PATTERNS = [
    /(<script[^>]*>)/gi,             // Script tags
    /(javascript:)/gi,               // JavaScript protocol
    /(vbscript:)/gi,                 // VBScript protocol
    /(data:text\/html)/gi,           // Data URI with HTML
    /(on\w+\s*=)/gi,                 // Event handlers (onclick, onload, etc.)
    /(<iframe[^>]*>)/gi,             // IFrame tags
    /(<object[^>]*>)/gi,             // Object tags
    /(<embed[^>]*>)/gi,              // Embed tags
    /(<link[^>]*>)/gi,               // Link tags
    /(<meta[^>]*>)/gi,               // Meta tags
  ];

  private static readonly SQL_INJECTION_PATTERNS = [
    /(union\s+select)/gi,            // UNION SELECT
    /(insert\s+into)/gi,             // INSERT INTO
    /(delete\s+from)/gi,             // DELETE FROM
    /(update\s+.*\s+set)/gi,         // UPDATE SET
    /(drop\s+table)/gi,              // DROP TABLE
    /(create\s+table)/gi,            // CREATE TABLE
    /(alter\s+table)/gi,             // ALTER TABLE
    /(exec\s*\()/gi,                 // EXEC statements
    /(--)/g,                         // SQL comments
    /(\/\*[\s\S]*?\*\/)/g,             // Multi-line SQL comments
    /('.*';)/g,                      // SQL command injection
  ];

  // File system security
  private static readonly FORBIDDEN_FILENAME_CHARS = /[<>:"|?*\x00-\x1f]/g;
  private static readonly RESERVED_WINDOWS_NAMES = [
    'CON', 'PRN', 'AUX', 'NUL',
    'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9',
    'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9'
  ];

  // File extension whitelists by category
  private static readonly ALLOWED_AUDIO_EXTENSIONS = [
    '.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg', '.wma', '.mp4'
  ];

  private static readonly ALLOWED_IMAGE_EXTENSIONS = [
    '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg'
  ];

  private static readonly ALLOWED_TEXT_EXTENSIONS = [
    '.txt', '.md', '.json', '.yaml', '.yml', '.xml', '.csv'
  ];

  /**
   * Validates and sanitizes general text input
   */
  static validateTextInput(input: string, options: ValidationOptions = {}): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: []
    };

    // Check if input exists
    if (!input || typeof input !== 'string') {
      if (!options.allowEmpty) {
        result.isValid = false;
        result.errors.push('Input must be a non-empty string');
      }
      result.sanitizedValue = '';
      return result;
    }

    let sanitized = input;

    // Trim whitespace if requested
    if (options.trimWhitespace !== false) {
      sanitized = sanitized.trim();
    }

    // Check length constraints
    if (options.minLength !== undefined && sanitized.length < options.minLength) {
      result.isValid = false;
      result.errors.push(`Input too short (minimum ${options.minLength} characters)`);
    }

    if (options.maxLength !== undefined && sanitized.length > options.maxLength) {
      result.isValid = false;
      result.errors.push(`Input too long (maximum ${options.maxLength} characters)`);
    }

    // Check for forbidden patterns
    if (options.forbiddenPatterns) {
      for (const pattern of options.forbiddenPatterns) {
        if (pattern.test(sanitized)) {
          result.isValid = false;
          result.errors.push('Input contains forbidden patterns');
          break;
        }
      }
    }

    // Check allowed characters
    if (options.allowedChars && !options.allowedChars.test(sanitized)) {
      result.isValid = false;
      result.errors.push('Input contains invalid characters');
    }

    // Detect and report security risks
    this.detectSecurityThreats(sanitized, result);

    result.sanitizedValue = sanitized;
    return result;
  }

  /**
   * Validates and sanitizes file paths with comprehensive security checks
   */
  static validateFilePath(filePath: string, options: {
    allowAbsolute?: boolean;
    allowRelative?: boolean;
    maxLength?: number;
    allowedExtensions?: string[];
    baseDirectory?: string;
  } = {}): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: []
    };

    if (!filePath || typeof filePath !== 'string') {
      result.isValid = false;
      result.errors.push('File path must be a non-empty string');
      return result;
    }

    let sanitized = filePath.trim();

    // Check length
    if (options.maxLength && sanitized.length > options.maxLength) {
      result.isValid = false;
      result.errors.push(`Path too long (maximum ${options.maxLength} characters)`);
    }

    // Detect path traversal attempts
    const traversalDetected = this.PATH_TRAVERSAL_PATTERNS.some(pattern => 
      pattern.test(sanitized)
    );

    if (traversalDetected) {
      result.isValid = false;
      result.errors.push('Path contains directory traversal patterns');
    }

    // Normalize the path to detect hidden traversal attempts
    try {
      const normalized = path.normalize(sanitized);
      if (normalized.includes('..')) {
        result.isValid = false;
        result.errors.push('Normalized path contains parent directory references');
      }
      sanitized = normalized;
    } catch (error) {
      result.isValid = false;
      result.errors.push('Invalid path format');
    }

    // Check if absolute paths are allowed
    if (path.isAbsolute(sanitized) && options.allowAbsolute === false) {
      result.isValid = false;
      result.errors.push('Absolute paths are not allowed');
    }

    // Check if relative paths are allowed
    if (!path.isAbsolute(sanitized) && options.allowRelative === false) {
      result.isValid = false;
      result.errors.push('Relative paths are not allowed');
    }

    // Validate filename
    const filename = path.basename(sanitized);
    this.validateFilename(filename, result);

    // Check file extension
    const extension = path.extname(sanitized).toLowerCase();
    if (options.allowedExtensions && !options.allowedExtensions.includes(extension)) {
      result.isValid = false;
      result.errors.push(`File extension '${extension}' is not allowed`);
    }

    // If base directory is specified, ensure path is within it
    if (options.baseDirectory && result.isValid) {
      try {
        const resolvedPath = path.resolve(sanitized);
        const resolvedBase = path.resolve(options.baseDirectory);
        if (!resolvedPath.startsWith(resolvedBase)) {
          result.isValid = false;
          result.errors.push('Path is outside allowed base directory');
        }
      } catch (error) {
        result.isValid = false;
        result.errors.push('Unable to resolve path');
      }
    }

    result.sanitizedValue = sanitized;
    return result;
  }

  /**
   * Validates filename for security and compatibility
   */
  private static validateFilename(filename: string, result: ValidationResult): void {
    if (!filename) {
      result.isValid = false;
      result.errors.push('Filename cannot be empty');
      return;
    }

    // Check for forbidden characters
    if (this.FORBIDDEN_FILENAME_CHARS.test(filename)) {
      result.isValid = false;
      result.errors.push('Filename contains invalid characters');
    }

    // Check for reserved Windows names
    const nameWithoutExt = path.parse(filename).name.toUpperCase();
    if (this.RESERVED_WINDOWS_NAMES.includes(nameWithoutExt)) {
      result.isValid = false;
      result.errors.push(`'${filename}' is a reserved system name`);
    }

    // Check filename length (255 is typical filesystem limit)
    if (filename.length > 255) {
      result.isValid = false;
      result.errors.push('Filename too long (maximum 255 characters)');
    }

    // Check for files starting/ending with dots or spaces
    if (filename.startsWith('.') || filename.endsWith('.') || 
        filename.startsWith(' ') || filename.endsWith(' ')) {
      result.warnings.push('Filename starts or ends with dot/space which may cause issues');
    }
  }

  /**
   * Validates audio-specific inputs (query, format, etc.)
   */
  static validateAudioQuery(query: string): ValidationResult {
    const options: ValidationOptions = {
      maxLength: 500,
      minLength: 1,
      trimWhitespace: true,
      forbiddenPatterns: [
        ...this.COMMAND_INJECTION_PATTERNS,
        ...this.SCRIPT_INJECTION_PATTERNS
      ]
    };

    const result = this.validateTextInput(query, options);
    
    // Additional audio-specific validations
    if (result.isValid) {
      // Check for suspicious patterns specific to audio queries
      const suspiciousPatterns = [
        /(\w+:\/\/)/g,    // URLs (might be malicious)
        /(\.(exe|bat|cmd|sh|ps1))/gi,  // Executable extensions
      ];

      for (const pattern of suspiciousPatterns) {
        if (pattern.test(query)) {
          result.warnings.push('Query contains potentially suspicious content');
          break;
        }
      }
    }

    return result;
  }

  /**
   * Validates audio format against whitelist
   */
  static validateAudioFormat(format: string): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: []
    };

    if (!format || typeof format !== 'string') {
      result.isValid = false;
      result.errors.push('Audio format must be specified');
      return result;
    }

    const normalizedFormat = format.toLowerCase().trim();
    const allowedFormats = ['mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg', 'wma'];

    if (!allowedFormats.includes(normalizedFormat)) {
      result.isValid = false;
      result.errors.push(`Unsupported audio format: ${format}. Allowed: ${allowedFormats.join(', ')}`);
    }

    result.sanitizedValue = normalizedFormat;
    return result;
  }

  /**
   * Sanitizes command-line arguments to prevent injection
   */
  static sanitizeCommandArgument(arg: string): string {
    if (!arg || typeof arg !== 'string') {
      return '';
    }

    // Remove or escape dangerous characters
    let sanitized = arg
      .replace(/[\$`;"'|&<>]/g, '') // Remove shell metacharacters
      .replace(/\s+/g, ' ')         // Normalize whitespace
      .trim();

    // Escape remaining special characters for shell safety
    sanitized = sanitized.replace(/([\\"])/g, '\\$1');

    return sanitized;
  }

  /**
   * Validates file extension against appropriate whitelist
   */
  static validateFileExtension(extension: string, category: 'audio' | 'image' | 'text' | 'custom', customList?: string[]): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: []
    };

    if (!extension || typeof extension !== 'string') {
      result.isValid = false;
      result.errors.push('File extension must be specified');
      return result;
    }

    const normalizedExt = extension.toLowerCase();
    if (!normalizedExt.startsWith('.')) {
      result.errors.push('File extension must start with a dot');
      result.isValid = false;
      return result;
    }

    let allowedExtensions: string[] = [];

    switch (category) {
      case 'audio':
        allowedExtensions = this.ALLOWED_AUDIO_EXTENSIONS;
        break;
      case 'image':
        allowedExtensions = this.ALLOWED_IMAGE_EXTENSIONS;
        break;
      case 'text':
        allowedExtensions = this.ALLOWED_TEXT_EXTENSIONS;
        break;
      case 'custom':
        allowedExtensions = customList || [];
        break;
    }

    if (!allowedExtensions.includes(normalizedExt)) {
      result.isValid = false;
      result.errors.push(`File extension '${extension}' is not allowed for ${category} files`);
    }

    result.sanitizedValue = normalizedExt;
    return result;
  }

  /**
   * Detects various security threats in input strings
   */
  private static detectSecurityThreats(input: string, result: ValidationResult): void {
    const threats = [
      { patterns: this.COMMAND_INJECTION_PATTERNS, type: 'Command injection' },
      { patterns: this.PATH_TRAVERSAL_PATTERNS, type: 'Path traversal' },
      { patterns: this.SCRIPT_INJECTION_PATTERNS, type: 'Script injection' },
      { patterns: this.SQL_INJECTION_PATTERNS, type: 'SQL injection' }
    ];

    for (const threat of threats) {
      const detected = threat.patterns.some(pattern => pattern.test(input));
      if (detected) {
        result.isValid = false;
        result.errors.push(`Potential ${threat.type} detected`);
      }
    }
  }

  /**
   * Comprehensive input sanitization for safe file operations
   */
  static sanitizeForFileOperation(input: string, maxLength: number = 255): string {
    if (!input || typeof input !== 'string') {
      return '';
    }

    let sanitized = input
      .trim()                                    // Remove leading/trailing whitespace
      .replace(this.FORBIDDEN_FILENAME_CHARS, '') // Remove forbidden characters
      .replace(/\s+/g, '_')                      // Replace spaces with underscores
      .replace(/[^\w\-_.]/g, '')                 // Keep only alphanumeric, dash, underscore, dot
      .substring(0, maxLength);                  // Enforce length limit

    // Ensure it doesn't start/end with dots or underscores
    sanitized = sanitized.replace(/^[._]+|[._]+$/g, '');

    // Ensure it's not empty after sanitization
    if (!sanitized) {
      sanitized = 'unnamed';
    }

    return sanitized;
  }

  /**
   * Validates network-related inputs (URLs, ports, etc.)
   */
  static validateNetworkInput(input: string, type: 'url' | 'port' | 'ip'): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: []
    };

    if (!input || typeof input !== 'string') {
      result.isValid = false;
      result.errors.push(`${type} must be a non-empty string`);
      return result;
    }

    switch (type) {
      case 'url':
        try {
          const url = new URL(input);
          // Only allow HTTP/HTTPS protocols for safety
          if (!['http:', 'https:'].includes(url.protocol)) {
            result.isValid = false;
            result.errors.push('Only HTTP and HTTPS protocols are allowed');
          }
          result.sanitizedValue = url.toString();
        } catch (error) {
          result.isValid = false;
          result.errors.push('Invalid URL format');
        }
        break;

      case 'port':
        const port = parseInt(input, 10);
        if (isNaN(port) || port < 1 || port > 65535) {
          result.isValid = false;
          result.errors.push('Port must be a number between 1 and 65535');
        }
        result.sanitizedValue = port.toString();
        break;

      case 'ip':
        // Basic IP validation (IPv4)
        const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
        if (!ipPattern.test(input)) {
          result.isValid = false;
          result.errors.push('Invalid IP address format');
        } else {
          const parts = input.split('.');
          if (parts.some(part => parseInt(part, 10) > 255)) {
            result.isValid = false;
            result.errors.push('Invalid IP address range');
          }
        }
        result.sanitizedValue = input;
        break;
    }

    return result;
  }

  /**
   * Validates and sanitizes metadata inputs
   */
  static validateMetadata(metadata: Record<string, any>): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: []
    };

    const sanitizedMetadata: Record<string, string> = {};

    for (const [key, value] of Object.entries(metadata)) {
      // Validate key
      const keyValidation = this.validateTextInput(key, {
        maxLength: 50,
        forbiddenPatterns: this.COMMAND_INJECTION_PATTERNS
      });

      if (!keyValidation.isValid) {
        result.isValid = false;
        result.errors.push(`Invalid metadata key '${key}': ${keyValidation.errors.join(', ')}`);
        continue;
      }

      // Validate and sanitize value
      const valueStr = String(value);
      const valueValidation = this.validateTextInput(valueStr, {
        maxLength: 1000,
        forbiddenPatterns: [
          ...this.COMMAND_INJECTION_PATTERNS,
          ...this.SCRIPT_INJECTION_PATTERNS
        ]
      });

      if (!valueValidation.isValid) {
        result.warnings.push(`Metadata value for '${key}' contains suspicious content`);
      }

      sanitizedMetadata[keyValidation.sanitizedValue || key] = valueValidation.sanitizedValue || '';
    }

    result.sanitizedValue = JSON.stringify(sanitizedMetadata);
    return result;
  }
}

/**
 * Specialized validator for music downloader inputs
 */
export class MusicDownloaderValidator extends SecurityValidator {
  /**
   * Validates download options comprehensively
   */
  static validateDownloadOptions(options: {
    query?: string;
    outputDir?: string;
    format?: string;
    quality?: string;
    includeArtwork?: boolean;
    overwrite?: boolean;
  }): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: []
    };

    // Validate query
    if (options.query) {
      const queryResult = this.validateAudioQuery(options.query);
      if (!queryResult.isValid) {
        result.isValid = false;
        result.errors.push(...queryResult.errors.map(e => `Query: ${e}`));
      }
      result.warnings.push(...queryResult.warnings.map(w => `Query: ${w}`));
    }

    // Validate output directory
    if (options.outputDir) {
      const pathResult = this.validateFilePath(options.outputDir, {
        allowAbsolute: true,
        allowRelative: true,
        maxLength: 260  // Windows MAX_PATH
      });
      if (!pathResult.isValid) {
        result.isValid = false;
        result.errors.push(...pathResult.errors.map(e => `Output directory: ${e}`));
      }
    }

    // Validate format
    if (options.format) {
      const formatResult = this.validateAudioFormat(options.format);
      if (!formatResult.isValid) {
        result.isValid = false;
        result.errors.push(...formatResult.errors.map(e => `Format: ${e}`));
      }
    }

    // Validate quality setting
    if (options.quality) {
      const allowedQualities = ['best', 'worst', 'bestaudio', 'worstaudio'];
      if (!allowedQualities.includes(options.quality.toLowerCase())) {
        // Check if it's a specific format like "mp3" or bitrate like "128k"
        const qualityPattern = /^(\d+k?|mp3|wav|flac|m4a|aac|ogg)$/i;
        if (!qualityPattern.test(options.quality)) {
          result.warnings.push(`Quality: Unusual quality setting '${options.quality}'`);
        }
      }
    }

    return result;
  }
}

// Export utility functions for common validation tasks
export const ValidationUtils = {
  /**
   * Quick validation for common use cases
   */
  isValidFilename: (filename: string): boolean => {
    const result = SecurityValidator.validateFilePath(filename);
    return result.isValid;
  },

  isValidAudioQuery: (query: string): boolean => {
    const result = SecurityValidator.validateAudioQuery(query);
    return result.isValid;
  },

  sanitizeFilename: (filename: string): string => {
    return SecurityValidator.sanitizeForFileOperation(filename);
  },

  sanitizeCommandArg: (arg: string): string => {
    return SecurityValidator.sanitizeCommandArgument(arg);
  }
};
