import * as path from 'path';
import * as fs from 'fs/promises';
import * as os from 'os';

export interface FileSystemItem {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  modified?: Date;
  extension?: string;
  isMusic?: boolean;
  isHidden?: boolean;
  permissions?: string;
}

export interface NavigationState {
  currentPath: string;
  items: FileSystemItem[];
  history: string[];
  historyIndex: number;
  favorites: string[];
}

export class FileNavigator {
  private state: NavigationState;
  private musicExtensions = ['.mp3', '.m4a', '.flac', '.wav', '.ogg', '.opus', '.aac', '.wma', '.mp4', '.webm'];
  
  constructor(initialPath?: string) {
    this.state = {
      currentPath: initialPath || os.homedir(),
      items: [],
      history: [initialPath || os.homedir()],
      historyIndex: 0,
      favorites: this.loadFavorites()
    };
  }

  async navigate(targetPath: string): Promise<FileSystemItem[]> {
    try {
      // Resolve the path
      const resolvedPath = path.resolve(this.state.currentPath, targetPath);
      
      // Check if path exists and is accessible
      const stats = await fs.stat(resolvedPath);
      if (!stats.isDirectory()) {
        throw new Error('Path is not a directory');
      }

      // Read directory contents
      const items = await this.readDirectory(resolvedPath);
      
      // Update state
      this.state.currentPath = resolvedPath;
      this.state.items = items;
      
      // Update history
      if (this.state.historyIndex < this.state.history.length - 1) {
        // Remove forward history when navigating to a new path
        this.state.history = this.state.history.slice(0, this.state.historyIndex + 1);
      }
      this.state.history.push(resolvedPath);
      this.state.historyIndex++;
      
      return items;
    } catch (error) {
      throw new Error(`Failed to navigate to ${targetPath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async navigateUp(): Promise<FileSystemItem[]> {
    const parentPath = path.dirname(this.state.currentPath);
    if (parentPath !== this.state.currentPath) {
      return this.navigate(parentPath);
    }
    return this.state.items;
  }

  async navigateBack(): Promise<FileSystemItem[]> {
    if (this.state.historyIndex > 0) {
      this.state.historyIndex--;
      const previousPath = this.state.history[this.state.historyIndex];
      if (previousPath) {
        const items = await this.readDirectory(previousPath);
        this.state.currentPath = previousPath;
        this.state.items = items;
        return items;
      }
    }
    return this.state.items;
  }

  async navigateForward(): Promise<FileSystemItem[]> {
    if (this.state.historyIndex < this.state.history.length - 1) {
      this.state.historyIndex++;
      const nextPath = this.state.history[this.state.historyIndex];
      if (nextPath) {
        const items = await this.readDirectory(nextPath);
        this.state.currentPath = nextPath;
        this.state.items = items;
        return items;
      }
    }
    return this.state.items;
  }

  async refresh(): Promise<FileSystemItem[]> {
    const items = await this.readDirectory(this.state.currentPath);
    this.state.items = items;
    return items;
  }

  async search(query: string, recursive: boolean = false): Promise<FileSystemItem[]> {
    const results: FileSystemItem[] = [];
    const searchLower = query.toLowerCase();
    
    const searchDirectory = async (dirPath: string, depth: number = 0): Promise<void> => {
      if (depth > 10) return; // Limit recursion depth
      
      try {
        const items = await this.readDirectory(dirPath);
        
        for (const item of items) {
          if (item.name.toLowerCase().includes(searchLower)) {
            results.push(item);
          }
          
          if (recursive && item.type === 'directory' && !item.isHidden) {
            await searchDirectory(item.path, depth + 1);
          }
        }
      } catch (error) {
        // Skip inaccessible directories
      }
    };
    
    await searchDirectory(this.state.currentPath);
    return results;
  }

  async getMusicFiles(recursive: boolean = true): Promise<FileSystemItem[]> {
    const musicFiles: FileSystemItem[] = [];
    
    const scanDirectory = async (dirPath: string, depth: number = 0): Promise<void> => {
      if (depth > 10) return; // Limit recursion depth
      
      try {
        const items = await this.readDirectory(dirPath);
        
        for (const item of items) {
          if (item.type === 'file' && item.isMusic) {
            musicFiles.push(item);
          } else if (recursive && item.type === 'directory' && !item.isHidden) {
            await scanDirectory(item.path, depth + 1);
          }
        }
      } catch (error) {
        // Skip inaccessible directories
      }
    };
    
    await scanDirectory(this.state.currentPath);
    return musicFiles;
  }

  async createDirectory(name: string): Promise<void> {
    const newPath = path.join(this.state.currentPath, name);
    await fs.mkdir(newPath, { recursive: true });
    await this.refresh();
  }

  async renameItem(oldName: string, newName: string): Promise<void> {
    const oldPath = path.join(this.state.currentPath, oldName);
    const newPath = path.join(this.state.currentPath, newName);
    await fs.rename(oldPath, newPath);
    await this.refresh();
  }

  async deleteItem(name: string): Promise<void> {
    const itemPath = path.join(this.state.currentPath, name);
    const stats = await fs.stat(itemPath);
    
    if (stats.isDirectory()) {
      await fs.rmdir(itemPath, { recursive: true });
    } else {
      await fs.unlink(itemPath);
    }
    
    await this.refresh();
  }

  async moveItem(sourcePath: string, destinationDir: string): Promise<void> {
    const fileName = path.basename(sourcePath);
    const destinationPath = path.join(destinationDir, fileName);
    await fs.rename(sourcePath, destinationPath);
    await this.refresh();
  }

  async copyItem(sourcePath: string, destinationDir: string): Promise<void> {
    const fileName = path.basename(sourcePath);
    const destinationPath = path.join(destinationDir, fileName);
    
    const stats = await fs.stat(sourcePath);
    if (stats.isDirectory()) {
      await this.copyDirectory(sourcePath, destinationPath);
    } else {
      await fs.copyFile(sourcePath, destinationPath);
    }
    
    await this.refresh();
  }

  addFavorite(dirPath?: string): void {
    const pathToAdd = dirPath || this.state.currentPath;
    if (!this.state.favorites.includes(pathToAdd)) {
      this.state.favorites.push(pathToAdd);
      this.saveFavorites();
    }
  }

  removeFavorite(dirPath: string): void {
    this.state.favorites = this.state.favorites.filter(fav => fav !== dirPath);
    this.saveFavorites();
  }

  getFavorites(): string[] {
    return [...this.state.favorites];
  }

  getCurrentPath(): string {
    return this.state.currentPath;
  }

  getCurrentItems(): FileSystemItem[] {
    return [...this.state.items];
  }

  getCommonDirectories(): { name: string; path: string }[] {
    const dirs = [
      { name: 'Home', path: os.homedir() },
      { name: 'Desktop', path: path.join(os.homedir(), 'Desktop') },
      { name: 'Documents', path: path.join(os.homedir(), 'Documents') },
      { name: 'Downloads', path: path.join(os.homedir(), 'Downloads') },
      { name: 'Music', path: path.join(os.homedir(), 'Music') },
    ];

    // Add Windows-specific directories
    if (process.platform === 'win32') {
      dirs.push(
        { name: 'C:\\', path: 'C:\\' },
        { name: 'D:\\', path: 'D:\\' }
      );
    } else {
      dirs.push({ name: 'Root', path: '/' });
    }

    return dirs;
  }

  private async readDirectory(dirPath: string): Promise<FileSystemItem[]> {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const items: FileSystemItem[] = [];
    
    for (const entry of entries) {
      try {
        const fullPath = path.join(dirPath, entry.name);
        const stats = await fs.stat(fullPath);
        
        const item: FileSystemItem = {
          name: entry.name,
          path: fullPath,
          type: entry.isDirectory() ? 'directory' : 'file',
          size: stats.size,
          modified: stats.mtime,
          isHidden: entry.name.startsWith('.')
        };
        
        if (entry.isFile()) {
          item.extension = path.extname(entry.name).toLowerCase();
          item.isMusic = this.musicExtensions.includes(item.extension);
        }
        
        items.push(item);
      } catch (error) {
        // Skip items that can't be accessed
      }
    }
    
    // Sort: directories first, then by name
    items.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'directory' ? -1 : 1;
      }
      return a.name.localeCompare(b.name, undefined, { numeric: true });
    });
    
    return items;
  }

  private async copyDirectory(source: string, destination: string): Promise<void> {
    await fs.mkdir(destination, { recursive: true });
    const entries = await fs.readdir(source, { withFileTypes: true });
    
    for (const entry of entries) {
      const sourcePath = path.join(source, entry.name);
      const destPath = path.join(destination, entry.name);
      
      if (entry.isDirectory()) {
        await this.copyDirectory(sourcePath, destPath);
      } else {
        await fs.copyFile(sourcePath, destPath);
      }
    }
  }

  private loadFavorites(): string[] {
    // In a real implementation, load from a config file
    return [];
  }

  private saveFavorites(): void {
    // In a real implementation, save to a config file
  }

  formatFileSize(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  }

  getFileIcon(item: FileSystemItem): string {
    if (item.type === 'directory') {
      return '📁';
    }
    
    if (item.isMusic) {
      return '🎵';
    }
    
    const iconMap: { [key: string]: string } = {
      '.txt': '📄',
      '.pdf': '📕',
      '.doc': '📘',
      '.docx': '📘',
      '.jpg': '🖼️',
      '.jpeg': '🖼️',
      '.png': '🖼️',
      '.gif': '🖼️',
      '.zip': '📦',
      '.rar': '📦',
      '.7z': '📦',
      '.exe': '⚙️',
      '.js': '📜',
      '.ts': '📜',
      '.json': '📋',
      '.xml': '📋',
      '.html': '🌐',
      '.css': '🎨'
    };
    
    return iconMap[item.extension || ''] || '📄';
  }
}