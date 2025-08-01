import { MusicDownloader } from './downloader';
import { MusicPlayerCore } from './player-core';
import { PlaylistManager } from './playlist-manager';
import { MetadataService } from './metadata-service';
import * as path from 'path';
import * as os from 'os';

export interface DownloadAndPlayOptions {
  query: string;
  autoPlay?: boolean;
  addToPlaylist?: string;
  outputDir?: string;
  format?: string;
  quality?: string;
}

export interface IntegrationConfig {
  downloadDir?: string;
  autoAddToLibrary?: boolean;
  autoCreatePlaylist?: boolean;
  playlistPrefix?: string;
}

export class PlayerDownloaderIntegration {
  private downloader: MusicDownloader;
  private player: MusicPlayerCore;
  private playlistManager: PlaylistManager;
  private metadataService: MetadataService;
  private config: IntegrationConfig;
  private downloadHistory: Map<string, string> = new Map();

  constructor(config?: IntegrationConfig) {
    this.config = {
      downloadDir: config?.downloadDir || path.join(os.homedir(), 'Music', 'Downloads'),
      autoAddToLibrary: config?.autoAddToLibrary ?? true,
      autoCreatePlaylist: config?.autoCreatePlaylist ?? false,
      playlistPrefix: config?.playlistPrefix || 'Downloaded - ',
      ...config
    };

    this.downloader = new MusicDownloader(this.config.downloadDir);
    this.player = new MusicPlayerCore();
    this.playlistManager = new PlaylistManager();
    this.metadataService = new MetadataService();
  }

  async downloadAndPlay(options: DownloadAndPlayOptions): Promise<void> {
    try {
      // Check if already downloaded
      const cachedPath = this.downloadHistory.get(options.query);
      if (cachedPath) {
        if (options.autoPlay) {
          await this.player.play(cachedPath);
        }
        return;
      }

      // Download the track
      const downloadOptions: any = {
        query: options.query,
        format: options.format || 'mp3',
        quality: options.quality || 'best',
        includeArtwork: true,
        overwrite: false
      };
      
      const outputDir = options.outputDir || this.config.downloadDir;
      if (outputDir) {
        downloadOptions.outputDir = outputDir;
      }
      
      const downloadResult = await this.downloader.download(downloadOptions);

      if (!downloadResult.success || !downloadResult.filePath) {
        throw new Error(downloadResult.error || 'Download failed');
      }

      // Cache the download
      this.downloadHistory.set(options.query, downloadResult.filePath);

      // Extract metadata
      const metadata = await this.metadataService.extractMetadata(downloadResult.filePath);

      // Add to playlist if specified
      if (options.addToPlaylist) {
        await this.playlistManager.addTrack(options.addToPlaylist, metadata);
      } else if (this.config.autoCreatePlaylist) {
        // Create or find auto-playlist
        const playlistName = `${this.config.playlistPrefix}${new Date().toLocaleDateString()}`;
        let playlist = this.playlistManager.getAllPlaylists()
          .find(p => p.name === playlistName);
        
        if (!playlist) {
          playlist = await this.playlistManager.createPlaylist(
            playlistName,
            'Automatically created playlist for downloaded tracks'
          );
        }
        
        await this.playlistManager.addTrack(playlist.id, metadata);
      }

      // Auto-play if requested
      if (options.autoPlay) {
        await this.player.play(downloadResult.filePath);
      }

      // Add to player's playlist
      await this.player.addToPlaylist(downloadResult.filePath);

    } catch (error) {
      throw new Error(`Download and play failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async downloadPlaylist(playlistUrl: string, playlistName?: string): Promise<string> {
    // This would integrate with yt-dlp's playlist download functionality
    // For now, we'll create a placeholder
    const playlist = await this.playlistManager.createPlaylist(
      playlistName || 'Downloaded Playlist',
      `Downloaded from: ${playlistUrl}`
    );

    // In a real implementation, this would:
    // 1. Use yt-dlp to get playlist info
    // 2. Download each track
    // 3. Add to the playlist
    
    return playlist.id;
  }

  async searchAndPlay(query: string): Promise<void> {
    // First, search in local library
    const localResults = await this.searchLocal(query);
    
    if (localResults.length > 0) {
      // Play the first local result
      await this.player.play(localResults[0].filePath);
    } else {
      // Download and play
      await this.downloadAndPlay({
        query,
        autoPlay: true
      });
    }
  }

  async searchLocal(query: string): Promise<any[]> {
    const playlists = this.playlistManager.searchPlaylists(query);
    const results: any[] = [];
    
    for (const playlist of playlists) {
      for (const track of playlist.tracks) {
        if (
          track.title.toLowerCase().includes(query.toLowerCase()) ||
          track.artist.toLowerCase().includes(query.toLowerCase()) ||
          track.album?.toLowerCase().includes(query.toLowerCase())
        ) {
          results.push(track);
        }
      }
    }
    
    return results;
  }

  async syncDownloadedTracks(): Promise<void> {
    // Scan download directory for new tracks
    const tracks = await this.metadataService.scanDirectory(this.config.downloadDir!);
    
    // Create a sync playlist
    const playlist = await this.playlistManager.createPlaylist(
      `${this.config.playlistPrefix}Library Sync`,
      'Synchronized from download directory'
    );
    
    // Add all tracks to the playlist
    for (const track of tracks) {
      await this.playlistManager.addTrack(playlist.id, track);
    }
  }

  getPlayer(): MusicPlayerCore {
    return this.player;
  }

  getPlaylistManager(): PlaylistManager {
    return this.playlistManager;
  }

  getDownloader(): MusicDownloader {
    return this.downloader;
  }

  getMetadataService(): MetadataService {
    return this.metadataService;
  }

  clearDownloadCache(): void {
    this.downloadHistory.clear();
  }

  getDownloadHistory(): Map<string, string> {
    return new Map(this.downloadHistory);
  }
}