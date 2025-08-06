import { 
  FileSecurityManager, 
  FileSecurityUtils, 
  FileSecurityError,
  SecurityValidator 
} from '../index';

/**
 * Example implementations showing secure file operations
 * integrated with existing security validation
 */

export class SecureFileOperations {
  /**
   * Secure file upload handler with comprehensive validation
   */
  static async handleFileUpload(
    filePath: string, 
    uploadDirectory: string,
    options: {
      maxSize?: number;
      allowedTypes?: string[];
      allowedMimeTypes?: string[];
    } = {}
  ): Promise<{ success: boolean; path?: string; error?: string }> {
    try {
      // First validate the input path using existing security validator
      const pathValidation = SecurityValidator.validateFilePath(filePath, {
        allowAbsolute: false,
        allowRelative: true,
        maxLength: 255,
        allowedExtensions: options.allowedTypes,
        baseDirectory: uploadDirectory
      });

      if (!pathValidation.isValid) {
        return {
          success: false,
          error: `Invalid file path: ${pathValidation.errors.join(', ')}`
        };
      }

      // Use the sanitized path for file security operations
      const sanitizedPath = pathValidation.sanitizedValue!;

      // Validate file upload with comprehensive security checks
      const fileInfo = await FileSecurityManager.validateFileUpload(sanitizedPath, {
        maxFileSize: options.maxSize || 10 * 1024 * 1024, // 10MB default
        allowedExtensions: options.allowedTypes || ['.txt', '.json', '.csv', '.md'],
        allowedMimeTypes: options.allowedMimeTypes || ['text/plain', 'application/json', 'text/csv', 'text/markdown'],
        baseDirectory: uploadDirectory
      });

      return {
        success: true,
        path: fileInfo.canonicalPath
      };

    } catch (error) {
      return {
        success: false,
        error: FileSecurityUtils.getSafeErrorMessage(error)
      };
    }
  }

  /**
   * Secure file processing with temporary files
   */
  static async processFileSecurely(
    inputPath: string,
    processor: (content: Buffer) => Promise<Buffer>
  ): Promise<{ success: boolean; outputPath?: string; error?: string }> {
    let tempFile;
    
    try {
      // Read input file securely
      const inputData = await FileSecurityManager.secureReadFile(inputPath, {
        maxFileSize: 50 * 1024 * 1024, // 50MB limit
        allowedExtensions: ['.txt', '.json', '.csv', '.md', '.xml']
      });

      // Create secure temporary file for processing
      tempFile = await FileSecurityManager.createSecureTempFile({
        prefix: 'processing-',
        suffix: '.tmp',
        maxAge: 10 * 60 * 1000, // 10 minutes
        mode: 0o600 // Owner read/write only
      });

      // Process the data
      const processedData = await processor(inputData);

      // Write processed data to secure temp file
      await FileSecurityManager.secureWriteFile(
        tempFile.path,
        processedData,
        {
          maxFileSize: 100 * 1024 * 1024 // 100MB output limit
        }
      );

      return {
        success: true,
        outputPath: tempFile.path
      };

    } catch (error) {
      // Clean up temp file on error
      if (tempFile) {
        await tempFile.cleanup();
      }
      
      return {
        success: false,
        error: FileSecurityUtils.getSafeErrorMessage(error)
      };
    }
  }

  /**
   * Secure configuration file handler
   */
  static async loadConfigSecurely(
    configPath: string,
    configDirectory: string
  ): Promise<{ success: boolean; config?: any; error?: string }> {
    try {
      // Validate config path
      const safePath = await FileSecurityManager.canonicalizePath(
        configPath,
        configDirectory
      );

      // Check if we can read the config
      const canRead = await FileSecurityUtils.canReadFile(safePath);
      if (!canRead) {
        return {
          success: false,
          error: 'Configuration file is not accessible'
        };
      }

      // Get file info with security checks
      const fileInfo = await FileSecurityManager.getSecureFileInfo(safePath, {
        maxFileSize: 1024 * 1024, // 1MB config limit
        allowedExtensions: ['.json', '.yaml', '.yml', '.toml'],
        allowedMimeTypes: ['application/json', 'text/yaml', 'text/plain']
      });

      // Read config file securely
      const configData = await FileSecurityManager.secureReadFile(safePath);
      
      // Parse based on file type
      let config;
      if (fileInfo.extension === '.json') {
        config = JSON.parse(configData.toString('utf8'));
      } else {
        // For other formats, return as string for external parsing
        config = configData.toString('utf8');
      }

      return {
        success: true,
        config
      };

    } catch (error) {
      return {
        success: false,
        error: FileSecurityUtils.getSafeErrorMessage(error)
      };
    }
  }

  /**
   * Secure log file writer with rotation
   */
  static async writeLogSecurely(
    logDirectory: string,
    logLevel: string,
    message: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Generate secure log filename
      const timestamp = new Date().toISOString().split('T')[0];
      const logFilename = FileSecurityUtils.createSecureFilename(
        `${logLevel}-${timestamp}`,
        '.log'
      );

      const logPath = `${logDirectory}/${logFilename}`;

      // Prepare log entry
      const logEntry = `${new Date().toISOString()} [${logLevel.toUpperCase()}] ${message}\n`;

      // Write log entry securely
      await FileSecurityManager.secureWriteFile(
        logPath,
        logEntry,
        {
          maxFileSize: 10 * 1024 * 1024, // 10MB log file limit
          allowedExtensions: ['.log'],
          createDirectories: true,
          baseDirectory: logDirectory,
          mode: 0o644 // Read for owner/group, write for owner only
        }
      );

      return { success: true };

    } catch (error) {
      return {
        success: false,
        error: FileSecurityUtils.getSafeErrorMessage(error)
      };
    }
  }

  /**
   * Batch file operation with security validation
   */
  static async processBatchFiles(
    filePaths: string[],
    baseDirectory: string,
    operation: (filePath: string, content: Buffer) => Promise<void>
  ): Promise<{ 
    success: boolean; 
    processed: number; 
    failed: number; 
    errors: string[] 
  }> {
    const results = {
      success: true,
      processed: 0,
      failed: 0,
      errors: [] as string[]
    };

    for (const filePath of filePaths) {
      try {
        // Validate path security
        const isPathSafe = await FileSecurityUtils.isPathSafe(filePath, baseDirectory);
        if (!isPathSafe) {
          results.failed++;
          results.errors.push(`Unsafe path: ${filePath}`);
          continue;
        }

        // Check read permissions
        const canRead = await FileSecurityUtils.canReadFile(filePath);
        if (!canRead) {
          results.failed++;
          results.errors.push(`Cannot read file: ${filePath}`);
          continue;
        }

        // Read file securely
        const content = await FileSecurityManager.secureReadFile(filePath, {
          maxFileSize: 5 * 1024 * 1024, // 5MB per file
          baseDirectory
        });

        // Process file
        await operation(filePath, content);
        results.processed++;

      } catch (error) {
        results.failed++;
        results.errors.push(
          `Error processing ${filePath}: ${FileSecurityUtils.getSafeErrorMessage(error)}`
        );
      }
    }

    results.success = results.failed === 0;
    return results;
  }

  /**
   * Secure file backup with integrity verification
   */
  static async backupFileSecurely(
    sourcePath: string,
    backupDirectory: string
  ): Promise<{ success: boolean; backupPath?: string; error?: string }> {
    try {
      // Get secure file info
      const fileInfo = await FileSecurityManager.getSecureFileInfo(sourcePath, {
        maxFileSize: 1024 * 1024 * 1024 // 1GB backup limit
      });

      // Create secure backup filename
      const backupFilename = FileSecurityUtils.createSecureFilename(
        `backup_${fileInfo.path.replace(/[\/\\]/g, '_')}`,
        fileInfo.extension
      );

      const backupPath = `${backupDirectory}/${backupFilename}`;

      // Read source file
      const sourceData = await FileSecurityManager.secureReadFile(sourcePath);

      // Write backup file
      await FileSecurityManager.secureWriteFile(
        backupPath,
        sourceData,
        {
          createDirectories: true,
          baseDirectory: backupDirectory,
          mode: 0o600 // Secure backup permissions
        }
      );

      // Verify backup integrity by comparing sizes
      const backupInfo = await FileSecurityManager.getSecureFileInfo(backupPath);
      if (backupInfo.size !== fileInfo.size) {
        throw new Error('Backup integrity verification failed: size mismatch');
      }

      return {
        success: true,
        backupPath: backupInfo.canonicalPath
      };

    } catch (error) {
      return {
        success: false,
        error: FileSecurityUtils.getSafeErrorMessage(error)
      };
    }
  }

  /**
   * Clean up temporary files and old backups
   */
  static async cleanupSecurely(
    directory: string,
    maxAge: number = 24 * 60 * 60 * 1000 // 24 hours
  ): Promise<{ success: boolean; cleaned: number; error?: string }> {
    try {
      // Note: This is a simplified example. In production,
      // you'd want to use a more sophisticated file discovery mechanism
      const cleanupCount = 0;

      // Clean up all temp files created by FileSecurityManager
      await FileSecurityManager.cleanupAllTempFiles();

      return {
        success: true,
        cleaned: cleanupCount
      };

    } catch (error) {
      return {
        success: false,
        cleaned: 0,
        error: FileSecurityUtils.getSafeErrorMessage(error)
      };
    }
  }
}

/**
 * Example middleware for Express.js or similar frameworks
 */
export class SecureFileMiddleware {
  static validateUpload(options: {
    maxSize?: number;
    allowedTypes?: string[];
    uploadDir: string;
  }) {
    return async (req: any, res: any, next: any) => {
      try {
        if (!req.file || !req.file.path) {
          return res.status(400).json({ error: 'No file uploaded' });
        }

        const result = await SecureFileOperations.handleFileUpload(
          req.file.path,
          options.uploadDir,
          {
            maxSize: options.maxSize,
            allowedTypes: options.allowedTypes
          }
        );

        if (!result.success) {
          return res.status(400).json({ error: result.error });
        }

        req.secureFilePath = result.path;
        next();

      } catch (error) {
        res.status(500).json({ 
          error: FileSecurityUtils.getSafeErrorMessage(error)
        });
      }
    };
  }
}

/**
 * Example usage patterns
 */
export const ExampleUsage = {
  async uploadAndProcess() {
    // Example: Handle a file upload securely
    const uploadResult = await SecureFileOperations.handleFileUpload(
      'user-file.txt',
      '/safe/uploads',
      {
        maxSize: 5 * 1024 * 1024, // 5MB
        allowedTypes: ['.txt', '.md']
      }
    );

    if (uploadResult.success) {
      console.log('File uploaded to:', uploadResult.path);
      
      // Process the uploaded file
      const processResult = await SecureFileOperations.processFileSecurely(
        uploadResult.path!,
        async (content) => {
          // Example processing: convert to uppercase
          return Buffer.from(content.toString().toUpperCase());
        }
      );

      if (processResult.success) {
        console.log('Processed file at:', processResult.outputPath);
      }
    }
  },

  async loadConfigSafely() {
    const configResult = await SecureFileOperations.loadConfigSecurely(
      'app-config.json',
      '/safe/config'
    );

    if (configResult.success) {
      console.log('Config loaded:', configResult.config);
    } else {
      console.error('Config load failed:', configResult.error);
    }
  },

  async batchProcessFiles() {
    const batchResult = await SecureFileOperations.processBatchFiles(
      ['file1.txt', 'file2.txt', 'file3.txt'],
      '/safe/input',
      async (filePath, content) => {
        console.log(`Processing ${filePath}, size: ${content.length}`);
        // Custom processing logic here
      }
    );

    console.log(`Batch processing: ${batchResult.processed} processed, ${batchResult.failed} failed`);
    if (batchResult.errors.length > 0) {
      console.log('Errors:', batchResult.errors);
    }
  }
};
