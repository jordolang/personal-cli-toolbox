import * as path from 'path';
import * as fs from 'fs/promises';
import * as os from 'os';
import { MusicMetadata } from './metadata-service';

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  tracks: PlaylistTrack[];
  created: Date;
  modified: Date;
  imageUrl?: string;
  duration?: number;
  trackCount: number;
}

export interface PlaylistTrack {
  id: string;
  filePath: string;
  title: string;
  artist: string;
  album?: string;
  duration?: number;
  addedAt: Date;
  metadata?: MusicMetadata;
}

export interface PlaylistExport {
  format: 'm3u' | 'm3u8' | 'pls' | 'json';
  content: string;
}

export class PlaylistManager {
  private playlists: Map<string, Playlist> = new Map();
  private playlistsDir: string;

  constructor(customDir?: string) {
    this.playlistsDir = customDir || path.join(os.homedir(), '.cli-music-player', 'playlists');
    this.ensurePlaylistsDirectory();
    this.loadPlaylists();
  }

  async createPlaylist(name: string, description?: string): Promise<Playlist> {
    const playlist: Playlist = {
      id: this.generateId(),
      name,
      tracks: [],
      created: new Date(),
      modified: new Date(),
      trackCount: 0
    };
    
    if (description !== undefined) {
      playlist.description = description;
    }

    this.playlists.set(playlist.id, playlist);
    await this.savePlaylist(playlist);
    
    return playlist;
  }

  async addTrack(playlistId: string, track: MusicMetadata | string): Promise<void> {
    const playlist = this.playlists.get(playlistId);
    if (!playlist) {
      throw new Error('Playlist not found');
    }

    let playlistTrack: PlaylistTrack;
    
    if (typeof track === 'string') {
      // Just a file path
      const fileName = path.basename(track, path.extname(track));
      playlistTrack = {
        id: this.generateId(),
        filePath: track,
        title: fileName,
        artist: 'Unknown Artist',
        addedAt: new Date()
      };
    } else {
      // Full metadata
      playlistTrack = {
        id: this.generateId(),
        filePath: track.filePath,
        title: track.title,
        artist: track.artist,
        addedAt: new Date(),
        metadata: track
      };
      
      if (track.album !== undefined) {
        playlistTrack.album = track.album;
      }
      if (track.duration !== undefined) {
        playlistTrack.duration = track.duration;
      }
    }

    playlist.tracks.push(playlistTrack);
    playlist.trackCount = playlist.tracks.length;
    playlist.modified = new Date();
    playlist.duration = this.calculatePlaylistDuration(playlist);

    await this.savePlaylist(playlist);
  }

  async removeTrack(playlistId: string, trackId: string): Promise<void> {
    const playlist = this.playlists.get(playlistId);
    if (!playlist) {
      throw new Error('Playlist not found');
    }

    playlist.tracks = playlist.tracks.filter(track => track.id !== trackId);
    playlist.trackCount = playlist.tracks.length;
    playlist.modified = new Date();
    playlist.duration = this.calculatePlaylistDuration(playlist);

    await this.savePlaylist(playlist);
  }

  async reorderTracks(playlistId: string, fromIndex: number, toIndex: number): Promise<void> {
    const playlist = this.playlists.get(playlistId);
    if (!playlist) {
      throw new Error('Playlist not found');
    }

    if (fromIndex < 0 || fromIndex >= playlist.tracks.length || 
        toIndex < 0 || toIndex >= playlist.tracks.length) {
      throw new Error('Invalid track indices');
    }

    const [movedTrack] = playlist.tracks.splice(fromIndex, 1);
    if (movedTrack) {
      playlist.tracks.splice(toIndex, 0, movedTrack);
    }
    playlist.modified = new Date();

    await this.savePlaylist(playlist);
  }

  async deletePlaylist(playlistId: string): Promise<void> {
    const playlist = this.playlists.get(playlistId);
    if (!playlist) {
      throw new Error('Playlist not found');
    }

    this.playlists.delete(playlistId);
    const filePath = path.join(this.playlistsDir, `${playlistId}.json`);
    
    try {
      await fs.unlink(filePath);
    } catch (error) {
      console.error('Failed to delete playlist file:', error);
    }
  }

  async renamePlaylist(playlistId: string, newName: string): Promise<void> {
    const playlist = this.playlists.get(playlistId);
    if (!playlist) {
      throw new Error('Playlist not found');
    }

    playlist.name = newName;
    playlist.modified = new Date();
    
    await this.savePlaylist(playlist);
  }

  getPlaylist(playlistId: string): Playlist | undefined {
    return this.playlists.get(playlistId);
  }

  getAllPlaylists(): Playlist[] {
    return Array.from(this.playlists.values()).sort((a, b) => 
      b.modified.getTime() - a.modified.getTime()
    );
  }

  searchPlaylists(query: string): Playlist[] {
    const searchLower = query.toLowerCase();
    return this.getAllPlaylists().filter(playlist => 
      playlist.name.toLowerCase().includes(searchLower) ||
      playlist.description?.toLowerCase().includes(searchLower) ||
      playlist.tracks.some(track => 
        track.title.toLowerCase().includes(searchLower) ||
        track.artist.toLowerCase().includes(searchLower) ||
        track.album?.toLowerCase().includes(searchLower)
      )
    );
  }

  async exportPlaylist(playlistId: string, format: 'm3u' | 'm3u8' | 'pls' | 'json'): Promise<PlaylistExport> {
    const playlist = this.playlists.get(playlistId);
    if (!playlist) {
      throw new Error('Playlist not found');
    }

    let content: string;

    switch (format) {
      case 'm3u':
      case 'm3u8':
        content = this.generateM3U(playlist, format === 'm3u8');
        break;
      
      case 'pls':
        content = this.generatePLS(playlist);
        break;
      
      case 'json':
        content = JSON.stringify(playlist, null, 2);
        break;
      
      default:
        throw new Error('Unsupported export format');
    }

    return { format, content };
  }

  async importPlaylist(filePath: string, name?: string): Promise<Playlist> {
    const ext = path.extname(filePath).toLowerCase();
    const content = await fs.readFile(filePath, 'utf-8');
    
    let tracks: string[] = [];

    switch (ext) {
      case '.m3u':
      case '.m3u8':
        tracks = this.parseM3U(content);
        break;
      
      case '.pls':
        tracks = this.parsePLS(content);
        break;
      
      case '.json':
        const imported = JSON.parse(content);
        if (imported.tracks && Array.isArray(imported.tracks)) {
          // Import existing playlist structure
          const playlist: Playlist = {
            ...imported,
            id: this.generateId(),
            created: new Date(imported.created || Date.now()),
            modified: new Date()
          };
          this.playlists.set(playlist.id, playlist);
          await this.savePlaylist(playlist);
          return playlist;
        } else {
          throw new Error('Invalid JSON playlist format');
        }
      
      default:
        throw new Error('Unsupported playlist format');
    }

    // Create new playlist from track paths
    const playlistName = name || path.basename(filePath, ext);
    const playlist = await this.createPlaylist(playlistName);
    
    for (const trackPath of tracks) {
      try {
        await this.addTrack(playlist.id, trackPath);
      } catch (error) {
        console.error(`Failed to add track ${trackPath}:`, error);
      }
    }

    return playlist;
  }

  async mergePlaylists(playlistIds: string[], newName: string): Promise<Playlist> {
    const newPlaylist = await this.createPlaylist(newName);
    
    for (const id of playlistIds) {
      const playlist = this.playlists.get(id);
      if (playlist) {
        for (const track of playlist.tracks) {
          await this.addTrack(newPlaylist.id, track.metadata || track.filePath);
        }
      }
    }

    return newPlaylist;
  }

  async duplicatePlaylist(playlistId: string, newName?: string): Promise<Playlist> {
    const original = this.playlists.get(playlistId);
    if (!original) {
      throw new Error('Playlist not found');
    }

    const duplicate = await this.createPlaylist(
      newName || `${original.name} (Copy)`,
      original.description
    );

    for (const track of original.tracks) {
      await this.addTrack(duplicate.id, track.metadata || track.filePath);
    }

    return duplicate;
  }

  private generateM3U(playlist: Playlist, extended: boolean): string {
    let content = extended ? '#EXTM3U\n' : '';
    
    for (const track of playlist.tracks) {
      if (extended) {
        const duration = track.duration ? Math.round(track.duration) : -1;
        content += `#EXTINF:${duration},${track.artist} - ${track.title}\n`;
      }
      content += `${track.filePath}\n`;
    }
    
    return content;
  }

  private generatePLS(playlist: Playlist): string {
    let content = '[playlist]\n';
    content += `NumberOfEntries=${playlist.tracks.length}\n\n`;
    
    playlist.tracks.forEach((track, index) => {
      const num = index + 1;
      content += `File${num}=${track.filePath}\n`;
      content += `Title${num}=${track.artist} - ${track.title}\n`;
      if (track.duration) {
        content += `Length${num}=${Math.round(track.duration)}\n`;
      }
      content += '\n';
    });
    
    content += 'Version=2\n';
    return content;
  }

  private parseM3U(content: string): string[] {
    const lines = content.split('\n');
    const tracks: string[] = [];
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        tracks.push(trimmed);
      }
    }
    
    return tracks;
  }

  private parsePLS(content: string): string[] {
    const tracks: string[] = [];
    const lines = content.split('\n');
    
    for (const line of lines) {
      const match = line.match(/^File\d+=(.+)$/);
      if (match && match[1]) {
        tracks.push(match[1]);
      }
    }
    
    return tracks;
  }

  private calculatePlaylistDuration(playlist: Playlist): number {
    return playlist.tracks.reduce((total, track) => total + (track.duration || 0), 0);
  }

  private generateId(): string {
    return `playlist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async ensurePlaylistsDirectory(): Promise<void> {
    try {
      await fs.mkdir(this.playlistsDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create playlists directory:', error);
    }
  }

  private async loadPlaylists(): Promise<void> {
    try {
      const files = await fs.readdir(this.playlistsDir);
      
      for (const file of files) {
        if (file.endsWith('.json')) {
          try {
            const content = await fs.readFile(path.join(this.playlistsDir, file), 'utf-8');
            const playlist = JSON.parse(content);
            playlist.created = new Date(playlist.created);
            playlist.modified = new Date(playlist.modified);
            playlist.tracks.forEach((track: any) => {
              track.addedAt = new Date(track.addedAt);
            });
            this.playlists.set(playlist.id, playlist);
          } catch (error) {
            console.error(`Failed to load playlist ${file}:`, error);
          }
        }
      }
    } catch (error) {
      console.error('Failed to load playlists:', error);
    }
  }

  private async savePlaylist(playlist: Playlist): Promise<void> {
    const filePath = path.join(this.playlistsDir, `${playlist.id}.json`);
    await fs.writeFile(filePath, JSON.stringify(playlist, null, 2), 'utf-8');
  }

  formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m ${secs}s`;
  }
}