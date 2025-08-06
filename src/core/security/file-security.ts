import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import * as crypto from 'crypto';
import { promisify } from 'util';

/**
 * Comprehensive File Security Utilities
 * 
 * Provides secure file operations with:
 * - Path canonicalization to prevent directory traversal
 * - File permission checks before read/write operations
 * - Safe temporary file handling with proper cleanup
 * - File size limits for uploads/downloads
 * - MIME type validation for file operations
 * - Secure random names for temporary files
 * - Proper error handling without exposing system paths
 */

// Promisify fs functions for async/await usage
const fsAccess = promisify(fs.access);
const fsStat = promisify(fs.stat);
const fsReadFile = promisify(fs.readFile);
const fsWriteFile = promisify(fs.writeFile);
const fsMkdir = promisify(fs.mkdir);
const fsUnlink = promisify(fs.unlink);
const fsRealpath = promisify(fs.realpath);

export interface FileSecurityOptions {
  maxFileSize?: number;
  allowedMimeTypes?: string[];
  allowedExtensions?: string[];
  baseDirectory?: string;
  allowAbsolutePaths?: boolean;
  createDirectories?: boolean;
}

export interface SecureFileInfo {
  path: string;
  canonicalPath: string;
  size: number;
  mimeType: string;
  extension: string;
  isReadable: boolean;
  isWritable: boolean;
  isExecutable: boolean;
  permissions: string;
  lastModified: Date;
}

export interface TempFileOptions {
  prefix?: string;
  suffix?: string;
  directory?: string;
  mode?: number;
  maxAge?: number;
}

export interface TempFileHandle {
  path: string;
  fd: number;
  cleanup: () => Promise<void>;
}

export class FileSecurityError extends Error {
  public readonly code: string;
  public readonly safeMessage: string;

  constructor(code: string, message: string, safeMessage?: string) {
    super(message);
    this.name = 'FileSecurityError';
    this.code = code;
    this.safeMessage = safeMessage || 'File operation failed due to security restrictions';
  }
}

/**
 * Core File Security Manager
 */
export class FileSecurityManager {
  private static readonly DEFAULT_MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
  private static readonly SECURE_TEMP_DIR_PREFIX = 'secure-temp-';
  private static readonly TEMP_FILE_CLEANUP_REGISTRY = new Map<string, NodeJS.Timeout>();

  // MIME type detection patterns (simplified for security)
  private static readonly MIME_PATTERNS = new Map<RegExp, string>([
    [/^%PDF-/, 'application/pdf'],
    [/^PK\x03\x04/, 'application/zip'],
    [/^PK\x05\x06/, 'application/zip'],
    [/^PK\x07\x08/, 'application/zip'],
    [/^\x89PNG\r\n\x1a\n/, 'image/png'],
    [/^GIF8[79]a/, 'image/gif'],
    [/^\xff\xd8\xff/, 'image/jpeg'],
    [/^RIFF....WEBP/, 'image/webp'],
    [/^BM/, 'image/bmp'],
    [/^ID3/, 'audio/mpeg'],
    [/^\xff\xfb/, 'audio/mpeg'],
    [/^\xff\xf3/, 'audio/mpeg'],
    [/^\xff\xf2/, 'audio/mpeg'],
    [/^OggS/, 'audio/ogg'],
    [/^fLaC/, 'audio/flac'],
    [/^RIFF....WAVE/, 'audio/wav'],
    [/^{"/, 'application/json'],
    [/^\s*<\?xml/, 'application/xml'],
    [/^\s*<!DOCTYPE html/, 'text/html'],
    [/^\s*<html/, 'text/html'],
  ]);

  private static readonly DANGEROUS_EXTENSIONS = new Set([
    '.exe', '.bat', '.cmd', '.com', '.scr', '.pif', '.msi', '.dll',
    '.sh', '.bash', '.zsh', '.fish', '.ps1', '.psm1', '.psd1',
    '.py', '.pyw', '.rb', '.pl', '.php', '.jsp', '.asp', '.aspx',
    '.js', '.jse', '.vbs', '.vbe', '.ws', '.wsf', '.wsh',
    '.jar', '.app', '.deb', '.rpm', '.dmg', '.pkg'
  ]);

  /**
   * Canonicalizes a file path to prevent directory traversal attacks
   */
  static async canonicalizePath(inputPath: string, baseDirectory?: string): Promise<string> {
    try {
      if (!inputPath || typeof inputPath !== 'string') {
        throw new FileSecurityError('INVALID_PATH', 'Path must be a non-empty string');
      }

      // Remove null bytes and control characters
      const cleanPath = inputPath.replace(/[\x00-\x1f\x7f]/g, '');
      
      // Resolve the path to its canonical form
      let canonicalPath: string;
      
      try {
        // First normalize the path
        const normalizedPath = path.normalize(cleanPath);
        
        // Check if path exists and get its real path
        if (fs.existsSync(normalizedPath)) {
          canonicalPath = await fsRealpath(normalizedPath);
        } else {
          // For non-existent paths, resolve against current directory
          canonicalPath = path.resolve(normalizedPath);
        }
      } catch (error) {
        // If realpath fails, fall back to resolve
        canonicalPath = path.resolve(cleanPath);
      }

      // If base directory is specified, ensure path is within it
      if (baseDirectory) {
        const canonicalBase = await this.canonicalizePath(baseDirectory);
        if (!canonicalPath.startsWith(canonicalBase + path.sep) && canonicalPath !== canonicalBase) {
          throw new FileSecurityError(
            'PATH_TRAVERSAL',
            `Path "${canonicalPath}" is outside base directory "${canonicalBase}"`,
            'Access denied: path is outside allowed directory'
          );
        }
      }

      // Additional security checks
      if (canonicalPath.includes('..')) {
        throw new FileSecurityError(
          'PATH_TRAVERSAL',
          'Resolved path contains directory traversal patterns',
          'Invalid path specified'
        );
      }

      return canonicalPath;
    } catch (error) {
      if (error instanceof FileSecurityError) {
        throw error;
      }
      throw new FileSecurityError(
        'PATH_RESOLUTION_FAILED',
        `Failed to resolve path: ${error}`,
        'Invalid path specified'
      );
    }
  }

  /**
   * Checks file permissions before operations
   */
  static async checkFilePermissions(filePath: string): Promise<{
    readable: boolean;
    writable: boolean;
    executable: boolean;
    exists: boolean;
  }> {
    try {
      const canonicalPath = await this.canonicalizePath(filePath);
      
      const permissions = {
        readable: false,
        writable: false,
        executable: false,
        exists: false
      };

      try {
        await fsAccess(canonicalPath, fs.constants.F_OK);
        permissions.exists = true;
      } catch {
        return permissions;
      }

      try {
        await fsAccess(canonicalPath, fs.constants.R_OK);
        permissions.readable = true;
      } catch {
        // File exists but is not readable
      }

      try {
        await fsAccess(canonicalPath, fs.constants.W_OK);
        permissions.writable = true;
      } catch {
        // File exists but is not writable
      }

      try {
        await fsAccess(canonicalPath, fs.constants.X_OK);
        permissions.executable = true;
      } catch {
        // File exists but is not executable
      }

      return permissions;
    } catch (error) {
      if (error instanceof FileSecurityError) {
        throw error;
      }
      throw new FileSecurityError(
        'PERMISSION_CHECK_FAILED',
        `Failed to check permissions: ${error}`,
        'Unable to verify file permissions'
      );
    }
  }

  /**
   * Gets comprehensive file information with security checks
   */
  static async getSecureFileInfo(filePath: string, options: FileSecurityOptions = {}): Promise<SecureFileInfo> {
    try {
      const canonicalPath = await this.canonicalizePath(filePath, options.baseDirectory);
      const permissions = await this.checkFilePermissions(canonicalPath);

      if (!permissions.exists) {
        throw new FileSecurityError(
          'FILE_NOT_FOUND',
          `File does not exist: ${canonicalPath}`,
          'Requested file not found'
        );
      }

      const stats = await fsStat(canonicalPath);
      
      if (stats.isDirectory()) {
        throw new FileSecurityError(
          'IS_DIRECTORY',
          `Path is a directory: ${canonicalPath}`,
          'Expected a file, got directory'
        );
      }

      // Check file size limits
      const maxSize = options.maxFileSize || this.DEFAULT_MAX_FILE_SIZE;
      if (stats.size > maxSize) {
        throw new FileSecurityError(
          'FILE_TOO_LARGE',
          `File size ${stats.size} exceeds limit ${maxSize}`,
          'File is too large'
        );
      }

      const extension = path.extname(canonicalPath).toLowerCase();
      
      // Check for dangerous file extensions
      if (this.DANGEROUS_EXTENSIONS.has(extension)) {
        throw new FileSecurityError(
          'DANGEROUS_FILE_TYPE',
          `File has dangerous extension: ${extension}`,
          'File type not allowed'
        );
      }

      // Check allowed extensions
      if (options.allowedExtensions && !options.allowedExtensions.includes(extension)) {
        throw new FileSecurityError(
          'EXTENSION_NOT_ALLOWED',
          `File extension ${extension} not in allowed list`,
          'File type not supported'
        );
      }

      // Detect MIME type
      const mimeType = await this.detectMimeType(canonicalPath);
      
      // Check allowed MIME types
      if (options.allowedMimeTypes && !options.allowedMimeTypes.includes(mimeType)) {
        throw new FileSecurityError(
          'MIME_TYPE_NOT_ALLOWED',
          `MIME type ${mimeType} not in allowed list`,
          'File content type not supported'
        );
      }

      return {
        path: filePath,
        canonicalPath,
        size: stats.size,
        mimeType,
        extension,
        isReadable: permissions.readable,
        isWritable: permissions.writable,
        isExecutable: permissions.executable,
        permissions: stats.mode.toString(8),
        lastModified: stats.mtime
      };
    } catch (error) {
      if (error instanceof FileSecurityError) {
        throw error;
      }
      throw new FileSecurityError(
        'FILE_INFO_FAILED',
        `Failed to get file info: ${error}`,
        'Unable to access file information'
      );
    }
  }

  /**
   * Securely reads a file with all security checks
   */
  static async secureReadFile(filePath: string, options: FileSecurityOptions = {}): Promise<Buffer> {
    try {
      const fileInfo = await this.getSecureFileInfo(filePath, options);
      
      if (!fileInfo.isReadable) {
        throw new FileSecurityError(
          'NO_READ_PERMISSION',
          `No read permission for file: ${fileInfo.canonicalPath}`,
          'Permission denied'
        );
      }

      return await fsReadFile(fileInfo.canonicalPath);
    } catch (error) {
      if (error instanceof FileSecurityError) {
        throw error;
      }
      throw new FileSecurityError(
        'READ_FAILED',
        `Failed to read file: ${error}`,
        'Unable to read file'
      );
    }
  }

  /**
   * Securely writes a file with all security checks
   */
  static async secureWriteFile(
    filePath: string,
    data: string | Buffer,
    options: FileSecurityOptions & { mode?: number } = {}
  ): Promise<void> {
    try {
      const canonicalPath = await this.canonicalizePath(filePath, options.baseDirectory);
      
      // Check if parent directory exists and create if allowed
      const parentDir = path.dirname(canonicalPath);
      const parentPermissions = await this.checkFilePermissions(parentDir);
      
      if (!parentPermissions.exists) {
        if (options.createDirectories) {
          await fsMkdir(parentDir, { recursive: true, mode: 0o755 });
        } else {
          throw new FileSecurityError(
            'PARENT_DIR_NOT_FOUND',
            `Parent directory does not exist: ${parentDir}`,
            'Directory not found'
          );
        }
      }

      // Check if file exists and permissions
      const permissions = await this.checkFilePermissions(canonicalPath);
      if (permissions.exists && !permissions.writable) {
        throw new FileSecurityError(
          'NO_WRITE_PERMISSION',
          `No write permission for file: ${canonicalPath}`,
          'Permission denied'
        );
      }

      // Validate data size
      const dataSize = Buffer.isBuffer(data) ? data.length : Buffer.byteLength(data, 'utf8');
      const maxSize = options.maxFileSize || this.DEFAULT_MAX_FILE_SIZE;
      
      if (dataSize > maxSize) {
        throw new FileSecurityError(
          'DATA_TOO_LARGE',
          `Data size ${dataSize} exceeds limit ${maxSize}`,
          'Data is too large'
        );
      }

      // Check file extension if specified
      const extension = path.extname(canonicalPath).toLowerCase();
      if (this.DANGEROUS_EXTENSIONS.has(extension)) {
        throw new FileSecurityError(
          'DANGEROUS_FILE_TYPE',
          `Cannot write file with dangerous extension: ${extension}`,
          'File type not allowed'
        );
      }

      if (options.allowedExtensions && !options.allowedExtensions.includes(extension)) {
        throw new FileSecurityError(
          'EXTENSION_NOT_ALLOWED',
          `File extension ${extension} not in allowed list`,
          'File type not supported'
        );
      }

      await fsWriteFile(canonicalPath, data, { mode: options.mode || 0o644 });
    } catch (error) {
      if (error instanceof FileSecurityError) {
        throw error;
      }
      throw new FileSecurityError(
        'WRITE_FAILED',
        `Failed to write file: ${error}`,
        'Unable to write file'
      );
    }
  }

  /**
   * Creates a secure temporary file with random name
   */
  static async createSecureTempFile(options: TempFileOptions = {}): Promise<TempFileHandle> {
    try {
      const tempDir = options.directory || os.tmpdir();
      const prefix = options.prefix || 'secure-';
      const suffix = options.suffix || '.tmp';
      
      // Ensure temp directory exists and is secure
      const secureTempDir = await this.ensureSecureTempDirectory(tempDir);
      
      // Generate secure random filename
      const randomName = this.generateSecureRandomName();
      const tempFilePath = path.join(secureTempDir, `${prefix}${randomName}${suffix}`);
      
      // Create the file with secure permissions
      const fd = fs.openSync(tempFilePath, 'w+', options.mode || 0o600);
      
      // Set up automatic cleanup
      const maxAge = options.maxAge || 3600000; // 1 hour default
      const cleanup = async () => {
        try {
          fs.closeSync(fd);
          await fsUnlink(tempFilePath);
          this.TEMP_FILE_CLEANUP_REGISTRY.delete(tempFilePath);
        } catch (error) {
          // Ignore cleanup errors
        }
      };

      // Schedule automatic cleanup
      const timeoutId = setTimeout(cleanup, maxAge);
      this.TEMP_FILE_CLEANUP_REGISTRY.set(tempFilePath, timeoutId);

      return {
        path: tempFilePath,
        fd,
        cleanup
      };
    } catch (error) {
      throw new FileSecurityError(
        'TEMP_FILE_CREATION_FAILED',
        `Failed to create temporary file: ${error}`,
        'Unable to create temporary file'
      );
    }
  }

  /**
   * Cleans up all temporary files created by this manager
   */
  static async cleanupAllTempFiles(): Promise<void> {
    const cleanupPromises: Promise<void>[] = [];
    
    this.TEMP_FILE_CLEANUP_REGISTRY.forEach((timeoutId, filePath) => {
      clearTimeout(timeoutId);
      cleanupPromises.push(
        fsUnlink(filePath).catch(() => {
          // Ignore errors for files that may already be deleted
        })
      );
    });
    
    this.TEMP_FILE_CLEANUP_REGISTRY.clear();
    await Promise.allSettled(cleanupPromises);
  }

  /**
   * Detects MIME type from file content
   */
  private static async detectMimeType(filePath: string): Promise<string> {
    try {
      // Read first 512 bytes for magic number detection
      const fd = fs.openSync(filePath, 'r');
      const buffer = Buffer.alloc(512);
      const bytesRead = fs.readSync(fd, buffer, 0, 512, 0);
      fs.closeSync(fd);

      if (bytesRead === 0) {
        return 'application/octet-stream';
      }

      const header = buffer.subarray(0, bytesRead);
      
      // Check against known patterns
      const patterns = Array.from(this.MIME_PATTERNS.entries());
      for (const [pattern, mimeType] of patterns) {
        if (pattern.test(header.toString('binary'))) {
          return mimeType;
        }
      }

      // Check if it's text by looking for non-printable characters
      const text = header.toString('utf8');
      const nonPrintableChars = text.match(/[\x00-\x08\x0E-\x1F\x7F]/g);
      
      if (!nonPrintableChars || nonPrintableChars.length / text.length < 0.1) {
        return 'text/plain';
      }

      return 'application/octet-stream';
    } catch (error) {
      return 'application/octet-stream';
    }
  }

  /**
   * Ensures a secure temporary directory exists
   */
  private static async ensureSecureTempDirectory(baseDir: string): Promise<string> {
    const secureTempDir = path.join(baseDir, this.SECURE_TEMP_DIR_PREFIX + process.pid);
    
    try {
      await fsMkdir(secureTempDir, { recursive: true, mode: 0o700 });
      return secureTempDir;
    } catch (error) {
      if (fs.existsSync(secureTempDir)) {
        return secureTempDir;
      }
      throw error;
    }
  }

  /**
   * Generates a cryptographically secure random name
   */
  private static generateSecureRandomName(): string {
    const randomBytes = crypto.randomBytes(16);
    return randomBytes.toString('hex');
  }

  /**
   * Validates file upload with comprehensive security checks
   */
  static async validateFileUpload(
    filePath: string,
    options: FileSecurityOptions & {
      allowedMimeTypes?: string[];
      maxFileSize?: number;
      scanForMalware?: boolean;
    }
  ): Promise<SecureFileInfo> {
    try {
      // Get comprehensive file info with all security checks
      const fileInfo = await this.getSecureFileInfo(filePath, options);
      
      // Additional upload-specific validations
      if (fileInfo.size === 0) {
        throw new FileSecurityError(
          'EMPTY_FILE',
          'Uploaded file is empty',
          'File cannot be empty'
        );
      }

      // Check for suspicious file patterns
      if (await this.containsSuspiciousContent(fileInfo.canonicalPath)) {
        throw new FileSecurityError(
          'SUSPICIOUS_CONTENT',
          'File contains suspicious content patterns',
          'File content not allowed'
        );
      }

      return fileInfo;
    } catch (error) {
      if (error instanceof FileSecurityError) {
        throw error;
      }
      throw new FileSecurityError(
        'UPLOAD_VALIDATION_FAILED',
        `File upload validation failed: ${error}`,
        'File validation failed'
      );
    }
  }

  /**
   * Checks for suspicious content patterns in files
   */
  private static async containsSuspiciousContent(filePath: string): Promise<boolean> {
    try {
      // Read first 8KB for content analysis
      const fd = fs.openSync(filePath, 'r');
      const buffer = Buffer.alloc(8192);
      const bytesRead = fs.readSync(fd, buffer, 0, 8192, 0);
      fs.closeSync(fd);

      if (bytesRead === 0) {
        return false;
      }

      const content = buffer.subarray(0, bytesRead).toString('utf8');
      
      // Patterns that might indicate malicious content
      const suspiciousPatterns = [
        /eval\s*\(/gi,
        /exec\s*\(/gi,
        /system\s*\(/gi,
        /shell_exec\s*\(/gi,
        /passthru\s*\(/gi,
        /\$_(?:GET|POST|REQUEST|COOKIE|SESSION)\s*\[/gi,
        /<\s*script\s*[^>]*>/gi,
        /javascript\s*:/gi,
        /vbscript\s*:/gi,
        /data\s*:\s*text\s*\/\s*html/gi,
      ];

      return suspiciousPatterns.some(pattern => pattern.test(content));
    } catch (error) {
      // If we can't read the file for analysis, be conservative
      return false;
    }
  }
}

/**
 * Utility functions for common file security operations
 */
export const FileSecurityUtils = {
  /**
   * Quick path validation
   */
  isPathSafe: async (filePath: string, baseDirectory?: string): Promise<boolean> => {
    try {
      await FileSecurityManager.canonicalizePath(filePath, baseDirectory);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Quick permission check
   */
  canReadFile: async (filePath: string): Promise<boolean> => {
    try {
      const permissions = await FileSecurityManager.checkFilePermissions(filePath);
      return permissions.exists && permissions.readable;
    } catch {
      return false;
    }
  },

  /**
   * Quick write permission check
   */
  canWriteFile: async (filePath: string): Promise<boolean> => {
    try {
      const permissions = await FileSecurityManager.checkFilePermissions(filePath);
      return permissions.writable;
    } catch {
      return false;
    }
  },

  /**
   * Get safe error message for logging
   */
  getSafeErrorMessage: (error: unknown): string => {
    if (error instanceof FileSecurityError) {
      return error.safeMessage;
    }
    return 'File operation failed';
  },

  /**
   * Create a secure filename from user input
   */
  createSecureFilename: (input: string, extension?: string): string => {
    const cleaned = input
      .replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g, '_')
      .replace(/\s+/g, '_')
      .replace(/_{2,}/g, '_')
      .replace(/^_+|_+$/g, '')
      .substring(0, 200); // Limit length

    const baseName = cleaned || 'unnamed';
    const timestamp = Date.now().toString(36);
    const random = crypto.randomBytes(4).toString('hex');
    
    return `${baseName}_${timestamp}_${random}${extension || ''}`;
  }
};
