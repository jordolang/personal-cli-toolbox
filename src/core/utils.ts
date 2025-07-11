import { execSync } from 'child_process';
import * as os from 'os';

export class SystemUtils {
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

  static async executeCommand(command: string): Promise<string> {
    try {
      const result = execSync(command, { encoding: 'utf-8' });
      return result.toString().trim();
    } catch (error) {
      throw new Error(`Command failed: ${error}`);
    }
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
      return `${homeDir}\\AppData\\Roaming\\personal-cli-toolbox`;
    }
    return `${homeDir}/.config/personal-cli-toolbox`;
  }

  static getDataPath(): string {
    const homeDir = os.homedir();
    if (SystemUtils.isWindows()) {
      return `${homeDir}\\AppData\\Local\\personal-cli-toolbox`;
    }
    return `${homeDir}/.local/share/personal-cli-toolbox`;
  }
}
