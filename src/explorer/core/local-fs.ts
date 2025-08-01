import * as fs from 'fs/promises';
import * as path from 'path';
import { FileSystem, FileEntry } from './types.js';

export class LocalFileSystem implements FileSystem {
  async list(dirPath: string): Promise<FileEntry[]> {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const fileEntries: FileEntry[] = [];
    
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      try {
        const stats = await fs.stat(fullPath);
        fileEntries.push({
          name: entry.name,
          path: fullPath,
          isDirectory: entry.isDirectory(),
          size: stats.size,
          modified: stats.mtime,
          permissions: stats.mode.toString(8).slice(-3),
          isHidden: entry.name.startsWith('.'),
          isSymlink: entry.isSymbolicLink()
        });
      } catch (error) {
        fileEntries.push({
          name: entry.name,
          path: fullPath,
          isDirectory: entry.isDirectory(),
          isHidden: entry.name.startsWith('.')
        });
      }
    }
    
    return fileEntries;
  }

  async stat(filePath: string): Promise<FileEntry> {
    const stats = await fs.stat(filePath);
    const name = path.basename(filePath);
    
    return {
      name,
      path: filePath,
      isDirectory: stats.isDirectory(),
      size: stats.size,
      modified: stats.mtime,
      permissions: stats.mode.toString(8).slice(-3),
      isHidden: name.startsWith('.'),
      isSymlink: stats.isSymbolicLink()
    };
  }

  async read(filePath: string): Promise<Buffer> {
    return await fs.readFile(filePath);
  }

  async write(filePath: string, content: Buffer): Promise<void> {
    await fs.writeFile(filePath, content);
  }

  async copy(source: string, destination: string): Promise<void> {
    const stats = await fs.stat(source);
    
    if (stats.isDirectory()) {
      await this.copyDirectory(source, destination);
    } else {
      await fs.copyFile(source, destination);
    }
  }

  private async copyDirectory(source: string, destination: string): Promise<void> {
    await fs.mkdir(destination, { recursive: true });
    const entries = await fs.readdir(source, { withFileTypes: true });
    
    for (const entry of entries) {
      const srcPath = path.join(source, entry.name);
      const destPath = path.join(destination, entry.name);
      
      if (entry.isDirectory()) {
        await this.copyDirectory(srcPath, destPath);
      } else {
        await fs.copyFile(srcPath, destPath);
      }
    }
  }

  async move(source: string, destination: string): Promise<void> {
    await fs.rename(source, destination);
  }

  async delete(filePath: string): Promise<void> {
    const stats = await fs.stat(filePath);
    
    if (stats.isDirectory()) {
      await fs.rm(filePath, { recursive: true, force: true });
    } else {
      await fs.unlink(filePath);
    }
  }

  async mkdir(dirPath: string): Promise<void> {
    await fs.mkdir(dirPath, { recursive: true });
  }

  async exists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}