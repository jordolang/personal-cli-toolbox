import { FileSystem, FileEntry, NetworkCredentials } from '../core/types.js';
import { createClient, WebDAVClient } from 'webdav';
import * as path from 'path';

export class WebDAVFileSystem implements FileSystem {
  private client: WebDAVClient;
  private credentials: NetworkCredentials;

  constructor(url: string) {
    const parsed = new URL(url);
    this.credentials = {
      host: `${parsed.protocol}//${parsed.host}`,
      username: parsed.username || '',
      password: parsed.password || ''
    };
    
    this.client = createClient(this.credentials.host!, {
      username: this.credentials.username,
      password: this.credentials.password
    });
  }

  async list(dirPath: string): Promise<FileEntry[]> {
    const items = await this.client.getDirectoryContents(dirPath);
    
    if (!Array.isArray(items)) {
      return [];
    }
    
    return items.map((item: any) => ({
      name: path.basename(item.filename),
      path: item.filename,
      isDirectory: item.type === 'directory',
      size: item.size || 0,
      modified: item.lastmod ? new Date(item.lastmod) : undefined,
      isHidden: path.basename(item.filename).startsWith('.')
    }));
  }

  async stat(filePath: string): Promise<FileEntry> {
    const stat = await this.client.stat(filePath);
    
    if (typeof stat === 'string' || !stat) {
      throw new Error(`Cannot stat file: ${filePath}`);
    }
    
    return {
      name: path.basename(stat.filename),
      path: stat.filename,
      isDirectory: stat.type === 'directory',
      size: stat.size || 0,
      modified: stat.lastmod ? new Date(stat.lastmod) : undefined,
      isHidden: path.basename(stat.filename).startsWith('.')
    };
  }

  async read(filePath: string): Promise<Buffer> {
    const content = await this.client.getFileContents(filePath);
    
    if (content instanceof ArrayBuffer) {
      return Buffer.from(content);
    } else if (typeof content === 'string') {
      return Buffer.from(content);
    } else {
      return content as Buffer;
    }
  }

  async write(filePath: string, content: Buffer): Promise<void> {
    await this.client.putFileContents(filePath, content);
  }

  async copy(source: string, destination: string): Promise<void> {
    await this.client.copyFile(source, destination);
  }

  async move(source: string, destination: string): Promise<void> {
    await this.client.moveFile(source, destination);
  }

  async delete(filePath: string): Promise<void> {
    await this.client.deleteFile(filePath);
  }

  async mkdir(dirPath: string): Promise<void> {
    await this.client.createDirectory(dirPath);
  }

  async exists(filePath: string): Promise<boolean> {
    return await this.client.exists(filePath);
  }
}