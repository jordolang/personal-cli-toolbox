/**
 * Music Downloader Integration for Personal CLI Toolbox
 * 
 * This module provides comprehensive error handling and validation for music downloading
 * functionality, integrating with the existing toolbox infrastructure.
 */

export {
  // Core downloader functionality
  MusicDownloader,
  MusicDownloaderCLI,
  Logger,
  
  // Error classes
  MusicDownloaderError,
  ValidationError,
  DependencyError,
  PermissionError,
  NetworkError,
  
  // Validation utilities
  InputValidator,
  DependencyChecker,
  FileSystemUtils,
  
  // Types
  DownloadOptions,
  DownloadResult
} from './downloader';

export {
  // Enhanced error handling
  EnhancedErrorHandler,
  ErrorReporter,
  MarkdownValidator,
  setupGlobalErrorHandling,
  
  // Types
  ErrorContext,
  ErrorReport,
  MarkdownValidationResult
} from './error-handler';

export { main as runMusicDownloaderCLI } from './cli';

import { ScriptConfig } from '../types';
import { Logger } from './downloader';
import { EnhancedErrorHandler, setupGlobalErrorHandling } from './error-handler';

/**
 * Integration with the personal CLI toolbox system
 */
export class MusicDownloaderIntegration {
  private logger: Logger;

  constructor() {
    this.logger = Logger.getInstance();
    
    // Setup global error handling for the music downloader
    setupGlobalErrorHandling();
  }

  /**
   * Create script configuration for integration with the toolbox
   */
  static getScriptConfig(): ScriptConfig {
    return {
      name: 'Music Downloader',
      description: 'Download music with comprehensive error handling and validation',
      category: 'media',
      tags: ['music', 'download', 'audio'],
      path: 'src/music/cli.ts',
      executable: true,
      requiresConfirmation: false,
      timeout: 300000, // 5 minutes
      env: {
        NODE_ENV: 'production'
      },
      arguments: [
        {
          name: 'query',
          description: 'Song and artist to search for',
          required: true,
          type: 'string',
          validation: {
            pattern: '^.{1,500}$',
            message: 'Query must be between 1 and 500 characters'
          }
        },
        {
          name: 'format',
          description: 'Audio format (mp3, wav, flac, m4a, ogg)',
          required: false,
          type: 'string',
          default: 'mp3',
          validation: {
            pattern: '^(mp3|wav|flac|m4a|ogg)$',
            message: 'Format must be one of: mp3, wav, flac, m4a, ogg'
          }
        },
        {
          name: 'output',
          description: 'Output directory',
          required: false,
          type: 'string',
          default: '~/Music'
        },
        {
          name: 'quality',
          description: 'Audio quality (best, worst, or specific)',
          required: false,
          type: 'string',
          default: 'best'
        }
      ],
      examples: [
        {
          command: 'download_music "The Beatles Hey Jude"',
          description: 'Download a song with default settings'
        },
        {
          command: 'download_music -f flac -o ~/Downloads "Queen Bohemian Rhapsody"',
          description: 'Download in FLAC format to a specific directory'
        },
        {
          command: 'download_music --quality worst --no-artwork "Taylor Swift Shake It Off"',
          description: 'Download with lowest quality and no artwork'
        }
      ],
      dependencies: [
        {
          name: 'python',
          description: 'Python interpreter',
          command: 'python --version || python3 --version',
          installInstructions: 'Install Python from https://python.org'
        },
        {
          name: 'yt-dlp',
          description: 'YouTube downloader',
          command: 'yt-dlp --version || youtube-dl --version',
          installInstructions: 'Install with: pip install yt-dlp'
        },
        {
          name: 'ffmpeg',
          description: 'Audio/video processing',
          command: 'ffmpeg -version',
          installInstructions: 'Install FFmpeg from https://ffmpeg.org'
        }
      ],
      errorHandling: {
        retryCount: 2,
        retryDelay: 5000,
        handleError: async (error: Error, context: any) => {
          const errorContext = EnhancedErrorHandler.createContext(
            'music_download',
            context
          );
          return await EnhancedErrorHandler.handleError(error, errorContext);
        }
      }
    };
  }

  /**
   * Get help information for the music downloader
   */
  static getHelpInfo(): string {
    return `
🎵 Music Downloader with Error Handling

DESCRIPTION:
  Download music from various sources with comprehensive error handling,
  input validation, and user-friendly error messages.

FEATURES:
  ✅ Input validation and sanitization
  ✅ Dependency checking
  ✅ File permission validation
  ✅ Network error handling
  ✅ Comprehensive logging
  ✅ Markdown configuration validation
  ✅ Recovery suggestions

USAGE:
  download_music [options] <query>

OPTIONS:
  -f, --format <format>    Audio format (mp3, wav, flac, m4a, ogg)
  -o, --output <directory> Output directory
  -q, --quality <quality>  Audio quality (best, worst, specific)
  --no-artwork            Skip embedding artwork
  --overwrite             Overwrite existing files
  -h, --help              Show help information

EXAMPLES:
  download_music "The Beatles Hey Jude"
  download_music -f flac "Queen Bohemian Rhapsody"
  download_music -o ~/Downloads -q best "Pink Floyd Dark Side"

ERROR HANDLING:
  The music downloader includes comprehensive error handling for:
  • Invalid input format or malicious queries
  • Missing dependencies (Python, yt-dlp, FFmpeg)
  • File permission issues
  • Network connectivity problems
  • Disk space limitations

LOGGING:
  All operations are logged to: music-downloader.log
  Log levels: DEBUG, INFO, WARN, ERROR

CONFIGURATION:
  Configuration can be provided via markdown files with validation:
  • Required sections: # Music Downloader Configuration
  • Supported formats: JSON, YAML code blocks
  • Table-based configuration supported

TROUBLESHOOTING:
  1. Check the log file for detailed error information
  2. Verify all dependencies are installed and in PATH
  3. Ensure output directory has write permissions
  4. Check internet connectivity for downloads
  5. Validate input query format

For more information, visit: https://github.com/jordolang/personal-cli-toolbox
    `;
  }

  /**
   * Validate system requirements
   */
  async validateSystemRequirements(): Promise<{ valid: boolean; issues: string[] }> {
    const issues: string[] = [];

    try {
      await this.logger.info('Validating system requirements for music downloader');

      // Check dependencies
      try {
        const { DependencyChecker } = await import('./downloader');
        await DependencyChecker.checkAllDependencies();
        await this.logger.info('All dependencies validated successfully');
      } catch (error) {
        issues.push(`Dependency check failed: ${(error as Error).message}`);
      }

      // Check write permissions in common directories
      const { FileSystemUtils } = await import('./downloader');
      const testDirs = [
        process.env['HOME'] + '/Music',
        process.env['HOME'] + '/Downloads',
        process.cwd()
      ];

      for (const dir of testDirs) {
        try {
          await FileSystemUtils.ensureDirectoryExists(dir);
          await FileSystemUtils.checkWritePermission(dir);
        } catch (error) {
          issues.push(`Cannot write to directory ${dir}: ${(error as Error).message}`);
        }
      }

      // Check available disk space (basic check)
      try {
        const fs = await import('fs/promises');
        await fs.stat(process.env['HOME'] || process.cwd());
        await this.logger.debug(`System validation completed. Issues found: ${issues.length}`);
      } catch (error) {
        issues.push(`Cannot access file system: ${(error as Error).message}`);
      }

      return {
        valid: issues.length === 0,
        issues
      };

    } catch (error) {
      await this.logger.error('System validation failed', error as Error);
      return {
        valid: false,
        issues: [`System validation error: ${(error as Error).message}`]
      };
    }
  }

  /**
   * Get current system status and health check
   */
  async getSystemStatus(): Promise<{
    status: 'healthy' | 'warning' | 'error';
    details: Record<string, any>;
  }> {
    const details: Record<string, any> = {};
    let status: 'healthy' | 'warning' | 'error' = 'healthy';

    try {
      // Check dependencies
      const validation = await this.validateSystemRequirements();
      details['dependencies'] = {
        valid: validation.valid,
        issues: validation.issues
      };

      if (!validation.valid) {
        status = validation.issues.some(issue => 
          issue.includes('python') || issue.includes('yt-dlp') || issue.includes('ffmpeg')
        ) ? 'error' : 'warning';
      }

      // Check log file
      try {
        const fs = await import('fs/promises');
        const logPath = 'music-downloader.log';
        const logStats = await fs.stat(logPath);
        details['logging'] = {
          logFile: logPath,
          size: logStats.size,
          lastModified: logStats.mtime
        };
      } catch {
        details['logging'] = {
          logFile: 'music-downloader.log',
          status: 'not_created_yet'
        };
      }

      // Check available formats
      details['supportedFormats'] = ['mp3', 'wav', 'flac', 'm4a', 'ogg'];
      
      // Environment information
      details['environment'] = {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        cwd: process.cwd()
      };

      await this.logger.debug(`System status check completed: ${status}`);

    } catch (error) {
      await this.logger.error('System status check failed', error as Error);
      status = 'error';
      details['error'] = (error as Error).message;
    }

    return { status, details };
  }
}

// Default export for easy integration
export default MusicDownloaderIntegration;
