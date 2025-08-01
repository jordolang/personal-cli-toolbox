import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

export interface ExplorerConfig {
  defaultView: 'list' | 'grid' | 'tree';
  showHidden: boolean;
  sortBy: 'name' | 'size' | 'modified';
  imagePreview: boolean;
  textEncoding: string;
  maxPreviewSize: number;
  bookmarks: { name: string; path: string }[];
  recentPaths: string[];
  networkConnections: {
    name: string;
    url: string;
    type: 'ftp' | 'smb' | 'webdav' | 'nfs';
  }[];
}

export class ConfigManager {
  private configPath: string;
  private config: ExplorerConfig;

  constructor() {
    this.configPath = path.join(os.homedir(), '.vibe-explorer', 'config.json');
    this.config = this.getDefaultConfig();
  }

  private getDefaultConfig(): ExplorerConfig {
    return {
      defaultView: 'list',
      showHidden: false,
      sortBy: 'name',
      imagePreview: true,
      textEncoding: 'utf-8',
      maxPreviewSize: 1024 * 1024, // 1MB
      bookmarks: [],
      recentPaths: [],
      networkConnections: []
    };
  }

  async load(): Promise<void> {
    try {
      const data = await fs.readFile(this.configPath, 'utf-8');
      const loaded = JSON.parse(data);
      this.config = { ...this.getDefaultConfig(), ...loaded };
    } catch (error) {
      // Use defaults if config doesn't exist
      await this.save();
    }
  }

  async save(): Promise<void> {
    await fs.mkdir(path.dirname(this.configPath), { recursive: true });
    await fs.writeFile(this.configPath, JSON.stringify(this.config, null, 2));
  }

  get(key: keyof ExplorerConfig): any {
    return this.config[key];
  }

  set<K extends keyof ExplorerConfig>(key: K, value: ExplorerConfig[K]): void {
    this.config[key] = value;
  }

  addBookmark(name: string, path: string): void {
    const existing = this.config.bookmarks.findIndex(b => b.path === path);
    if (existing >= 0) {
      this.config.bookmarks[existing].name = name;
    } else {
      this.config.bookmarks.push({ name, path });
    }
  }

  removeBookmark(path: string): void {
    this.config.bookmarks = this.config.bookmarks.filter(b => b.path !== path);
  }

  addRecentPath(path: string): void {
    const index = this.config.recentPaths.indexOf(path);
    if (index >= 0) {
      this.config.recentPaths.splice(index, 1);
    }
    this.config.recentPaths.unshift(path);
    
    // Keep only last 20 recent paths
    if (this.config.recentPaths.length > 20) {
      this.config.recentPaths = this.config.recentPaths.slice(0, 20);
    }
  }

  addNetworkConnection(name: string, url: string, type: ExplorerConfig['networkConnections'][0]['type']): void {
    const existing = this.config.networkConnections.findIndex(c => c.url === url);
    if (existing >= 0) {
      this.config.networkConnections[existing] = { name, url, type };
    } else {
      this.config.networkConnections.push({ name, url, type });
    }
  }

  removeNetworkConnection(url: string): void {
    this.config.networkConnections = this.config.networkConnections.filter(c => c.url !== url);
  }

  getBookmarks(): ExplorerConfig['bookmarks'] {
    return [...this.config.bookmarks];
  }

  getRecentPaths(): string[] {
    return [...this.config.recentPaths];
  }

  getNetworkConnections(): ExplorerConfig['networkConnections'] {
    return [...this.config.networkConnections];
  }

  reset(): void {
    this.config = this.getDefaultConfig();
  }
}