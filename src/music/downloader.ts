import { promises as fs } from 'fs';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { SecurityValidator, MusicDownloaderValidator, ValidationUtils, ValidationResult } from '../core/security/validator';

const execAsync = promisify(exec);

// Logging utility
export class Logger {
  private static instance: Logger;
  private logFile: string;

  private constructor() {
    this.logFile = path.join(process.cwd(), 'music-downloader.log');
  }

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  async log(level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR', message: string, error?: Error): Promise<void> {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${level}: ${message}${error ? `\n  Error: ${error.message}\n  Stack: ${error.stack}` : ''}`;
    
    try {
      await fs.appendFile(this.logFile, logEntry + '\n');
    } catch (writeError) {
      console.error('Failed to write to log file:', writeError);
    }
    
    // Also log to console based on level
    const colorMap = {
      DEBUG: '\x1b[36m', // Cyan
      INFO: '\x1b[32m',  // Green
      WARN: '\x1b[33m',  // Yellow
      ERROR: '\x1b[31m'  // Red
    };
    
    console.log(`${colorMap[level]}${logEntry}\x1b[0m`);
  }

  async debug(message: string): Promise<void> {
    await this.log('DEBUG', message);
  }

  async info(message: string): Promise<void> {
    await this.log('INFO', message);
  }

  async warn(message: string, error?: Error): Promise<void> {
    await this.log('WARN', message, error);
  }

  async error(message: string, error?: Error): Promise<void> {
    await this.log('ERROR', message, error);
  }
}

// Custom error classes
export class MusicDownloaderError extends Error {
  constructor(
    message: string,
    public code: string,
    public suggestion?: string,
    public cause?: Error
  ) {
    super(message);
    this.name = 'MusicDownloaderError';
  }
}

export class ValidationError extends MusicDownloaderError {
  constructor(message: string, suggestion?: string) {
    super(message, 'VALIDATION_ERROR', suggestion);
    this.name = 'ValidationError';
  }
}

export class DependencyError extends MusicDownloaderError {
  constructor(dependency: string, suggestion?: string) {
    super(`Missing dependency: ${dependency}`, 'DEPENDENCY_ERROR', suggestion);
    this.name = 'DependencyError';
  }
}

export class PermissionError extends MusicDownloaderError {
  constructor(path: string, operation: string) {
    super(`Permission denied: Cannot ${operation} ${path}`, 'PERMISSION_ERROR', 
          'Check file/directory permissions or run with appropriate privileges');
    this.name = 'PermissionError';
  }
}

export class NetworkError extends MusicDownloaderError {
  constructor(message: string, suggestion?: string) {
    super(message, 'NETWORK_ERROR', suggestion || 'Check your internet connection and try again');
    this.name = 'NetworkError';
  }
}

// Enhanced input validation utilities with comprehensive security
export class InputValidator {
  private static readonly FORBIDDEN_CHARS = /[\u003c\u003e:\"|?*\\x00-\\x1f]/g;
  private static readonly MAX_FILENAME_LENGTH = 255;
  private static readonly MAX_QUERY_LENGTH = 500;

  /**
   * Validates song query with comprehensive security checks
   */
  static validateSongQuery(query: string): void {
    const result = SecurityValidator.validateAudioQuery(query);
    
    if (!result.isValid) {
      const errorMessage = result.errors.join('; ');
      throw new ValidationError(
        `Invalid song query: ${errorMessage}`,
        'Provide a clean song title and artist (e.g., "The Beatles Hey Jude")'
      );
    }

    // Log warnings if any
    if (result.warnings.length > 0) {
      Logger.getInstance().warn(`Song query warnings: ${result.warnings.join('; ')}`);
    }
  }

  /**
   * Validates output path with enhanced security checks
   */
  static validateOutputPath(outputPath: string): void {
    const result = SecurityValidator.validateFilePath(outputPath, {
      allowAbsolute: true,
      allowRelative: true,
      maxLength: 260, // Windows MAX_PATH
      allowedExtensions: ['.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg', '.wma']
    });

    if (!result.isValid) {
      const errorMessage = result.errors.join('; ');
      throw new ValidationError(
        `Invalid output path: ${errorMessage}`,
        'Use a valid file path within allowed directories'
      );
    }

    // Log warnings if any
    if (result.warnings.length > 0) {
      Logger.getInstance().warn(`Output path warnings: ${result.warnings.join('; ')}`);
    }
  }

  /**
   * Validates audio format with whitelist checking
   */
  static validateAudioFormat(format: string): void {
    const result = SecurityValidator.validateAudioFormat(format);
    
    if (!result.isValid) {
      const errorMessage = result.errors.join('; ');
      throw new ValidationError(
        `Invalid audio format: ${errorMessage}`,
        'Use a supported audio format (mp3, wav, flac, m4a, aac, ogg, wma)'
      );
    }
  }

  /**
   * Comprehensive validation of all download options
   */
  static validateDownloadOptions(options: DownloadOptions): ValidationResult {
    return MusicDownloaderValidator.validateDownloadOptions(options);
  }

  /**
   * Sanitizes user input for safe file operations
   */
  static sanitizeForFilename(input: string): string {
    return ValidationUtils.sanitizeFilename(input);
  }

  /**
   * Sanitizes command-line arguments
   */
  static sanitizeCommandArgument(arg: string): string {
    return ValidationUtils.sanitizeCommandArg(arg);
  }

  /**
   * Validates and sanitizes metadata inputs
   */
  static validateMetadata(metadata: Record<string, any>): Record<string, string> {
    const result = SecurityValidator.validateMetadata(metadata);
    
    if (!result.isValid) {
      Logger.getInstance().warn(`Metadata validation issues: ${result.errors.join('; ')}`);
    }

    if (result.warnings.length > 0) {
      Logger.getInstance().warn(`Metadata warnings: ${result.warnings.join('; ')}`);
    }

    try {
      const parsed = JSON.parse(result.sanitizedValue || '{}');
      return parsed as Record<string, string>;
    } catch {
      return {};
    }
  }

  /**
   * Path traversal prevention - normalizes and validates paths
   */
  static preventPathTraversal(inputPath: string, baseDir?: string): string {
    const result = SecurityValidator.validateFilePath(inputPath, {
      allowAbsolute: true,
      allowRelative: true,
      ...(baseDir && { baseDirectory: baseDir })
    });

    if (!result.isValid) {
      throw new ValidationError(
        `Unsafe path detected: ${result.errors.join('; ')}`,
        'Use paths within the allowed directory structure'
      );
    }

    return result.sanitizedValue || inputPath;
  }

  /**
   * Command injection prevention for external command execution
   */
  static preventCommandInjection(command: string): string {
    return ValidationUtils.sanitizeCommandArg(command);
  }

  /**
   * Input length validation with configurable limits
   */
  static validateInputLength(input: string, fieldName: string, minLength: number = 1, maxLength: number = 500): void {
    if (!input || typeof input !== 'string') {
      throw new ValidationError(`${fieldName} must be a non-empty string`);
    }

    const trimmed = input.trim();
    
    if (trimmed.length < minLength) {
      throw new ValidationError(
        `${fieldName} too short (minimum ${minLength} characters)`,
        `Provide at least ${minLength} characters for ${fieldName.toLowerCase()}`
      );
    }

    if (trimmed.length > maxLength) {
      throw new ValidationError(
        `${fieldName} too long (maximum ${maxLength} characters)`,
        `Shorten ${fieldName.toLowerCase()} to ${maxLength} characters or less`
      );
    }
  }

  /**
   * Character restriction validation
   */
  static validateCharacterRestrictions(input: string, fieldName: string, allowedPattern?: RegExp): void {
    const result = SecurityValidator.validateTextInput(input, {
      ...(allowedPattern && { allowedChars: allowedPattern }),
      forbiddenPatterns: [
        /[\u0000\x1f\u007f\u009f]/, // Control characters
        /\x3cscript[\x3e]*\x3e/gi,      // Script tags
        /javascript:/gi,        // JavaScript protocol
        /vbscript:/gi          // VBScript protocol
      ]
    });

    if (!result.isValid) {
      throw new ValidationError(
        `${fieldName} contains invalid characters: ${result.errors.join('; ')}`,
        `Use only standard alphanumeric characters and basic punctuation in ${fieldName.toLowerCase()}`
      );
    }
  }
}

// Dependency checker
export class DependencyChecker {
  private static logger = Logger.getInstance();

  static async checkPythonDependency(): Promise<void> {
    try {
      await execAsync('python --version');
      await this.logger.debug('Python dependency check passed');
    } catch (error) {
      try {
        await execAsync('python3 --version');
        await this.logger.debug('Python3 dependency check passed');
      } catch (python3Error) {
        await this.logger.error('Python dependency check failed', error as Error);
        throw new DependencyError('Python', 
          'Install Python from https://python.org or use your package manager');
      }
    }
  }

  static async checkYoutubeDlDependency(): Promise<void> {
    try {
      await execAsync('yt-dlp --version');
      await this.logger.debug('yt-dlp dependency check passed');
    } catch (error) {
      try {
        await execAsync('youtube-dl --version');
        await this.logger.debug('youtube-dl dependency check passed');
      } catch (ytdlError) {
        await this.logger.error('YouTube downloader dependency check failed', error as Error);
        throw new DependencyError('yt-dlp or youtube-dl', 
          'Install with: pip install yt-dlp or pip install youtube-dl');
      }
    }
  }

  static async checkFfmpegDependency(): Promise<void> {
    try {
      await execAsync('ffmpeg -version');
      await this.logger.debug('FFmpeg dependency check passed');
    } catch (error) {
      await this.logger.error('FFmpeg dependency check failed', error as Error);
      throw new DependencyError('FFmpeg', 
        'Install FFmpeg from https://ffmpeg.org or use your package manager');
    }
  }

  static async checkAllDependencies(): Promise<void> {
    const checks = [
      this.checkPythonDependency(),
      this.checkYoutubeDlDependency(),
      this.checkFfmpegDependency()
    ];

    try {
      await Promise.all(checks);
      await this.logger.info('All dependencies verified successfully');
    } catch (error) {
      await this.logger.error('Dependency check failed', error as Error);
      throw error;
    }
  }
}

// File system utilities with error handling
export class FileSystemUtils {
  private static logger = Logger.getInstance();

  static async ensureDirectoryExists(dirPath: string): Promise<void> {
    try {
      await fs.access(dirPath);
      await this.logger.debug(`Directory exists: ${dirPath}`);
    } catch (error) {
      try {
        await fs.mkdir(dirPath, { recursive: true });
        await this.logger.info(`Created directory: ${dirPath}`);
      } catch (mkdirError) {
        await this.logger.error(`Failed to create directory: ${dirPath}`, mkdirError as Error);
        throw new PermissionError(dirPath, 'create directory');
      }
    }
  }

  static async checkWritePermission(filePath: string): Promise<void> {
    const dirPath = path.dirname(filePath);
    
    try {
      await fs.access(dirPath, fs.constants.W_OK);
      await this.logger.debug(`Write permission confirmed for: ${dirPath}`);
    } catch (error) {
      await this.logger.error(`No write permission for: ${dirPath}`, error as Error);
      throw new PermissionError(dirPath, 'write to');
    }
  }

  static async checkFileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  static async getUniqueFileName(basePath: string, extension: string): Promise<string> {
    let counter = 1;
    let filePath = `${basePath}.${extension}`;
    
    while (await this.checkFileExists(filePath)) {
      filePath = `${basePath}_${counter}.${extension}`;
      counter++;
    }
    
    return filePath;
  }
}

// Main music downloader interface
export interface DownloadOptions {
  query: string;
  outputDir?: string;
  format?: string;
  quality?: string;
  includeArtwork?: boolean;
  overwrite?: boolean;
}

export interface DownloadResult {
  success: boolean;
  filePath?: string;
  error?: string;
  duration?: number;
  metadata?: {
    title: string;
    artist: string;
    album?: string;
    duration?: string;
  };
}

// Music downloader with comprehensive error handling
export class MusicDownloader {
  private logger = Logger.getInstance();
  private defaultOutputDir: string;

  constructor(outputDir?: string) {
    this.defaultOutputDir = outputDir || path.join(process.env['HOME'] || process.cwd(), 'Music');
  }

  async download(options: DownloadOptions): Promise<DownloadResult> {
    const startTime = Date.now();
    
    try {
      await this.logger.info(`Starting download: ${options.query}`);
      
      // Validate inputs
      await this.validateInputs(options);
      
      // Check dependencies
      await DependencyChecker.checkAllDependencies();
      
      // Prepare output directory
      const outputDir = options.outputDir || this.defaultOutputDir;
      await FileSystemUtils.ensureDirectoryExists(outputDir);
      await FileSystemUtils.checkWritePermission(outputDir);
      
      // Execute download
      const result = await this.executeDownload(options, outputDir);
      
      const duration = Date.now() - startTime;
      await this.logger.info(`Download completed in ${duration}ms: ${result.filePath}`);
      
      return {
        ...result,
        duration
      };
      
    } catch (error) {
      const duration = Date.now() - startTime;
      await this.logger.error(`Download failed after ${duration}ms`, error as Error);
      
      return {
        success: false,
        error: this.formatErrorMessage(error as Error),
        duration
      };
    }
  }

  private async validateInputs(options: DownloadOptions): Promise<void> {
    // Comprehensive validation using the enhanced InputValidator
    const validationResult = InputValidator.validateDownloadOptions(options);
    
    if (!validationResult.isValid) {
      throw new ValidationError(
        `Input validation failed: ${validationResult.errors.join('; ')}`,
        'Please correct the input parameters and try again'
      );
    }

    // Log any warnings
    if (validationResult.warnings.length > 0) {
      await this.logger.warn(`Input validation warnings: ${validationResult.warnings.join('; ')}`);
    }

    // Individual validations for specific requirements
    InputValidator.validateSongQuery(options.query);
    
    if (options.outputDir) {
      // Apply path traversal prevention
      const safePath = InputValidator.preventPathTraversal(options.outputDir);
      await this.logger.debug(`Validated output directory: ${safePath}`);
    }
    
    if (options.format) {
      InputValidator.validateAudioFormat(options.format);
    }

    // Additional length and character restrictions
    InputValidator.validateInputLength(options.query, 'Query', 1, 500);
    
    if (options.quality) {
      InputValidator.validateInputLength(options.quality, 'Quality', 1, 20);
      InputValidator.validateCharacterRestrictions(options.quality, 'Quality', /^[a-zA-Z0-9k]+$/);
    }
  }

  private async executeDownload(options: DownloadOptions, outputDir: string): Promise<DownloadResult> {
    const format = options.format || 'mp3';
    const quality = options.quality || 'best';
    
    // Sanitize all inputs for safe file operations
    const sanitizedQuery = InputValidator.sanitizeForFilename(options.query);
    const sanitizedFormat = InputValidator.sanitizeCommandArgument(format);
    const sanitizedQuality = InputValidator.sanitizeCommandArgument(quality);
    
    await this.logger.debug(`Sanitized inputs - Query: ${sanitizedQuery}, Format: ${sanitizedFormat}, Quality: ${sanitizedQuality}`);
    
    // Create safe filename from sanitized query
    const safeFilename = sanitizedQuery.substring(0, 100) || 'unnamed_track';
    
    // Ensure output directory is safe
    const safeOutputDir = InputValidator.preventPathTraversal(outputDir);
    
    const outputPath = await FileSystemUtils.getUniqueFileName(
      path.join(safeOutputDir, safeFilename),
      sanitizedFormat
    );

    // Validate final output path
    const pathValidation = SecurityValidator.validateFilePath(outputPath, {
      allowAbsolute: true,
      allowRelative: true,
      allowedExtensions: ['.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg', '.wma'],
      baseDirectory: safeOutputDir
    });

    if (!pathValidation.isValid) {
      throw new ValidationError(
        `Final output path validation failed: ${pathValidation.errors.join('; ')}`,
        'Unable to create safe output path'
      );
    }

    // Sanitize search term for command injection prevention
    const safeSearchTerm = InputValidator.preventCommandInjection(options.query);
    
    // Build yt-dlp command with sanitized inputs
    const command = [
      'yt-dlp',
      '--extract-flat',
      '--no-playlist',
      `--format=${sanitizedQuality}`,
      `--output=${pathValidation.sanitizedValue}`,
      '--add-metadata',
      options.includeArtwork !== false ? '--embed-thumbnail' : '',
      `ytsearch:"${safeSearchTerm}"`
    ].filter(Boolean);

    try {
      // Log the command for debugging (with sensitive data sanitized)
      await this.logger.debug(`Executing command: ${command.join(' ')}`);
      
      const { stderr } = await execAsync(command.join(' '));
      
      if (stderr && !stderr.includes('WARNING')) {
        throw new NetworkError(`Download failed: ${stderr}`);
      }

      // Use the validated output path
      const finalOutputPath = pathValidation.sanitizedValue || outputPath;

      // Verify file was created
      if (!(await FileSystemUtils.checkFileExists(finalOutputPath))) {
        throw new MusicDownloaderError('Download completed but file was not created', 
          'FILE_NOT_CREATED', 'Check disk space and permissions');
      }

      // Extract and validate metadata
      const rawMetadata = await this.extractMetadata(finalOutputPath);
      const sanitizedMetadata = InputValidator.validateMetadata(rawMetadata || {});

      return {
        success: true,
        filePath: finalOutputPath,
        metadata: {
          title: sanitizedMetadata['title'] || 'Unknown',
          artist: sanitizedMetadata['artist'] || 'Unknown',
          album: sanitizedMetadata['album'] || undefined,
          duration: sanitizedMetadata['duration'] || undefined
        }
      };

    } catch (error) {
      if (error instanceof MusicDownloaderError) {
        throw error;
      }
      
      if ((error as any).code === 'ENOENT') {
        throw new DependencyError('yt-dlp', 'Install with: pip install yt-dlp');
      }
      
      throw new NetworkError(`Download failed: ${(error as Error).message}`);
    }
  }

  private async extractMetadata(filePath: string): Promise<DownloadResult['metadata']> {
    try {
      const filename = path.basename(filePath, path.extname(filePath));
      const parts = filename.split('_');
      
      return {
        title: parts.slice(1).join(' ') || 'Unknown',
        artist: parts[0] || 'Unknown'
      };
    } catch (error) {
      await this.logger.warn('Failed to extract metadata', error as Error);
      return {
        title: 'Unknown',
        artist: 'Unknown'
      };
    }
  }

  private formatErrorMessage(error: Error): string {
    if (error instanceof MusicDownloaderError) {
      let message = `${error.message}`;
      if (error.suggestion) {
        message += `\n💡 Suggestion: ${error.suggestion}`;
      }
      return message;
    }

    return `Unexpected error: ${error.message}`;
  }
}

// CLI interface with error handling
export class MusicDownloaderCLI {
  private downloader: MusicDownloader;
  private logger = Logger.getInstance();

  constructor() {
    this.downloader = new MusicDownloader();
  }

  async run(args: string[]): Promise<void> {
    try {
      if (args.length === 0) {
        this.showHelp();
        return;
      }

      const options = this.parseArguments(args);
      
      console.log(`🎵 Downloading: ${options.query}`);
      console.log(`📁 Output directory: ${options.outputDir || '~/Music'}`);
      
      const result = await this.downloader.download(options);
      
      if (result.success) {
        console.log(`✅ Download completed!`);
        console.log(`📄 File: ${result.filePath}`);
        if (result.metadata) {
          console.log(`🎤 Artist: ${result.metadata.artist}`);
          console.log(`🎵 Title: ${result.metadata.title}`);
        }
        console.log(`⏱️  Duration: ${result.duration}ms`);
      } else {
        console.error(`❌ Download failed:`);
        console.error(result.error);
        process.exit(1);
      }

    } catch (error) {
      await this.logger.error('CLI execution failed', error as Error);
      console.error(`❌ Error: ${(error as Error).message}`);
      process.exit(1);
    }
  }

  private parseArguments(args: string[]): DownloadOptions {
    const options: DownloadOptions = {
      query: '',
      format: 'mp3',
      quality: 'best',
      includeArtwork: true,
      overwrite: false
    };

    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      
      // Sanitize argument to prevent injection
      const sanitizedArg = arg ? InputValidator.sanitizeCommandArgument(arg) : '';
      
      switch (sanitizedArg) {
        case '--output':
        case '-o':
          const outputValue = args[++i];
          if (outputValue) {
            // Validate and sanitize output directory
            try {
              options.outputDir = InputValidator.preventPathTraversal(outputValue);
            } catch (error) {
              throw new ValidationError(
                `Invalid output directory: ${outputValue}`,
                'Use a valid directory path without traversal patterns'
              );
            }
          }
          break;
        case '--format':
        case '-f':
          const formatValue = args[++i];
          if (formatValue) {
            const sanitizedFormat = InputValidator.sanitizeCommandArgument(formatValue);
            try {
              InputValidator.validateAudioFormat(sanitizedFormat);
              options.format = sanitizedFormat;
            } catch (error) {
              throw new ValidationError(
                `Invalid format: ${formatValue}`,
                'Use a supported audio format (mp3, wav, flac, m4a, aac, ogg, wma)'
              );
            }
          }
          break;
        case '--quality':
        case '-q':
          const qualityValue = args[++i];
          if (qualityValue) {
            const sanitizedQuality = InputValidator.sanitizeCommandArgument(qualityValue);
            InputValidator.validateInputLength(sanitizedQuality, 'Quality', 1, 20);
            options.quality = sanitizedQuality;
          }
          break;
        case '--no-artwork':
          options.includeArtwork = false;
          break;
        case '--overwrite':
          options.overwrite = true;
          break;
        case '--help':
        case '-h':
          this.showHelp();
          process.exit(0);
          break;
        default:
          // Build query from remaining arguments, with sanitization
          const cleanArg = arg ? InputValidator.sanitizeCommandArgument(arg) : '';
          if (!options.query) {
            options.query = cleanArg;
          } else {
            options.query += ' ' + cleanArg;
          }
          break;
      }
    }

    // Final validation of the complete query
    if (options.query) {
      InputValidator.validateInputLength(options.query, 'Query', 1, 500);
    }

    return options;
  }

  private showHelp(): void {
    console.log(`
🎵 Music Downloader CLI

Usage: download_music [options] <query>

Arguments:
  <query>              Song and artist to search for

Options:
  -o, --output <dir>   Output directory (default: ~/Music)
  -f, --format <fmt>   Audio format: mp3, wav, flac, m4a, ogg (default: mp3)
  -q, --quality <q>    Quality: best, worst, or specific format (default: best)
  --no-artwork         Skip embedding artwork
  --overwrite          Overwrite existing files
  -h, --help           Show this help message

Examples:
  download_music "The Beatles Hey Jude"
  download_music -f flac -o ~/Downloads "Queen Bohemian Rhapsody"
  download_music --quality worst --no-artwork "Taylor Swift Shake It Off"

Dependencies:
  - Python (python or python3)
  - yt-dlp or youtube-dl
  - FFmpeg

For more information, see the log file: music-downloader.log
    `);
  }
}
