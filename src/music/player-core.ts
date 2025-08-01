import { EventEmitter } from 'events';
import * as path from 'path';
import * as mm from 'music-metadata';
const ffmpeg = require('fluent-ffmpeg');
const playerLib = require('play-sound');

const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
ffmpeg.setFfmpegPath(ffmpegPath);

export interface Track {
  id: string;
  filePath: string;
  title?: string;
  artist?: string;
  album?: string;
  duration?: number;
  artwork?: Buffer;
  metadata?: mm.IAudioMetadata;
}

export interface PlayerState {
  isPlaying: boolean;
  isPaused: boolean;
  currentTrack: Track | null;
  currentTime: number;
  volume: number;
  repeatMode: 'none' | 'track' | 'playlist';
  shuffleEnabled: boolean;
}

export interface PlaylistItem extends Track {
  index: number;
  playedAt?: Date;
}

export class MusicPlayerCore extends EventEmitter {
  private player: any;
  private currentAudioProcess: any = null;
  private state: PlayerState = {
    isPlaying: false,
    isPaused: false,
    currentTrack: null,
    currentTime: 0,
    volume: 100,
    repeatMode: 'none',
    shuffleEnabled: false
  };
  
  private playlist: PlaylistItem[] = [];
  private playlistIndex: number = 0;
  private shuffleOrder: number[] = [];
  private playbackStartTime: number = 0;
  private pausedAtTime: number = 0;
  private totalPausedTime: number = 0;

  constructor() {
    super();
    this.player = playerLib();
  }

  async play(filePath?: string): Promise<void> {
    try {
      if (filePath) {
        // Play a new file
        await this.stop();
        const track = await this.loadTrack(filePath);
        this.state.currentTrack = track;
        this.emit('trackChanged', track);
      } else if (this.state.isPaused && this.state.currentTrack) {
        // Resume from pause
        this.state.isPaused = false;
        this.totalPausedTime += Date.now() - this.pausedAtTime;
      } else if (!this.state.currentTrack && this.playlist.length > 0) {
        // Play from playlist
        const track = this.getNextTrack();
        if (track) {
          this.state.currentTrack = track;
          this.emit('trackChanged', track);
        }
      }

      if (!this.state.currentTrack) {
        throw new Error('No track to play');
      }

      // Start playback
      this.currentAudioProcess = this.player.play(this.state.currentTrack.filePath, (err: any) => {
        if (err) {
          this.emit('error', err);
          return;
        }
        // Track finished playing
        this.handleTrackEnd();
      });

      this.state.isPlaying = true;
      this.playbackStartTime = Date.now();
      this.emit('play', this.state.currentTrack);
      
      // Start position update timer
      this.startPositionTimer();
      
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  pause(): void {
    if (this.state.isPlaying && !this.state.isPaused) {
      this.state.isPaused = true;
      this.pausedAtTime = Date.now();
      
      if (this.currentAudioProcess && this.currentAudioProcess.kill) {
        this.currentAudioProcess.kill();
      }
      
      this.stopPositionTimer();
      this.emit('pause', this.state.currentTrack);
    }
  }

  async stop(): Promise<void> {
    if (this.currentAudioProcess && this.currentAudioProcess.kill) {
      this.currentAudioProcess.kill();
    }
    
    this.state.isPlaying = false;
    this.state.isPaused = false;
    this.state.currentTime = 0;
    this.totalPausedTime = 0;
    
    this.stopPositionTimer();
    this.emit('stop', this.state.currentTrack);
  }

  async next(): Promise<void> {
    const nextTrack = this.getNextTrack();
    if (nextTrack) {
      await this.play(nextTrack.filePath);
    }
  }

  async previous(): Promise<void> {
    const prevTrack = this.getPreviousTrack();
    if (prevTrack) {
      await this.play(prevTrack.filePath);
    }
  }

  async seek(position: number): Promise<void> {
    if (!this.state.currentTrack) return;
    
    // For simplicity, we'll restart the track at the desired position
    // Real seeking would require more sophisticated audio handling
    this.emit('seek', position);
  }

  setVolume(volume: number): void {
    this.state.volume = Math.max(0, Math.min(100, volume));
    this.emit('volumeChanged', this.state.volume);
  }

  setRepeatMode(mode: 'none' | 'track' | 'playlist'): void {
    this.state.repeatMode = mode;
    this.emit('repeatModeChanged', mode);
  }

  setShuffle(enabled: boolean): void {
    this.state.shuffleEnabled = enabled;
    if (enabled) {
      this.generateShuffleOrder();
    }
    this.emit('shuffleChanged', enabled);
  }

  async addToPlaylist(filePath: string): Promise<PlaylistItem> {
    const track = await this.loadTrack(filePath);
    const playlistItem: PlaylistItem = {
      ...track,
      index: this.playlist.length
    };
    
    this.playlist.push(playlistItem);
    this.emit('playlistUpdated', this.playlist);
    
    return playlistItem;
  }

  removeFromPlaylist(index: number): void {
    if (index >= 0 && index < this.playlist.length) {
      this.playlist.splice(index, 1);
      this.updatePlaylistIndices();
      this.emit('playlistUpdated', this.playlist);
    }
  }

  clearPlaylist(): void {
    this.playlist = [];
    this.playlistIndex = 0;
    this.emit('playlistUpdated', this.playlist);
  }

  getPlaylist(): PlaylistItem[] {
    return [...this.playlist];
  }

  getState(): PlayerState {
    return { ...this.state };
  }

  getCurrentPosition(): number {
    if (this.state.isPlaying && !this.state.isPaused) {
      return (Date.now() - this.playbackStartTime - this.totalPausedTime) / 1000;
    }
    return this.state.currentTime;
  }

  private async loadTrack(filePath: string): Promise<Track> {
    const metadata = await mm.parseFile(filePath);
    const track: Track = {
      id: this.generateTrackId(),
      filePath,
      title: metadata.common.title || path.basename(filePath, path.extname(filePath)),
      artist: metadata.common.artist || 'Unknown Artist',
      album: metadata.common.album || 'Unknown Album',
      metadata
    };
    
    if (metadata.format.duration !== undefined) {
      track.duration = metadata.format.duration;
    }

    // Extract artwork if available
    if (metadata.common.picture && metadata.common.picture.length > 0) {
      const firstPic = metadata.common.picture[0];
      if (firstPic) {
        track.artwork = Buffer.from(firstPic.data);
      }
    }

    return track;
  }

  private getNextTrack(): PlaylistItem | null {
    if (this.playlist.length === 0) return null;

    if (this.state.shuffleEnabled) {
      const shuffleIndex = this.shuffleOrder.indexOf(this.playlistIndex);
      const nextShuffleIndex = (shuffleIndex + 1) % this.shuffleOrder.length;
      this.playlistIndex = this.shuffleOrder[nextShuffleIndex] || 0;
    } else {
      this.playlistIndex = (this.playlistIndex + 1) % this.playlist.length;
    }

    return this.playlist[this.playlistIndex] || null;
  }

  private getPreviousTrack(): PlaylistItem | null {
    if (this.playlist.length === 0) return null;

    if (this.state.shuffleEnabled) {
      const shuffleIndex = this.shuffleOrder.indexOf(this.playlistIndex);
      const prevShuffleIndex = shuffleIndex > 0 ? shuffleIndex - 1 : this.shuffleOrder.length - 1;
      this.playlistIndex = this.shuffleOrder[prevShuffleIndex] || 0;
    } else {
      this.playlistIndex = this.playlistIndex > 0 ? this.playlistIndex - 1 : this.playlist.length - 1;
    }

    return this.playlist[this.playlistIndex] || null;
  }

  private handleTrackEnd(): void {
    this.emit('trackEnd', this.state.currentTrack);

    switch (this.state.repeatMode) {
      case 'track':
        // Replay the same track
        if (this.state.currentTrack) {
          this.play(this.state.currentTrack.filePath);
        }
        break;
      
      case 'playlist':
        // Play next track, loop to beginning if at end
        this.next();
        break;
      
      case 'none':
        // Check if there are more tracks
        if (this.playlistIndex < this.playlist.length - 1) {
          this.next();
        } else {
          // End of playlist
          this.stop();
          this.emit('playlistEnd');
        }
        break;
    }
  }

  private generateShuffleOrder(): void {
    this.shuffleOrder = Array.from({ length: this.playlist.length }, (_, i) => i);
    
    // Fisher-Yates shuffle
    for (let i = this.shuffleOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = this.shuffleOrder[i];
      this.shuffleOrder[i] = this.shuffleOrder[j] || 0;
      this.shuffleOrder[j] = temp || 0;
    }
  }

  private updatePlaylistIndices(): void {
    this.playlist.forEach((item, index) => {
      item.index = index;
    });
  }

  private generateTrackId(): string {
    return `track_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private positionTimer: NodeJS.Timeout | null = null;

  private startPositionTimer(): void {
    this.positionTimer = setInterval(() => {
      this.state.currentTime = this.getCurrentPosition();
      this.emit('positionUpdate', this.state.currentTime);
    }, 1000);
  }

  private stopPositionTimer(): void {
    if (this.positionTimer) {
      clearInterval(this.positionTimer);
      this.positionTimer = null;
    }
  }
}