/**
 * Process Permissions Manager
 * 
 * Implements the principle of least privilege for process and file operations
 * Provides secure process execution and resource management
 */

import { spawn, ChildProcess, SpawnOptions } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { securityConfig, AuditLogger } from './config';

export interface ProcessPermissions {
  allowedCommands: string[];
  blockedCommands: string[];
  maxExecutionTime: number;
  maxMemoryUsage: number;
  allowNetworkAccess: boolean;
  allowFileSystemAccess: boolean;
  allowedPaths: string[];
  restrictedPaths: string[];
  environmentVariables: Record<string, string>;
  workingDirectory?: string;
  uid?: number;
  gid?: number;
}

export interface ProcessExecutionOptions {
  command: string;
  args: string[];
  permissions?: Partial<ProcessPermissions>;
  timeout?: number;
  input?: string;
  encoding?: BufferEncoding;
}

export interface ProcessExecutionResult {
  success: boolean;
  stdout: string;
  stderr: string;
  exitCode: number;
  executionTime: number;
  memoryUsage?: NodeJS.MemoryUsage;
  error?: Error;
}

export interface FilePermissionCheck {
  path: string;
  operation: 'read' | 'write' | 'execute' | 'delete';
  allowed: boolean;
  reason?: string;
}

/**
 * Process Permissions Manager
 */
export class ProcessPermissionsManager {
  private defaultPermissions: ProcessPermissions;
  private auditLogger: AuditLogger;
  private activeProcesses: Map<string, ChildProcess> = new Map();

  constructor() {
    this.defaultPermissions = this.loadDefaultPermissions();
    this.auditLogger = new AuditLogger(securityConfig.getConfig().auditLogging);
    this.setupProcessCleanup();
  }

  /**
   * Load default process permissions
   */
  private loadDefaultPermissions(): ProcessPermissions {
    const isWindows = os.platform() === 'win32';
    
    return {
      allowedCommands: [
        // Basic system commands
        'ls', 'dir', 'pwd', 'cd', 'echo', 'cat', 'type',
        'mkdir', 'rmdir', 'cp', 'copy', 'mv', 'move', 'rm', 'del',
        // Development tools
        'node', 'npm', 'yarn', 'git', 'code', 'notepad',
        // Archive tools
        'tar', 'zip', 'unzip', '7z',
        // Network tools (restricted)
        'curl', 'wget', 'ping'
      ],
      blockedCommands: [
        // System modification commands
        'sudo', 'su', 'chmod', 'chown', 'mount', 'umount',
        'fdisk', 'parted', 'mkfs', 'fsck',
        // Network security risks
        'nc', 'netcat', 'nmap', 'telnet', 'ssh', 'scp', 'rsync',
        // Process manipulation
        'kill', 'killall', 'pkill', 'taskkill',
        // System services
        'systemctl', 'service', 'chkconfig', 'sc',
        // Registry (Windows)
        'reg', 'regedit',
        // Dangerous executables
        'rm -rf', 'del /s', 'format', 'diskpart'
      ],
      maxExecutionTime: 30000, // 30 seconds
      maxMemoryUsage: 100 * 1024 * 1024, // 100MB
      allowNetworkAccess: false,
      allowFileSystemAccess: true,
      allowedPaths: [
        os.homedir(),
        os.tmpdir(),
        process.cwd(),
        ...(isWindows ? ['C:\\Windows\\System32'] : ['/usr/bin', '/bin', '/usr/local/bin'])
      ],
      restrictedPaths: [
        ...(isWindows ? [
          'C:\\Windows\\System32\\config',
          'C:\\Windows\\System32\\drivers',
          'C:\\Program Files',
          'C:\\Program Files (x86)'
        ] : [
          '/etc',
          '/sys',
          '/proc',
          '/dev',
          '/boot',
          '/root',
          '/var/log',
          '/usr/bin',
          '/sbin',
          '/usr/sbin'
        ])
      ],
      environmentVariables: {
        NODE_ENV: process.env['NODE_ENV'] || 'development',
        PATH: process.env['PATH'] || '',
        HOME: os.homedir(),
        TEMP: os.tmpdir(),
        TMP: os.tmpdir()
      }
    };
  }

  /**
   * Execute a process with security constraints
   */
  async executeProcess(options: ProcessExecutionOptions): Promise<ProcessExecutionResult> {
    const startTime = Date.now();
    const processId = `proc_${startTime}_${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      // Validate command permissions
      const permissions = { ...this.defaultPermissions, ...options.permissions };
      const validationResult = await this.validateCommand(options.command, permissions);
      
      if (!validationResult.allowed) {
        throw new Error(`Command execution denied: ${validationResult.reason}`);
      }

      // Check rate limiting
      if (!securityConfig.checkRateLimit('commandExecution', options.command)) {
        throw new Error('Rate limit exceeded for command execution');
      }

      // Prepare spawn options
      const spawnOptions: SpawnOptions = {
        cwd: permissions.workingDirectory || process.cwd(),
        env: { ...process.env, ...permissions.environmentVariables },
        timeout: options.timeout || permissions.maxExecutionTime,
        uid: permissions.uid,
        gid: permissions.gid,
        stdio: ['pipe', 'pipe', 'pipe']
      };

      // Execute process
      const result = await this.spawnSecureProcess(
        processId,
        options.command,
        options.args,
        spawnOptions,
        options.input
      );

      // Log successful execution
      this.auditLogger.log('info', 'process_execute', `Process executed successfully: ${options.command}`, true, {
        command: options.command,
        args: options.args,
        executionTime: result.executionTime,
        exitCode: result.exitCode
      });

      return result;

    } catch (error) {
      const executionTime = Date.now() - startTime;
      
      // Log failed execution
      this.auditLogger.log('error', 'process_execute', `Process execution failed: ${options.command}`, false, {
        command: options.command,
        args: options.args,
        error: (error as any).message,
        executionTime
      });

      return {
        success: false,
        stdout: '',
        stderr: (error as any).message,
        exitCode: -1,
        executionTime,
        error: error as Error
      };
    } finally {
      // Clean up process reference
      this.activeProcesses.delete(processId);
    }
  }

  /**
   * Validate command execution permissions
   */
  private async validateCommand(command: string, permissions: ProcessPermissions): Promise<{ allowed: boolean; reason?: string }> {
    // Check if command is explicitly blocked
    for (const blockedCmd of permissions.blockedCommands) {
      if (command.toLowerCase().includes(blockedCmd.toLowerCase())) {
        return { allowed: false, reason: `Command '${blockedCmd}' is blocked` };
      }
    }

    // Check if command is in allowed list (if list is not empty)
    if (permissions.allowedCommands.length > 0) {
      const commandBase = command.split(' ')[0]?.toLowerCase();
      const isAllowed = permissions.allowedCommands.some(allowedCmd => 
        commandBase === allowedCmd.toLowerCase() || 
        allowedCmd.toLowerCase().includes(commandBase)
      );
      
      if (!isAllowed) {
        return { allowed: false, reason: `Command '${command}' is not in allowed commands list` };
      }
    }

    // Additional validation for file operations
    if (this.isFileOperationCommand(command)) {
      const fileValidation = await this.validateFileOperationCommand(command, permissions);
      if (!fileValidation.allowed) {
        return fileValidation;
      }
    }

    // Additional validation for network operations
    if (this.isNetworkCommand(command) && !permissions.allowNetworkAccess) {
      return { allowed: false, reason: 'Network access is not permitted' };
    }

    return { allowed: true };
  }

  /**
   * Check if command involves file operations
   */
  private isFileOperationCommand(command: string): boolean {
    const fileCommands = ['cat', 'type', 'cp', 'copy', 'mv', 'move', 'rm', 'del', 'mkdir', 'rmdir', 'touch'];
    const commandBase = command.split(' ')[0]?.toLowerCase();
    return fileCommands.includes(commandBase);
  }

  /**
   * Check if command involves network operations
   */
  private isNetworkCommand(command: string): boolean {
    const networkCommands = ['curl', 'wget', 'ping', 'nslookup', 'dig', 'nc', 'netcat'];
    const commandBase = command.split(' ')[0]?.toLowerCase();
    return networkCommands.includes(commandBase);
  }

  /**
   * Validate file operation commands
   */
  private async validateFileOperationCommand(command: string, permissions: ProcessPermissions): Promise<{ allowed: boolean; reason?: string }> {
    const args = command.split(' ').slice(1);
    
    for (const arg of args) {
      if (arg.startsWith('-') || arg.startsWith('/')) {
        continue; // Skip flags
      }
      
      try {
        const resolvedPath = path.resolve(arg);
        const fileCheck = this.checkFilePermissions(resolvedPath, 'read', permissions);
        
        if (!fileCheck.allowed) {
          return { allowed: false, reason: fileCheck.reason || 'File access denied' };
        }
      } catch (error) {
        // Path might not exist or be invalid, continue validation
      }
    }
    
    return { allowed: true };
  }

  /**
   * Spawn a secure process with monitoring
   */
  private spawnSecureProcess(
    processId: string,
    command: string,
    args: string[],
    options: SpawnOptions,
    input?: string
  ): Promise<ProcessExecutionResult> {
    return new Promise((resolve) => {
      const startTime = Date.now();
      let stdout = '';
      let stderr = '';
      let memoryUsage: NodeJS.MemoryUsage | undefined;

      const childProcess = spawn(command, args, options);
      this.activeProcesses.set(processId, childProcess);

      // Handle process input
      if (input && childProcess.stdin) {
        childProcess.stdin.write(input);
        childProcess.stdin.end();
      }

      // Collect stdout
      if (childProcess.stdout) {
        childProcess.stdout.on('data', (data) => {
          stdout += data.toString();
        });
      }

      // Collect stderr
      if (childProcess.stderr) {
        childProcess.stderr.on('data', (data) => {
          stderr += data.toString();
        });
      }

      // Monitor memory usage
      const memoryMonitor = setInterval(() => {
        try {
          if (childProcess.pid) {
            memoryUsage = process.memoryUsage();
            
            // Check memory limits
            if (memoryUsage.heapUsed > this.defaultPermissions.maxMemoryUsage) {
              this.auditLogger.log('warn', 'memory_limit_exceeded', `Process ${processId} exceeded memory limit`, false, {
                processId,
                memoryUsage: memoryUsage.heapUsed,
                limit: this.defaultPermissions.maxMemoryUsage
              });
              
              childProcess.kill('SIGTERM');
            }
          }
        } catch (error) {
          // Process might have exited
        }
      }, 1000);

      // Handle process completion
      childProcess.on('close', (code) => {
        clearInterval(memoryMonitor);
        const executionTime = Date.now() - startTime;
        
        resolve({
          success: code === 0,
          stdout,
          stderr,
          exitCode: code || 0,
          executionTime,
          ...(memoryUsage && { memoryUsage })
        });
      });

      // Handle process error
      childProcess.on('error', (error) => {
        clearInterval(memoryMonitor);
        const executionTime = Date.now() - startTime;
        
        resolve({
          success: false,
          stdout,
          stderr: error.message,
          exitCode: -1,
          executionTime,
          error
        });
      });

      // Handle timeout
      setTimeout(() => {
        if (this.activeProcesses.has(processId)) {
          this.auditLogger.log('warn', 'process_timeout', `Process ${processId} timed out`, false, {
            processId,
            command,
            timeout: options.timeout
          });
          
          childProcess.kill('SIGTERM');
        }
      }, options.timeout || this.defaultPermissions.maxExecutionTime);
    });
  }

  /**
   * Check file operation permissions
   */
  checkFilePermissions(
    filePath: string, 
    operation: 'read' | 'write' | 'execute' | 'delete',
    permissions?: ProcessPermissions
  ): FilePermissionCheck {
    const resolvedPath = path.resolve(filePath);
    const perms = permissions || this.defaultPermissions;
    
    // Check if path is restricted
    for (const restrictedPath of perms.restrictedPaths) {
      if (resolvedPath.startsWith(path.resolve(restrictedPath))) {
        return {
          path: resolvedPath,
          operation,
          allowed: false,
          reason: `Access denied to restricted path: ${restrictedPath}`
        };
      }
    }
    
    // Check if path is in allowed paths
    if (perms.allowedPaths.length > 0) {
      const isInAllowedPath = perms.allowedPaths.some(allowedPath => 
        resolvedPath.startsWith(path.resolve(allowedPath))
      );
      
      if (!isInAllowedPath) {
        return {
          path: resolvedPath,
          operation,
          allowed: false,
          reason: 'Path is not in allowed paths list'
        };
      }
    }
    
    // Use security config validation
    const securityValidation = securityConfig.validateFileOperation(resolvedPath, operation);
    if (!securityValidation) {
      return {
        path: resolvedPath,
        operation,
        allowed: false,
        reason: 'File operation denied by security configuration'
      };
    }
    
    return {
      path: resolvedPath,
      operation,
      allowed: true
    };
  }

  /**
   * Create a temporary file with secure permissions
   */
  async createTemporaryFile(content: string, extension?: string): Promise<string> {
    const tempDir = securityConfig.getConfig().filePermissions.temporaryDirectory;
    
    // Ensure temp directory exists
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true, mode: 0o700 });
    }
    
    const fileName = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}${extension || '.tmp'}`;
    const filePath = path.join(tempDir, fileName);
    
    try {
      // Write file with secure permissions
      fs.writeFileSync(filePath, content, { mode: 0o600 });
      
      this.auditLogger.log('info', 'temp_file_created', `Temporary file created: ${fileName}`, true, {
        filePath,
        size: content.length
      });
      
      return filePath;
    } catch (error) {
      this.auditLogger.log('error', 'temp_file_creation_failed', `Failed to create temporary file: ${fileName}`, false, {
        error: (error as any).message
      });
      throw error;
    }
  }

  /**
   * Set file permissions securely
   */
  async setFilePermissions(filePath: string, mode: number): Promise<void> {
    const resolvedPath = path.resolve(filePath);
    
    // Validate file operation
    const permissionCheck = this.checkFilePermissions(resolvedPath, 'write');
    if (!permissionCheck.allowed) {
      throw new Error(permissionCheck.reason);
    }
    
    try {
      fs.chmodSync(resolvedPath, mode);
      
      this.auditLogger.log('info', 'file_permissions_set', `File permissions updated: ${resolvedPath}`, true, {
        filePath: resolvedPath,
        mode: mode.toString(8)
      });
    } catch (error) {
      this.auditLogger.log('error', 'file_permissions_failed', `Failed to set file permissions: ${resolvedPath}`, false, {
        filePath: resolvedPath,
        error: (error as any).message
      });
      throw error;
    }
  }

  /**
   * Get default permissions
   */
  getDefaultPermissions(): ProcessPermissions {
    return { ...this.defaultPermissions };
  }

  /**
   * Update default permissions
   */
  updateDefaultPermissions(updates: Partial<ProcessPermissions>): void {
    this.defaultPermissions = { ...this.defaultPermissions, ...updates };
    
    this.auditLogger.log('info', 'permissions_updated', 'Default process permissions updated', true, {
      updates
    });
  }

  /**
   * Kill active process
   */
  killProcess(processId: string): boolean {
    const process = this.activeProcesses.get(processId);
    if (process) {
      process.kill('SIGTERM');
      this.activeProcesses.delete(processId);
      
      this.auditLogger.log('info', 'process_killed', `Process terminated: ${processId}`, true, {
        processId
      });
      
      return true;
    }
    return false;
  }

  /**
   * Get active processes
   */
  getActiveProcesses(): string[] {
    return Array.from(this.activeProcesses.keys());
  }

  /**
   * Setup process cleanup on application exit
   */
  private setupProcessCleanup(): void {
    const cleanup = () => {
      for (const [processId, childProcess] of Array.from(this.activeProcesses.entries())) {
        try {
          childProcess.kill('SIGTERM');
          this.auditLogger.log('info', 'process_cleanup', `Process cleaned up on exit: ${processId}`, true);
        } catch (error) {
          // Process might already be dead
        }
      }
      this.activeProcesses.clear();
    };

    process.on('exit', cleanup);
    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);
    process.on('uncaughtException', cleanup);
  }
}

// Export default instance
export const processPermissions = new ProcessPermissionsManager();
