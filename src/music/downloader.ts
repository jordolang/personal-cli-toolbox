import { promises as fs } from 'fs';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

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

// Input validation utilities
export class InputValidator {
  private static readonly FORBIDDEN_CHARS = /[<>:"|?*\x00-\x1f]/g;
  private static readonly MAX_FILENAME_LENGTH = 255;
  private static readonly MAX_QUERY_LENGTH = 500;

  static validateSongQuery(query: string): void {
    if (!query || typeof query !== 'string') {
      throw new ValidationError('Song query must be a non-empty string', 
        'Provide a song title and artist (e.g., "The Beatles Hey Jude")');
    }

    if (query.trim().length === 0) {
      throw new ValidationError('Song query cannot be empty', 
        'Provide a song title and artist (e.g., "Queen Bohemian Rhapsody")');
    }

    if (query.length > this.MAX_QUERY_LENGTH) {
      throw new ValidationError(`Song query too long (max ${this.MAX_QUERY_LENGTH} characters)`, 
        'Shorten your search query');
    }

    // Check for potentially malicious patterns
    const suspiciousPatterns = [
      /(\$\(.*\))/,           // Command substitution
      /(`;|&&|\|\|)/,         // Command chaining
      /(\.\.\/)/,             // Directory traversal
      /(<script|javascript:)/ // Script injection
    ];

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(query)) {
        throw new ValidationError('Song query contains invalid characters', 
          'Remove special characters and provide only the song title and artist');
      }
    }
  }

  static validateOutputPath(outputPath: string): void {
    if (!outputPath || typeof outputPath !== 'string') {
      throw new ValidationError('Output path must be a valid string');
    }

    // Check for forbidden characters
    if (this.FORBIDDEN_CHARS.test(outputPath)) {
      throw new ValidationError('Output path contains invalid characters', 
        'Use only standard characters in file paths');
    }

    // Check length
    if (path.basename(outputPath).length > this.MAX_FILENAME_LENGTH) {
      throw new ValidationError(`Filename too long (max ${this.MAX_FILENAME_LENGTH} characters)`, 
        'Use a shorter filename');
    }

    // Check for directory traversal
    const normalized = path.normalize(outputPath);
    if (normalized.includes('..')) {
      throw new ValidationError('Output path cannot contain parent directory references', 
        'Use absolute paths or paths within the current directory');
    }
  }

  static validateAudioFormat(format: string): void {
    const supportedFormats = ['mp3', 'wav', 'flac', 'm4a', 'ogg'];
    
    if (!format || typeof format !== 'string') {
      throw new ValidationError('Audio format must be specified', 
        `Supported formats: ${supportedFormats.join(', ')}`);
    }

    if (!supportedFormats.includes(format.toLowerCase())) {
      throw new ValidationError(`Unsupported audio format: ${format}`, 
        `Supported formats: ${supportedFormats.join(', ')}`);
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
    InputValidator.validateSongQuery(options.query);
    
    if (options.outputDir) {
      InputValidator.validateOutputPath(options.outputDir);
    }
    
    if (options.format) {
      InputValidator.validateAudioFormat(options.format);
    }
  }

  private async executeDownload(options: DownloadOptions, outputDir: string): Promise<DownloadResult> {
    const format = options.format || 'mp3';
    const quality = options.quality || 'best';
    
    // Create safe filename from query
    const safeFilename = options.query
      .replace(InputValidator['FORBIDDEN_CHARS'], '')
      .replace(/\s+/g, '_')
      .substring(0, 100);
    
    const outputPath = await FileSystemUtils.getUniqueFileName(
      path.join(outputDir, safeFilename),
      format
    );

    // Build yt-dlp command
    const command = [
      'yt-dlp',
      '--extract-flat',
      '--no-playlist',
      `--format=${quality}`,
      `--output=${outputPath}`,
      '--add-metadata',
      options.includeArtwork !== false ? '--embed-thumbnail' : '',
      `ytsearch:"${options.query}"`
    ].filter(Boolean);

    try {
      const { stderr } = await execAsync(command.join(' '));
      
      if (stderr && !stderr.includes('WARNING')) {
        throw new NetworkError(`Download failed: ${stderr}`);
      }

      // Verify file was created
      if (!(await FileSystemUtils.checkFileExists(outputPath))) {
        throw new MusicDownloaderError('Download completed but file was not created', 
          'FILE_NOT_CREATED', 'Check disk space and permissions');
      }

      // Extract metadata (simplified)
      const metadata = await this.extractMetadata(outputPath);

      return {
        success: true,
        filePath: outputPath,
        metadata: metadata as any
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
      
      switch (arg) {
        case '--output':
        case '-o':
          options.outputDir = args[++i] || '';
          break;
        case '--format':
        case '-f':
          options.format = args[++i] || 'mp3';
          break;
        case '--quality':
        case '-q':
          options.quality = args[++i] || 'best';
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
          if (!options.query) {
            options.query = arg || '';
          } else {
            options.query += ' ' + arg;
          }
          break;
      }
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
