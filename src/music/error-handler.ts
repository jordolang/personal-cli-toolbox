import { Logger } from './downloader';

/**
 * Markdown format validation and error handling utilities
 * Integrates with the gist parser markdown functionality
 */

export interface MarkdownValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  suggestions: string[];
}

export interface ErrorContext {
  operation: string;
  timestamp: Date;
  userId?: string;
  sessionId?: string;
  environment: string;
  additionalData?: Record<string, any>;
}

/**
 * Markdown format validator for music downloader configurations
 */
export class MarkdownValidator {
  private static logger = Logger.getInstance();

  /**
   * Validates markdown format for music downloader configuration files
   */
  static validateMusicDownloaderConfig(content: string): MarkdownValidationResult {
    const result: MarkdownValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      suggestions: []
    };

    try {
      // Check for required sections
      const requiredSections = [
        '# Music Downloader Configuration',
        '## Download Settings',
        '## Output Configuration'
      ];

      for (const section of requiredSections) {
        if (!content.includes(section)) {
          result.errors.push(`Missing required section: ${section}`);
          result.isValid = false;
        }
      }

      // Validate code blocks
      const codeBlockPattern = /```(\w+)?\n([\s\S]*?)```/g;
      let match;
      let codeBlockCount = 0;

      while ((match = codeBlockPattern.exec(content)) !== null) {
        codeBlockCount++;
        const language = match[1];
        const code = match[2];

        if (!language) {
          result.warnings.push(`Code block ${codeBlockCount} missing language specification`);
          result.suggestions.push('Add language identifier to code blocks (e.g., ```json, ```bash)');
        }

        // Validate JSON code blocks
        if (language === 'json') {
          try {
            JSON.parse(code || '');
          } catch (error) {
            result.errors.push(`Invalid JSON in code block ${codeBlockCount}: ${(error as Error).message}`);
            result.isValid = false;
          }
        }

        // Validate YAML code blocks
        if (language === 'yaml' || language === 'yml') {
          if (!this.isValidYamlStructure(code || '')) {
            result.warnings.push(`Code block ${codeBlockCount} may contain invalid YAML structure`);
          }
        }
      }

      // Check for proper header hierarchy
      const headers = content.match(/^#{1,6}\s+.+$/gm) || [];
      let lastLevel = 0;

      headers.forEach((header) => {
        const level = (header.match(/^#+/) || [''])[0].length;
        
        if (level > lastLevel + 1) {
          result.warnings.push(`Header level skip detected at line with "${header.trim()}"`);
          result.suggestions.push('Use sequential header levels (h1 -> h2 -> h3, not h1 -> h3)');
        }
        
        lastLevel = level;
      });

      // Validate links
      const linkPattern = /\[([^\]]+)\]\(([^)]+)\)/g;
      let linkMatch;

      while ((linkMatch = linkPattern.exec(content)) !== null) {
        const linkText = linkMatch[1];
        const linkUrl = linkMatch[2];

        if (!linkText?.trim()) {
          result.warnings.push('Empty link text found');
        }

        if (!linkUrl?.trim()) {
          result.errors.push('Empty link URL found');
          result.isValid = false;
        }

        // Validate URL format for external links
        if (linkUrl?.startsWith('http')) {
          try {
            new URL(linkUrl || '');
          } catch {
            result.warnings.push(`Potentially malformed URL: ${linkUrl}`);
          }
        }
      }

      // Check for music-specific configuration elements
      const musicConfigPatterns = [
        /output_directory:\s*["']?([^"'\n]+)["']?/i,
        /format:\s*["']?(mp3|wav|flac|m4a|ogg)["']?/i,
        /quality:\s*["']?(best|worst|\d+)["']?/i
      ];

      musicConfigPatterns.forEach((pattern, index) => {
        if (!pattern.test(content)) {
          const configNames = ['output_directory', 'format', 'quality'];
          result.warnings.push(`Missing music configuration: ${configNames[index]}`);
          result.suggestions.push(`Add ${configNames[index]} configuration in your markdown`);
        }
      });

      this.logger.debug(`Markdown validation completed. Valid: ${result.isValid}, Errors: ${result.errors.length}, Warnings: ${result.warnings.length}`);

    } catch (error) {
      result.errors.push(`Markdown validation failed: ${(error as Error).message}`);
      result.isValid = false;
      this.logger.error('Markdown validation error', error as Error);
    }

    return result;
  }

  /**
   * Basic YAML structure validation
   */
  private static isValidYamlStructure(yamlContent: string): boolean {
    try {
      // Basic YAML structure checks
      const lines = yamlContent.split('\n');
      // let indentLevel = 0;
      
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;

        const leadingSpaces = line.length - line.trimStart().length;
        
        // Check for consistent indentation (should be multiples of 2)
        if (leadingSpaces % 2 !== 0) {
          return false;
        }

        // Check for key-value pairs
        if (trimmed.includes(':') && !trimmed.startsWith('-')) {
          const [key] = trimmed.split(':');
          if (!key?.trim()) {
            return false;
          }
        }
      }

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Validates markdown table structure for configuration
   */
  static validateConfigurationTable(tableContent: string): MarkdownValidationResult {
    const result: MarkdownValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      suggestions: []
    };

    const lines = tableContent.split('\n').filter(line => line.trim());
    
    if (lines.length < 3) {
      result.errors.push('Table must have at least header, separator, and one data row');
      result.isValid = false;
      return result;
    }

    // Validate header row
    const headerRow = lines[0];
    if (!headerRow?.includes('|')) {
      result.errors.push('Table header must contain pipe separators (|)');
      result.isValid = false;
    }

    // Validate separator row
    const separatorRow = lines[1];
    if (!separatorRow?.match(/^\|?[\s\-:|]+\|?$/)) {
      result.errors.push('Table separator row is malformed');
      result.isValid = false;
    }

    // Validate data rows
    const headerColumns = headerRow?.split('|').filter(col => col.trim()).length || 0;
    
    for (let i = 2; i < lines.length; i++) {
      const dataRow = lines[i];
      const dataColumns = dataRow?.split('|').filter(col => col.trim()).length || 0;
      
      if (dataColumns !== headerColumns) {
        result.warnings.push(`Row ${i + 1} has ${dataColumns} columns, expected ${headerColumns}`);
      }
    }

    return result;
  }
}

/**
 * Enhanced error handler with context and user-friendly messages
 */
export class EnhancedErrorHandler {
  private static logger = Logger.getInstance();

  /**
   * Handle and format errors with context
   */
  static async handleError(error: Error, context: ErrorContext): Promise<string> {
    const errorId = this.generateErrorId();
    
    await this.logger.error(`[${errorId}] ${context.operation} failed`, error);
    
    // Log context information
    await this.logger.info(`Error Context [${errorId}]: ${JSON.stringify({
      operation: context.operation,
      timestamp: context.timestamp.toISOString(),
      environment: context.environment,
      ...context.additionalData
    })}`);

    return this.formatUserFriendlyError(error, errorId, context);
  }

  /**
   * Generate unique error ID for tracking
   */
  private static generateErrorId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 5);
    return `${timestamp}-${random}`.toUpperCase();
  }

  /**
   * Format error message for end users
   */
  private static formatUserFriendlyError(error: Error, errorId: string, context: ErrorContext): string {
    let message = '';

    // Add error header with ID
    message += `❌ Error [${errorId}]: ${context.operation} failed\n\n`;

    // Add user-friendly error description
    if (error.name === 'ValidationError') {
      message += '🔍 Input Validation Issue:\n';
      message += `   ${error.message}\n\n`;
    } else if (error.name === 'DependencyError') {
      message += '📦 Missing Dependency:\n';
      message += `   ${error.message}\n\n`;
    } else if (error.name === 'PermissionError') {
      message += '🔒 Permission Issue:\n';
      message += `   ${error.message}\n\n`;
    } else if (error.name === 'NetworkError') {
      message += '🌐 Network Issue:\n';
      message += `   ${error.message}\n\n`;
    } else {
      message += '⚠️  Unexpected Error:\n';
      message += `   ${error.message}\n\n`;
    }

    // Add suggestions if available
    if ('suggestion' in error && error.suggestion) {
      message += `💡 Suggestion: ${error.suggestion}\n\n`;
    }

    // Add troubleshooting steps
    message += '🛠️  Troubleshooting Steps:\n';
    message += this.getTroubleshootingSteps(error, context);

    // Add support information
    message += '\n📞 Need Help?\n';
    message += `   • Check the log file: music-downloader.log\n`;
    message += `   • Error ID for reference: ${errorId}\n`;
    message += `   • Occurred during: ${context.operation}\n`;

    return message;
  }

  /**
   * Get context-specific troubleshooting steps
   */
  private static getTroubleshootingSteps(error: Error, context: ErrorContext): string {
    let steps = '';

    switch (error.name) {
      case 'ValidationError':
        steps += '   1. Check your input format and try again\n';
        steps += '   2. Remove any special characters from your query\n';
        steps += '   3. Ensure the song query includes both artist and title\n';
        break;

      case 'DependencyError':
        steps += '   1. Install the missing dependency mentioned above\n';
        steps += '   2. Ensure the dependency is in your system PATH\n';
        steps += '   3. Restart your terminal after installation\n';
        break;

      case 'PermissionError':
        steps += '   1. Check file and directory permissions\n';
        steps += '   2. Try running with appropriate privileges\n';
        steps += '   3. Choose a different output directory\n';
        break;

      case 'NetworkError':
        steps += '   1. Check your internet connection\n';
        steps += '   2. Try again in a few minutes\n';
        steps += '   3. Verify the song/video is still available online\n';
        break;

      default:
        steps += '   1. Try the operation again\n';
        steps += '   2. Check the log file for more details\n';
        steps += '   3. Restart the application if the issue persists\n';
        break;
    }

    // Add context-specific steps
    if (context.operation.includes('download')) {
      steps += '   4. Verify disk space is available in the output directory\n';
      steps += '   5. Check if the song query is spelled correctly\n';
    }

    if (context.operation.includes('configuration')) {
      steps += '   4. Validate your configuration file format\n';
      steps += '   5. Check for any syntax errors in the settings\n';
    }

    return steps;
  }

  /**
   * Handle validation errors specifically
   */
  static async handleValidationError(validationResult: MarkdownValidationResult, context: ErrorContext): Promise<string> {
    if (validationResult.isValid) {
      return '✅ Validation passed successfully';
    }

    const errorId = this.generateErrorId();
    await this.logger.warn(`[${errorId}] Validation issues found in ${context.operation}`);

    let message = `⚠️  Validation Issues [${errorId}]:\n\n`;

    // Add errors
    if (validationResult.errors.length > 0) {
      message += '❌ Errors (must be fixed):\n';
      validationResult.errors.forEach((error, index) => {
        message += `   ${index + 1}. ${error}\n`;
      });
      message += '\n';
    }

    // Add warnings
    if (validationResult.warnings.length > 0) {
      message += '⚠️  Warnings (recommended to fix):\n';
      validationResult.warnings.forEach((warning, index) => {
        message += `   ${index + 1}. ${warning}\n`;
      });
      message += '\n';
    }

    // Add suggestions
    if (validationResult.suggestions.length > 0) {
      message += '💡 Suggestions:\n';
      validationResult.suggestions.forEach((suggestion, index) => {
        message += `   ${index + 1}. ${suggestion}\n`;
      });
      message += '\n';
    }

    message += `📋 Context: ${context.operation}\n`;
    message += `🕒 Time: ${context.timestamp.toISOString()}\n`;

    return message;
  }

  /**
   * Create error context for operations
   */
  static createContext(operation: string, additionalData?: Record<string, any>): ErrorContext {
    return {
      operation,
      timestamp: new Date(),
      environment: process.env['NODE_ENV'] || 'production',
      additionalData: additionalData || {}
    };
  }

  /**
   * Handle recovery operations after errors
   */
  static async handleRecovery(error: Error, context: ErrorContext): Promise<boolean> {
    await this.logger.info(`Attempting recovery for ${context.operation}`);

    try {
      // Attempt different recovery strategies based on error type
      switch (error.name) {
        case 'PermissionError':
          // Try to suggest alternative directories
          await this.logger.info('Suggesting alternative output directories');
          return true;

        case 'NetworkError':
          // Implement retry logic
          await this.logger.info('Network error - recommending retry');
          return true;

        case 'DependencyError':
          // Check for alternative dependencies
          await this.logger.info('Checking for alternative dependencies');
          return false; // Usually requires manual intervention

        default:
          await this.logger.info('No specific recovery strategy available');
          return false;
      }
    } catch (recoveryError) {
      await this.logger.error('Recovery attempt failed', recoveryError as Error);
      return false;
    }
  }
}

/**
 * Global error handler for unhandled promise rejections
 */
export function setupGlobalErrorHandling(): void {
  // const logger = Logger.getInstance();

  process.on('unhandledRejection', async (reason, promise) => {
    const context = EnhancedErrorHandler.createContext('unhandled_promise_rejection', {
      promise: promise.toString()
    });

    const errorMessage = await EnhancedErrorHandler.handleError(
      reason as Error,
      context
    );

    console.error(errorMessage);
    process.exit(1);
  });

  process.on('uncaughtException', async (error) => {
    const context = EnhancedErrorHandler.createContext('uncaught_exception');
    
    const errorMessage = await EnhancedErrorHandler.handleError(error, context);
    console.error(errorMessage);
    process.exit(1);
  });
}

/**
 * Error reporting utility for integration with external systems
 */
export interface ErrorReport {
  errorId: string;
  timestamp: Date;
  operation: string;
  errorType: string;
  message: string;
  stack?: string;
  context: ErrorContext;
  resolved: boolean;
}

export class ErrorReporter {
  private static logger = Logger.getInstance();
  private static reports: ErrorReport[] = [];

  /**
   * Create and store error report
   */
  static async createReport(error: Error, context: ErrorContext): Promise<ErrorReport> {
    const errorId = this.generateReportId();
    const report: ErrorReport = {
      errorId,
      timestamp: new Date(),
      operation: context.operation,
      errorType: error.name,
      message: error.message,
      stack: error.stack || '',
      context,
      resolved: false
    };

    this.reports.push(report);
    await this.logger.info(`Error report created: ${report.errorId}`);

    return report;
  }

  /**
   * Get error reports with optional filtering
   */
  static getReports(filter?: Partial<ErrorReport>): ErrorReport[] {
    if (!filter) return [...this.reports];

    return this.reports.filter(report => {
      return Object.entries(filter).every(([key, value]) => {
        return report[key as keyof ErrorReport] === value;
      });
    });
  }

  /**
   * Mark error report as resolved
   */
  static resolveReport(errorId: string): boolean {
    const report = this.reports.find(r => r.errorId === errorId);
    if (report) {
      report.resolved = true;
      return true;
    }
    return false;
  }

  /**
   * Generate unique report ID
   */
  private static generateReportId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 8);
    return `RPT-${timestamp}-${random}`.toUpperCase();
  }

  /**
   * Export reports for external analysis
   */
  static exportReports(): string {
    return JSON.stringify(this.reports, null, 2);
  }

  /**
   * Clear resolved reports older than specified days
   */
  static cleanupReports(daysOld: number = 7): number {
    const cutoffDate = new Date(Date.now() - (daysOld * 24 * 60 * 60 * 1000));
    const initialCount = this.reports.length;

    this.reports = this.reports.filter(report => {
      return !report.resolved || report.timestamp > cutoffDate;
    });

    const removedCount = initialCount - this.reports.length;
    this.logger.info(`Cleaned up ${removedCount} old error reports`);
    
    return removedCount;
  }
}
