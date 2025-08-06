import { execSync, spawn } from 'child_process';
import * as os from 'os';
import * as path from 'path';

export class SystemUtils {
  private static allowedExecutables = new Set([
    // System commands
    'ls', 'dir', 'pwd', 'echo', 'cat', 'grep', 'find', 'which', 'where',
    'ps', 'top', 'df', 'du', 'free', 'uptime', 'whoami', 'id',
    // Development tools
    'node', 'npm', 'npx', 'yarn', 'pnpm',
    'git', 'python', 'python3', 'pip', 'pip3',
    'curl', 'wget', 'rsync',
    // System info commands
    'uname', 'lscpu', 'lsblk', 'systeminfo', 'ver'
  ]);

  static getSystemInfo() {
    return {
      platform: os.platform(),
      arch: os.arch(),
      nodeVersion: process.version,
      homeDir: os.homedir(),
      tmpDir: os.tmpdir(),
      totalMemory: os.totalmem(),
      freeMemory: os.freemem(),
      cpuCount: os.cpus().length,
    };
  }

  static async executeCommand(command: string, args: string[] = []): Promise<string> {
    return new Promise((resolve, reject) => {
      try {
        // Sanitize and validate command
        const sanitizedCommand = this.sanitizeInput(command);
        const sanitizedArgs = args.map(arg => this.sanitizeInput(arg));
        
        // Validate command against whitelist
        if (!this.isAllowedExecutable(sanitizedCommand)) {
          reject(new Error(`Command '${sanitizedCommand}' is not in the allowed executables whitelist`));
          return;
        }

        const child = spawn(sanitizedCommand, sanitizedArgs, {
          stdio: ['ignore', 'pipe', 'pipe'],
          shell: false,
          timeout: 30000
        });

        let stdout = '';
        let stderr = '';

        child.stdout?.on('data', (data) => {
          stdout += data.toString();
        });

        child.stderr?.on('data', (data) => {
          stderr += data.toString();
        });

        child.on('close', (code) => {
          if (code === 0) {
            resolve(stdout.trim());
          } else {
            reject(new Error(`Command failed with exit code ${code}: ${stderr}`));
          }
        });

        child.on('error', (error) => {
          reject(new Error(`Failed to execute command: ${error.message}`));
        });
      } catch (error) {
        reject(new Error(`Command execution error: ${error}`));
      }
    });
  }

  static async executeCommandSync(command: string, args: string[] = []): Promise<string> {
    try {
      // Sanitize and validate command
      const sanitizedCommand = this.sanitizeInput(command);
      const sanitizedArgs = args.map(arg => this.sanitizeInput(arg));
      
      // Validate command against whitelist
      if (!this.isAllowedExecutable(sanitizedCommand)) {
        throw new Error(`Command '${sanitizedCommand}' is not in the allowed executables whitelist`);
      }

      // For synchronous execution, we construct the command more safely
      const fullCommand = `${sanitizedCommand} ${sanitizedArgs.map(arg => `"${arg.replace(/"/g, '\\"')}"`).join(' ')}`;
      const result = execSync(fullCommand, { 
        encoding: 'utf-8',
        timeout: 30000
      });
      return result.toString().trim();
    } catch (error) {
      throw new Error(`Command failed: ${error}`);
    }
  }

  private static sanitizeInput(input: string): string {
    // Remove or escape dangerous characters
    return input
      .replace(/[;&|`$(){}\[\]<>\"'\\]/g, '') // Remove shell metacharacters
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  }

  private static isAllowedExecutable(command: string): boolean {
    // Extract base command name (remove path)
    const baseCommand = path.basename(command).toLowerCase();
    
    // Remove common extensions
    const withoutExt = baseCommand.replace(/\.(exe|cmd|bat|sh)$/i, '');
    
    return this.allowedExecutables.has(baseCommand) || this.allowedExecutables.has(withoutExt);
  }

  static isWindows(): boolean {
    return os.platform() === 'win32';
  }

  static isMacOS(): boolean {
    return os.platform() === 'darwin';
  }

  static isLinux(): boolean {
    return os.platform() === 'linux';
  }
}

export class FileUtils {
  static getConfigPath(): string {
    const homeDir = os.homedir();
    if (SystemUtils.isWindows()) {
      return path.join(homeDir, 'AppData', 'Roaming', 'personal-cli-toolbox');
    }
    return path.join(homeDir, '.config', 'personal-cli-toolbox');
  }

  static getDataPath(): string {
    const homeDir = os.homedir();
    if (SystemUtils.isWindows()) {
      return path.join(homeDir, 'AppData', 'Local', 'personal-cli-toolbox');
    }
    return path.join(homeDir, '.local', 'share', 'personal-cli-toolbox');
  }

  static sanitizePath(inputPath: string): string {
    // Normalize and resolve the path safely
    const normalizedPath = path.normalize(inputPath);
    
    // Prevent directory traversal attacks
    if (normalizedPath.includes('..')) {
      throw new Error('Path traversal detected in path');
    }
    
    return normalizedPath;
  }

  static escapeFileName(fileName: string): string {
    // Remove or replace dangerous characters in file names
    return fileName
      .replace(/[<>:"/\\|?*]/g, '_') // Replace invalid filename characters
      .replace(/\s+/g, '_') // Replace spaces with underscores
      .trim();
  }
}
