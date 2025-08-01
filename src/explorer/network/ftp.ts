import { FileSystem, FileEntry, NetworkCredentials } from '../core/types.js';
import * as ftp from 'basic-ftp';
import * as path from 'path';

export class FTPFileSystem implements FileSystem {
  private client: ftp.Client;
  private credentials: NetworkCredentials;
  private connected: boolean = false;

  constructor(url: string) {
    this.client = new ftp.Client();
    this.credentials = this.parseUrl(url);
  }

  private parseUrl(url: string): NetworkCredentials {
    const parsed = new URL(url);
    return {
      host: parsed.hostname,
      port: parsed.port ? parseInt(parsed.port) : 21,
      username: parsed.username || 'anonymous',
      password: parsed.password || 'anonymous@'
    };
  }

  private async connect(): Promise<void> {
    if (!this.connected) {
      await this.client.access({
        host: this.credentials.host!,
        port: this.credentials.port,
        user: this.credentials.username,
        password: this.credentials.password,
        secure: false
      });
      this.connected = true;
    }
  }

  async list(dirPath: string): Promise<FileEntry[]> {
    await this.connect();
    const files = await this.client.list(dirPath);
    
    return files.map(file => ({
      name: file.name,
      path: path.join(dirPath, file.name),
      isDirectory: file.type === ftp.FileType.Directory,
      size: file.size,
      modified: file.modifiedAt,
      permissions: file.permissions || undefined
    }));
  }

  async stat(filePath: string): Promise<FileEntry> {
    await this.connect();
    const dir = path.dirname(filePath);
    const name = path.basename(filePath);
    const files = await this.client.list(dir);
    
    const file = files.find(f => f.name === name);
    if (!file) {
      throw new Error(`File not found: ${filePath}`);
    }
    
    return {
      name: file.name,
      path: filePath,
      isDirectory: file.type === ftp.FileType.Directory,
      size: file.size,
      modified: file.modifiedAt,
      permissions: file.permissions || undefined
    };
  }

  async read(filePath: string): Promise<Buffer> {
    await this.connect();
    const chunks: Buffer[] = [];
    
    await this.client.downloadTo(
      (chunk: Buffer) => chunks.push(chunk),
      filePath
    );
    
    return Buffer.concat(chunks);
  }

  async write(filePath: string, content: Buffer): Promise<void> {
    await this.connect();
    await this.client.uploadFrom(content, filePath);
  }

  async copy(source: string, destination: string): Promise<void> {
    const content = await this.read(source);
    await this.write(destination, content);
  }

  async move(source: string, destination: string): Promise<void> {
    await this.connect();
    await this.client.rename(source, destination);
  }

  async delete(filePath: string): Promise<void> {
    await this.connect();
    const stats = await this.stat(filePath);
    
    if (stats.isDirectory) {
      await this.client.removeDir(filePath);
    } else {
      await this.client.remove(filePath);
    }
  }

  async mkdir(dirPath: string): Promise<void> {
    await this.connect();
    await this.client.ensureDir(dirPath);
  }

  async exists(filePath: string): Promise<boolean> {
    try {
      await this.stat(filePath);
      return true;
    } catch {
      return false;
    }
  }

  async disconnect(): Promise<void> {
    if (this.connected) {
      this.client.close();
      this.connected = false;
    }
  }
}