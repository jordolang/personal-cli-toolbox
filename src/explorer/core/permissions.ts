import * as fs from 'fs/promises';
import * as os from 'os';

export class PermissionManager {
  async change(filePath: string, mode: string): Promise<void> {
    if (os.platform() === 'win32') {
      console.log('Permission changes are limited on Windows');
      return;
    }
    
    const numericMode = parseInt(mode, 8);
    await fs.chmod(filePath, numericMode);
  }

  async get(filePath: string): Promise<string> {
    const stats = await fs.stat(filePath);
    const mode = stats.mode;
    
    if (os.platform() === 'win32') {
      return this.getWindowsPermissions(stats);
    }
    
    return this.getUnixPermissions(mode);
  }

  private getUnixPermissions(mode: number): string {
    const permissions = mode.toString(8).slice(-3);
    const symbolic = this.toSymbolic(permissions);
    return `${permissions} (${symbolic})`;
  }

  private getWindowsPermissions(stats: any): string {
    const readable = 'r';
    const writable = stats.mode & 0o200 ? 'w' : '-';
    const executable = stats.mode & 0o100 ? 'x' : '-';
    return `${readable}${writable}${executable}`;
  }

  private toSymbolic(octal: string): string {
    const perms = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];
    const digits = octal.split('').map(d => parseInt(d));
    return digits.map(d => perms[d]).join('');
  }

  async changeOwner(filePath: string, uid: number, gid: number): Promise<void> {
    if (os.platform() === 'win32') {
      console.log('Owner changes are not supported on Windows');
      return;
    }
    
    await fs.chown(filePath, uid, gid);
  }

  async getOwnerInfo(filePath: string): Promise<{ uid: number; gid: number }> {
    const stats = await fs.stat(filePath);
    return {
      uid: stats.uid,
      gid: stats.gid
    };
  }
}