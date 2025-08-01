import * as mm from 'music-metadata';
import * as NodeID3 from 'node-id3';
import * as path from 'path';
import * as fs from 'fs/promises';
import getArtistTitle from 'get-artist-title';

export interface MusicMetadata {
  title: string;
  artist: string;
  album: string;
  albumArtist?: string;
  year?: number;
  genre?: string[];
  track?: { no: number | null; of: number | null };
  disk?: { no: number | null; of: number | null };
  duration?: number;
  bitrate?: number;
  sampleRate?: number;
  codec?: string;
  lossless?: boolean;
  artwork?: ArtworkInfo[];
  lyrics?: string;
  comment?: string[];
  filePath: string;
  fileSize?: number;
  lastModified?: Date;
}

export interface ArtworkInfo {
  type: string;
  format: string;
  data: Buffer;
  description?: string;
}

export interface ID3Tags {
  title?: string;
  artist?: string;
  album?: string;
  year?: string;
  genre?: string;
  comment?: {
    language: string;
    text: string;
  };
  track?: string;
  lyrics?: {
    language: string;
    text: string;
  };
  image?: {
    mime: string;
    type: {
      id: number;
      name: string;
    };
    description: string;
    imageBuffer: Buffer;
  };
}

export class MetadataService {
  async extractMetadata(filePath: string): Promise<MusicMetadata> {
    try {
      const metadata = await mm.parseFile(filePath);
      const stats = await fs.stat(filePath);
      
      // Try to extract artist and title from filename if not in metadata
      let title = metadata.common.title;
      let artist = metadata.common.artist;
      
      if (!title || !artist) {
        const filename = path.basename(filePath, path.extname(filePath));
        const extracted = getArtistTitle(filename);
        if (extracted) {
          title = title || extracted.title;
          artist = artist || extracted.artist;
        }
      }

      const musicMetadata: MusicMetadata = {
        title: title || path.basename(filePath, path.extname(filePath)),
        artist: artist || 'Unknown Artist',
        album: metadata.common.album || 'Unknown Album',
        filePath,
        fileSize: stats.size,
        lastModified: stats.mtime
      };
      
      // Add optional fields
      if (metadata.common.albumartist) musicMetadata.albumArtist = metadata.common.albumartist;
      if (metadata.common.year) musicMetadata.year = metadata.common.year;
      if (metadata.common.genre) musicMetadata.genre = metadata.common.genre;
      if (metadata.common.track) musicMetadata.track = metadata.common.track;
      if (metadata.common.disk) musicMetadata.disk = metadata.common.disk;
      if (metadata.format.duration) musicMetadata.duration = metadata.format.duration;
      if (metadata.format.bitrate) musicMetadata.bitrate = metadata.format.bitrate;
      if (metadata.format.sampleRate) musicMetadata.sampleRate = metadata.format.sampleRate;
      if (metadata.format.codec) musicMetadata.codec = metadata.format.codec;
      if (metadata.format.lossless !== undefined) musicMetadata.lossless = metadata.format.lossless;
      
      const comments = metadata.common.comment?.map(c => typeof c === 'string' ? c : c.text).filter((c): c is string => c !== undefined);
      if (comments && comments.length > 0) musicMetadata.comment = comments;

      // Extract artwork
      if (metadata.common.picture && metadata.common.picture.length > 0) {
        musicMetadata.artwork = metadata.common.picture.map(pic => {
          const artwork: ArtworkInfo = {
            type: pic.type || 'unknown',
            format: pic.format || 'unknown',
            data: Buffer.from(pic.data)
          };
          if (pic.description) {
            artwork.description = pic.description;
          }
          return artwork;
        });
      }

      // Extract lyrics if available
      if (metadata.common.lyrics && metadata.common.lyrics.length > 0) {
        musicMetadata.lyrics = metadata.common.lyrics.join('\n');
      }

      return musicMetadata;
    } catch (error) {
      throw new Error(`Failed to extract metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async updateID3Tags(filePath: string, tags: ID3Tags): Promise<void> {
    try {
      const success = NodeID3.write(tags, filePath);
      if (!success) {
        throw new Error('Failed to write ID3 tags');
      }
    } catch (error) {
      throw new Error(`Failed to update ID3 tags: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async removeID3Tags(filePath: string): Promise<void> {
    try {
      const success = NodeID3.removeTags(filePath);
      if (!success) {
        throw new Error('Failed to remove ID3 tags');
      }
    } catch (error) {
      throw new Error(`Failed to remove ID3 tags: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getArtwork(filePath: string): Promise<Buffer | null> {
    try {
      const metadata = await mm.parseFile(filePath);
      if (metadata.common.picture && metadata.common.picture.length > 0) {
        const firstPic = metadata.common.picture[0];
        if (firstPic) {
          return Buffer.from(firstPic.data);
        }
      }
      return null;
    } catch (error) {
      console.error('Failed to extract artwork:', error);
      return null;
    }
  }

  async setArtwork(filePath: string, artworkPath: string): Promise<void> {
    try {
      const artworkData = await fs.readFile(artworkPath);
      const mimeType = this.getMimeType(artworkPath);
      
      const tags: ID3Tags = {
        image: {
          mime: mimeType,
          type: {
            id: 3,
            name: 'Front Cover'
          },
          description: 'Album Cover',
          imageBuffer: artworkData
        }
      };

      await this.updateID3Tags(filePath, tags);
    } catch (error) {
      throw new Error(`Failed to set artwork: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  formatDuration(seconds?: number): string {
    if (!seconds) return '0:00';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }

  formatFileSize(bytes?: number): string {
    if (!bytes) return '0 B';
    
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  }

  formatBitrate(bitrate?: number): string {
    if (!bitrate) return 'Unknown';
    return `${Math.round(bitrate / 1000)} kbps`;
  }

  private getMimeType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes: { [key: string]: string } = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.bmp': 'image/bmp',
      '.webp': 'image/webp'
    };
    
    return mimeTypes[ext] || 'image/jpeg';
  }

  async scanDirectory(dirPath: string, recursive: boolean = true): Promise<MusicMetadata[]> {
    const musicFiles: MusicMetadata[] = [];
    const supportedExtensions = ['.mp3', '.m4a', '.flac', '.wav', '.ogg', '.opus', '.aac', '.wma'];
    
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        
        if (entry.isDirectory() && recursive) {
          const subDirFiles = await this.scanDirectory(fullPath, recursive);
          musicFiles.push(...subDirFiles);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if (supportedExtensions.includes(ext)) {
            try {
              const metadata = await this.extractMetadata(fullPath);
              musicFiles.push(metadata);
            } catch (error) {
              console.error(`Failed to extract metadata for ${fullPath}:`, error);
            }
          }
        }
      }
      
      return musicFiles;
    } catch (error) {
      throw new Error(`Failed to scan directory: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async createPlaylistFromDirectory(dirPath: string, playlistName?: string): Promise<{ name: string; tracks: MusicMetadata[] }> {
    const tracks = await this.scanDirectory(dirPath);
    const name = playlistName || path.basename(dirPath);
    
    // Sort by artist and then by title
    tracks.sort((a, b) => {
      const artistCompare = a.artist.localeCompare(b.artist);
      if (artistCompare !== 0) return artistCompare;
      return a.title.localeCompare(b.title);
    });
    
    return { name, tracks };
  }
}