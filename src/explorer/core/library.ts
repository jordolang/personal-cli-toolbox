import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { Library, Playlist } from './types.js';

export class LibraryManager {
  private libraries: Map<string, Library> = new Map();
  private playlists: Map<string, Playlist> = new Map();
  private configPath: string;

  constructor() {
    this.configPath = path.join(os.homedir(), '.vibe-explorer', 'libraries.json');
    this.initializeDefaultLibraries();
  }

  private initializeDefaultLibraries(): void {
    const homeDir = os.homedir();
    
    this.libraries.set('documents', {
      name: 'Documents',
      paths: [
        path.join(homeDir, 'Documents'),
        path.join(homeDir, 'Downloads')
      ],
      type: 'documents'
    });

    this.libraries.set('images', {
      name: 'Images',
      paths: [
        path.join(homeDir, 'Pictures'),
        path.join(homeDir, 'Screenshots')
      ],
      type: 'images'
    });

    this.libraries.set('music', {
      name: 'Music',
      paths: [path.join(homeDir, 'Music')],
      type: 'music'
    });

    this.libraries.set('videos', {
      name: 'Videos',
      paths: [path.join(homeDir, 'Videos')],
      type: 'videos'
    });
  }

  async loadLibraries(): Promise<void> {
    try {
      const data = await fs.readFile(this.configPath, 'utf-8');
      const config = JSON.parse(data);
      
      if (config.libraries) {
        for (const [key, lib] of Object.entries(config.libraries)) {
          this.libraries.set(key, lib as Library);
        }
      }
      
      if (config.playlists) {
        for (const [key, playlist] of Object.entries(config.playlists)) {
          const p = playlist as any;
          this.playlists.set(key, {
            ...p,
            created: new Date(p.created),
            modified: new Date(p.modified)
          });
        }
      }
    } catch (error) {
      // Config doesn't exist yet
    }
  }

  async saveLibraries(): Promise<void> {
    const config = {
      libraries: Object.fromEntries(this.libraries),
      playlists: Object.fromEntries(this.playlists)
    };
    
    await fs.mkdir(path.dirname(this.configPath), { recursive: true });
    await fs.writeFile(this.configPath, JSON.stringify(config, null, 2));
  }

  createLibrary(name: string, paths: string[], type: Library['type'] = 'custom'): void {
    const key = name.toLowerCase().replace(/\s+/g, '_');
    this.libraries.set(key, {
      name,
      paths,
      type
    });
  }

  addPathToLibrary(libraryKey: string, path: string): void {
    const library = this.libraries.get(libraryKey);
    if (library && !library.paths.includes(path)) {
      library.paths.push(path);
    }
  }

  removePathFromLibrary(libraryKey: string, path: string): void {
    const library = this.libraries.get(libraryKey);
    if (library) {
      library.paths = library.paths.filter(p => p !== path);
    }
  }

  getLibrary(key: string): Library | undefined {
    return this.libraries.get(key);
  }

  getAllLibraries(): Library[] {
    return Array.from(this.libraries.values());
  }

  async getLibraryFiles(libraryKey: string, extensions?: string[]): Promise<string[]> {
    const library = this.libraries.get(libraryKey);
    if (!library) return [];
    
    const files: string[] = [];
    
    for (const libPath of library.paths) {
      try {
        const pathFiles = await this.scanDirectory(libPath, extensions);
        files.push(...pathFiles);
      } catch (error) {
        // Path doesn't exist or not accessible
      }
    }
    
    return files;
  }

  private async scanDirectory(dirPath: string, extensions?: string[]): Promise<string[]> {
    const files: string[] = [];
    
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        
        if (entry.isDirectory()) {
          const subFiles = await this.scanDirectory(fullPath, extensions);
          files.push(...subFiles);
        } else if (entry.isFile()) {
          if (!extensions || extensions.some(ext => entry.name.endsWith(ext))) {
            files.push(fullPath);
          }
        }
      }
    } catch (error) {
      // Skip inaccessible directories
    }
    
    return files;
  }

  createPlaylist(name: string, files: string[] = []): void {
    const key = name.toLowerCase().replace(/\s+/g, '_');
    const now = new Date();
    
    this.playlists.set(key, {
      name,
      files,
      created: now,
      modified: now
    });
  }

  addToPlaylist(playlistKey: string, files: string[]): void {
    const playlist = this.playlists.get(playlistKey);
    if (playlist) {
      playlist.files.push(...files);
      playlist.modified = new Date();
    }
  }

  removeFromPlaylist(playlistKey: string, files: string[]): void {
    const playlist = this.playlists.get(playlistKey);
    if (playlist) {
      playlist.files = playlist.files.filter(f => !files.includes(f));
      playlist.modified = new Date();
    }
  }

  getPlaylist(key: string): Playlist | undefined {
    return this.playlists.get(key);
  }

  getAllPlaylists(): Playlist[] {
    return Array.from(this.playlists.values());
  }

  deleteLibrary(key: string): void {
    this.libraries.delete(key);
  }

  deletePlaylist(key: string): void {
    this.playlists.delete(key);
  }
}