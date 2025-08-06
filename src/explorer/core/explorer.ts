import * as fs from 'fs/promises';
import * as path from 'path';
import { FileSystem, FileEntry, ExplorerOptions, FileOperation } from './types.js';
import { LocalFileSystem } from './local-fs.js';
import { FTPFileSystem } from '../network/ftp.js';
import { SMBFileSystem } from '../network/smb.js';
import { WebDAVFileSystem } from '../network/webdav.js';
import { NFSFileSystem } from '../network/nfs.js';
import { FilePreview } from '../preview/preview.js';
import { PermissionManager } from './permissions.js';
import { ClipboardManager } from './clipboard.js';

export class FileExplorer {
  private fileSystem: FileSystem;
  private currentPath: string;
  private options: ExplorerOptions;
  private filePreview: FilePreview;
  private permissions: PermissionManager;
  private clipboard: ClipboardManager;
  private history: string[] = [];
  private historyIndex: number = -1;

  constructor(options: ExplorerOptions = {}) {
    this.options = {
      showHidden: false,
      viewMode: 'list',
      sortBy: 'name',
      ...options
    };
    
    this.currentPath = options.startPath || process.cwd();
    this.fileSystem = this.getFileSystem(this.currentPath);
    this.filePreview = new FilePreview();
    this.permissions = new PermissionManager();
    this.clipboard = new ClipboardManager();
  }

  private getFileSystem(path: string): FileSystem {
    if (path.startsWith('ftp://')) {
      return new FTPFileSystem(path);
    } else if (path.startsWith('smb://')) {
      return new SMBFileSystem(path);
    } else if (path.startsWith('webdav://')) {
      return new WebDAVFileSystem(path);
    } else if (path.startsWith('nfs://')) {
      return new NFSFileSystem(path);
    } else {
      return new LocalFileSystem();
    }
  }

  async listDirectory(dirPath?: string): Promise<FileEntry[]> {
    const targetPath = dirPath || this.currentPath;
    let entries = await this.fileSystem.list(targetPath);
    
    if (!this.options.showHidden) {
      entries = entries.filter(entry => !entry.name.startsWith('.'));
    }
    
    return this.sortEntries(entries);
  }

  private sortEntries(entries: FileEntry[]): FileEntry[] {
    return entries.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) {
        return a.isDirectory ? -1 : 1;
      }
      
      switch (this.options.sortBy) {
        case 'size':
          return (b.size || 0) - (a.size || 0);
        case 'modified':
          return (b.modified?.getTime() || 0) - (a.modified?.getTime() || 0);
        case 'name':
        default:
          return a.name.localeCompare(b.name);
      }
    });
  }

  async navigate(targetPath: string): Promise<void> {
    const newPath = path.isAbsolute(targetPath) 
      ? targetPath 
      : path.join(this.currentPath, targetPath);
    
    const stats = await this.fileSystem.stat(newPath);
    if (!stats.isDirectory) {
      throw new Error('Target is not a directory');
    }
    
    this.addToHistory(this.currentPath);
    this.currentPath = newPath;
    
    const newFileSystem = this.getFileSystem(newPath);
    if (newFileSystem !== this.fileSystem) {
      this.fileSystem = newFileSystem;
    }
  }

  private addToHistory(path: string): void {
    if (this.historyIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIndex + 1);
    }
    this.history.push(path);
    this.historyIndex++;
  }

  async goBack(): Promise<boolean> {
    if (this.historyIndex > 0) {
      this.historyIndex--;
      this.currentPath = this.history[this.historyIndex];
      return true;
    }
    return false;
  }

  async goForward(): Promise<boolean> {
    if (this.historyIndex < this.history.length - 1) {
      this.historyIndex++;
      this.currentPath = this.history[this.historyIndex];
      return true;
    }
    return false;
  }

  async copy(sourcePaths: string[]): Promise<void> {
    const fullPaths = sourcePaths.map(p => 
      path.isAbsolute(p) ? p : path.join(this.currentPath, p)
    );
    await this.clipboard.copy(fullPaths);
  }

  async cut(sourcePaths: string[]): Promise<void> {
    const fullPaths = sourcePaths.map(p => 
      path.isAbsolute(p) ? p : path.join(this.currentPath, p)
    );
    await this.clipboard.cut(fullPaths);
  }

  async paste(): Promise<void> {
    const operation = this.clipboard.getOperation();
    if (!operation) {
      throw new Error('Nothing to paste');
    }
    
    for (const sourcePath of operation.paths) {
      const fileName = path.basename(sourcePath);
      const targetPath = path.join(this.currentPath, fileName);
      
      if (operation.type === 'copy') {
        await this.fileSystem.copy(sourcePath, targetPath);
      } else {
        await this.fileSystem.move(sourcePath, targetPath);
      }
    }
    
    if (operation.type === 'cut') {
      this.clipboard.clear();
    }
  }

  async delete(targetPaths: string[]): Promise<void> {
    for (const targetPath of targetPaths) {
      const fullPath = path.isAbsolute(targetPath) 
        ? targetPath 
        : path.join(this.currentPath, targetPath);
      await this.fileSystem.delete(fullPath);
    }
  }

  async createDirectory(name: string): Promise<void> {
    const fullPath = path.join(this.currentPath, name);
    await this.fileSystem.mkdir(fullPath);
  }

  async rename(oldName: string, newName: string): Promise<void> {
    const oldPath = path.join(this.currentPath, oldName);
    const newPath = path.join(this.currentPath, newName);
    await this.fileSystem.move(oldPath, newPath);
  }

  async preview(filePath: string, type?: string): Promise<string> {
    const fullPath = path.isAbsolute(filePath) 
      ? filePath 
      : path.join(this.currentPath, filePath);
    
    const content = await this.fileSystem.read(fullPath);
    return this.filePreview.generate(fullPath, content, type);
  }

  async changePermissions(filePath: string, mode: string): Promise<void> {
    const fullPath = path.isAbsolute(filePath) 
      ? filePath 
      : path.join(this.currentPath, filePath);
    await this.permissions.change(fullPath, mode);
  }

  async getPermissions(filePath: string): Promise<string> {
    const fullPath = path.isAbsolute(filePath) 
      ? filePath 
      : path.join(this.currentPath, filePath);
    return this.permissions.get(fullPath);
  }

  toggleHidden(): void {
    this.options.showHidden = !this.options.showHidden;
  }

  setViewMode(mode: 'list' | 'grid' | 'tree'): void {
    this.options.viewMode = mode;
  }

  setSortBy(sortBy: 'name' | 'size' | 'modified'): void {
    this.options.sortBy = sortBy;
  }

  getCurrentPath(): string {
    return this.currentPath;
  }

  getOptions(): ExplorerOptions {
    return { ...this.options };
  }

  async browse(targetPath: string, options: any = {}): Promise<void> {
    const explorer = new FileExplorer({ startPath: targetPath });
    const entries = await explorer.listDirectory();
    
    for (const entry of entries) {
      const type = entry.isDirectory ? 'DIR' : 'FILE';
      const size = entry.size ? `${(entry.size / 1024).toFixed(2)}KB` : '-';
      const modified = entry.modified ? entry.modified.toISOString().split('T')[0] : '-';
      console.log(`[${type}] ${entry.name.padEnd(40)} ${size.padStart(10)} ${modified}`);
    }
  }
}