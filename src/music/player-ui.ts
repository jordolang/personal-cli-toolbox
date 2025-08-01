import blessed from 'blessed';
import contrib from 'blessed-contrib';
import { MusicPlayerCore } from './player-core';
import { PlaylistManager } from './playlist-manager';
import { MetadataService } from './metadata-service';
import { FileNavigator } from './file-navigator';
import { LyricsService } from './lyrics-service';
import { PlayerDownloaderIntegration } from './player-downloader-integration';
import * as path from 'path';

export class MusicPlayerUI {
  private screen: blessed.Widgets.Screen;
  private player: MusicPlayerCore;
  private playlistManager: PlaylistManager;
  private metadataService: MetadataService;
  private fileNavigator: FileNavigator;
  private lyricsService: LyricsService;
  private integration: PlayerDownloaderIntegration;
  
  // UI Elements
  private grid: any;
  private nowPlayingBox: blessed.Widgets.BoxElement | null = null;
  private progressBar: contrib.Widgets.GaugeElement | null = null;
  private playlistBox: blessed.Widgets.ListElement | null = null;
  private fileExplorerBox: blessed.Widgets.ListElement | null = null;
  private lyricsBox: blessed.Widgets.BoxElement | null = null;
  private controlsBox: blessed.Widgets.BoxElement | null = null;
  private statusBar: blessed.Widgets.BoxElement | null = null;
  private searchBox: blessed.Widgets.TextboxElement | null = null;
  private metadataBox: blessed.Widgets.BoxElement | null = null;
  
  // State
  private selectedPlaylistId: string | null = null;

  constructor() {
    this.integration = new PlayerDownloaderIntegration();
    this.player = this.integration.getPlayer();
    this.playlistManager = this.integration.getPlaylistManager();
    this.metadataService = this.integration.getMetadataService();
    this.fileNavigator = new FileNavigator();
    this.lyricsService = new LyricsService();
    
    this.screen = blessed.screen({
      smartCSR: true,
      title: 'CLI Music Player',
      fullUnicode: true,
      dockBorders: true,
      cursor: {
        artificial: true,
        shape: 'block',
        blink: true,
        color: 'white'
      }
    });

    this.setupUI();
    this.setupEventListeners();
    this.setupKeyBindings();
  }

  private setupUI(): void {
    // Create grid layout
    this.grid = new contrib.grid({
      rows: 12,
      cols: 12,
      screen: this.screen
    });

    // Header
    this.grid.set(0, 0, 1, 12, blessed.box, {
      content: '{center}{bold}🎵 CLI Music Player{/bold}{/center}',
      tags: true,
      style: {
        fg: 'cyan',
        bg: 'black',
        border: { fg: 'cyan' }
      },
      border: { type: 'line' }
    });

    // Now Playing section
    this.nowPlayingBox = this.grid.set(1, 0, 2, 6, blessed.box, {
      label: ' Now Playing ',
      tags: true,
      style: {
        fg: 'white',
        bg: 'black',
        border: { fg: 'yellow' },
        label: { fg: 'yellow', bold: true }
      },
      border: { type: 'line' }
    });

    // Progress bar
    this.progressBar = this.grid.set(3, 0, 1, 6, contrib.gauge, {
      label: ' Progress ',
      percent: 0,
      stroke: 'cyan',
      fill: 'white',
      style: {
        border: { fg: 'cyan' },
        label: { fg: 'cyan' }
      }
    });

    // Controls
    this.controlsBox = this.grid.set(4, 0, 1, 6, blessed.box, {
      content: '{center}⏮ ⏯ ⏭ 🔀 🔁 🔊{/center}',
      tags: true,
      style: {
        fg: 'green',
        bg: 'black',
        border: { fg: 'green' }
      },
      border: { type: 'line' }
    });

    // Metadata display
    this.metadataBox = this.grid.set(5, 0, 3, 6, blessed.box, {
      label: ' Track Info ',
      tags: true,
      scrollable: true,
      keys: true,
      vi: true,
      style: {
        fg: 'white',
        bg: 'black',
        border: { fg: 'blue' },
        label: { fg: 'blue', bold: true }
      },
      border: { type: 'line' },
      scrollbar: {
        ch: ' ',
        track: { bg: 'cyan' },
        style: { inverse: true }
      }
    });

    // File Explorer / Playlist view
    this.fileExplorerBox = this.grid.set(1, 6, 7, 3, blessed.list, {
      label: ' File Explorer ',
      keys: true,
      vi: true,
      mouse: true,
      scrollable: true,
      style: {
        fg: 'white',
        bg: 'black',
        selected: { bg: 'blue', fg: 'white' },
        border: { fg: 'magenta' },
        label: { fg: 'magenta', bold: true }
      },
      border: { type: 'line' },
      scrollbar: {
        ch: ' ',
        track: { bg: 'cyan' },
        style: { inverse: true }
      }
    });

    // Playlist list
    this.playlistBox = this.grid.set(1, 9, 7, 3, blessed.list, {
      label: ' Playlists ',
      keys: true,
      vi: true,
      mouse: true,
      scrollable: true,
      style: {
        fg: 'white',
        bg: 'black',
        selected: { bg: 'green', fg: 'white' },
        border: { fg: 'green' },
        label: { fg: 'green', bold: true }
      },
      border: { type: 'line' },
      scrollbar: {
        ch: ' ',
        track: { bg: 'cyan' },
        style: { inverse: true }
      }
    });

    // Lyrics display
    this.lyricsBox = this.grid.set(8, 0, 3, 9, blessed.box, {
      label: ' Lyrics ',
      tags: true,
      scrollable: true,
      keys: true,
      vi: true,
      style: {
        fg: 'white',
        bg: 'black',
        border: { fg: 'yellow' },
        label: { fg: 'yellow', bold: true }
      },
      border: { type: 'line' },
      scrollbar: {
        ch: ' ',
        track: { bg: 'cyan' },
        style: { inverse: true }
      }
    });

    // Search box
    this.searchBox = this.grid.set(8, 9, 1, 3, blessed.textbox, {
      label: ' Search ',
      inputOnFocus: false,
      keys: true,
      mouse: true,
      style: {
        fg: 'white',
        bg: 'black',
        border: { fg: 'cyan' },
        label: { fg: 'cyan' }
      },
      border: { type: 'line' }
    });

    // Volume control
    this.grid.set(9, 9, 2, 3, contrib.gauge, {
      label: ' Volume ',
      percent: 100,
      stroke: 'green',
      fill: 'white',
      style: {
        border: { fg: 'green' },
        label: { fg: 'green' }
      }
    });

    // Status bar
    this.statusBar = this.grid.set(11, 0, 1, 12, blessed.box, {
      content: '{center}Press F1 for help | Tab: Switch views | Space: Play/Pause | Q: Quit{/center}',
      tags: true,
      style: {
        fg: 'white',
        bg: 'blue'
      }
    });

    // Initial content
    this.updateNowPlaying();
    this.loadPlaylists();
    this.loadFileExplorer();
  }

  private setupEventListeners(): void {
    // Player events
    this.player.on('play', () => {
      this.updateNowPlaying();
      this.fetchAndDisplayLyrics();
    });

    this.player.on('pause', () => {
      this.updateControls('paused');
    });

    this.player.on('stop', () => {
      this.updateNowPlaying();
      this.progressBar?.setPercent(0);
    });

    this.player.on('trackChanged', () => {
      this.updateNowPlaying();
      this.fetchAndDisplayLyrics();
    });

    this.player.on('positionUpdate', (position: number) => {
      this.updateProgress(position);
    });

    this.player.on('error', (error: Error) => {
      this.showError(error.message);
    });

    // File explorer events
    this.fileExplorerBox?.on('select', async () => {
      const index = (this.fileExplorerBox as any)?.selected || 0;
      const items = this.fileNavigator.getCurrentItems();
      const selected = items[index];
      
      if (selected) {
        if (selected.type === 'directory') {
          await this.navigateToDirectory(selected.path);
        } else if (selected.isMusic) {
          await this.playFile(selected.path);
        }
      }
    });

    // Playlist events
    this.playlistBox?.on('select', async () => {
      const index = (this.playlistBox as any)?.selected || 0;
      const playlists = this.playlistManager.getAllPlaylists();
      const selected = playlists[index];
      
      if (selected) {
        this.selectedPlaylistId = selected.id;  // Track selected playlist
        await this.loadPlaylistTracks(selected.id);
      }
    });

    // Search box events
    this.searchBox?.on('submit', async (value) => {
      if (value.trim()) {
        await this.performSearch(value);
      }
      this.searchBox?.clearValue();
      this.searchBox?.cancel();
    });
  }

  private setupKeyBindings(): void {
    // Global keys
    this.screen.key(['escape', 'q', 'C-c'], () => {
      this.cleanup();
      process.exit(0);
    });

    // Tab navigation
    this.screen.key(['tab'], () => {
      this.focusNext();
    });

    this.screen.key(['S-tab'], () => {
      this.focusPrevious();
    });

    // Player controls
    this.screen.key(['space'], () => {
      if (this.player.getState().isPlaying) {
        this.player.pause();
      } else {
        this.player.play();
      }
    });

    this.screen.key(['right'], () => {
      this.player.next();
    });

    this.screen.key(['left'], () => {
      this.player.previous();
    });

    this.screen.key(['s'], () => {
      const currentShuffle = this.player.getState().shuffleEnabled;
      this.player.setShuffle(!currentShuffle);
      this.updateStatus(`Shuffle ${!currentShuffle ? 'ON' : 'OFF'}`);
    });

    this.screen.key(['r'], () => {
      const modes: Array<'none' | 'track' | 'playlist'> = ['none', 'track', 'playlist'];
      const currentMode = this.player.getState().repeatMode;
      const currentIndex = modes.indexOf(currentMode);
      const nextMode = modes[(currentIndex + 1) % modes.length];
      this.player.setRepeatMode(nextMode || 'none');
      this.updateStatus(`Repeat: ${nextMode}`);
    });

    // Volume controls
    this.screen.key(['+', '='], () => {
      const currentVolume = this.player.getState().volume;
      this.player.setVolume(Math.min(100, currentVolume + 10));
    });

    this.screen.key(['-', '_'], () => {
      const currentVolume = this.player.getState().volume;
      this.player.setVolume(Math.max(0, currentVolume - 10));
    });

    // View switching
    this.screen.key(['1'], () => this.switchView('player'));
    this.screen.key(['2'], () => this.switchView('explorer'));
    this.screen.key(['3'], () => this.switchView('playlists'));
    
    // Search
    this.screen.key(['/', 'C-f'], () => {
      this.searchBox?.focus();
      this.searchBox?.readInput();
    });

    // Create playlist
    this.screen.key(['n'], async () => {
      await this.createNewPlaylist();
    });

    // Add to playlist
    this.screen.key(['a'], async () => {
      await this.addCurrentTrackToPlaylist();
    });

    // Download
    this.screen.key(['d'], async () => {
      await this.showDownloadDialog();
    });

    // Help
    this.screen.key(['f1', 'h', '?'], () => {
      this.showHelp();
    });
  }

  private updateNowPlaying(): void {
    const state = this.player.getState();
    const track = state.currentTrack;
    
    if (track) {
      const content = `{bold}{cyan-fg}${track.title || 'Unknown Title'}{/cyan-fg}{/bold}
{yellow-fg}${track.artist || 'Unknown Artist'}{/yellow-fg}
{gray-fg}${track.album || 'Unknown Album'}{/gray-fg}`;
      
      this.nowPlayingBox?.setContent(content);
      
      // Update metadata box
      const duration = this.metadataService.formatDuration(track.duration);
      const metadataContent = `{bold}Duration:{/bold} ${duration}
{bold}Format:{/bold} ${path.extname(track.filePath).substring(1).toUpperCase()}
{bold}Path:{/bold} ${track.filePath}`;
      
      this.metadataBox?.setContent(metadataContent);
    } else {
      this.nowPlayingBox?.setContent('{center}{gray-fg}No track playing{/gray-fg}{/center}');
      this.metadataBox?.setContent('');
    }
    
    this.screen.render();
  }

  private updateProgress(position: number): void {
    const track = this.player.getState().currentTrack;
    if (track && track.duration) {
      const percent = (position / track.duration) * 100;
      this.progressBar?.setPercent(percent);
      
      const currentTime = this.metadataService.formatDuration(position);
      const totalTime = this.metadataService.formatDuration(track.duration);
      this.progressBar?.setLabel(` ${currentTime} / ${totalTime} `);
    }
    this.screen.render();
  }

  private updateControls(_status?: string): void {
    const state = this.player.getState();
    const icons = {
      play: state.isPlaying && !state.isPaused ? '⏸' : '▶',
      shuffle: state.shuffleEnabled ? '🔀' : '➡',
      repeat: state.repeatMode === 'track' ? '🔂' : state.repeatMode === 'playlist' ? '🔁' : '➡'
    };
    
    const content = `{center}⏮ ${icons.play} ⏭ ${icons.shuffle} ${icons.repeat} 🔊{/center}`;
    this.controlsBox?.setContent(content);
    this.screen.render();
  }

  private async fetchAndDisplayLyrics(): Promise<void> {
    const track = this.player.getState().currentTrack;
    if (!track || !track.title || !track.artist) {
      this.lyricsBox?.setContent('{center}{gray-fg}No lyrics available{/gray-fg}{/center}');
      return;
    }

    this.lyricsBox?.setContent('{center}{yellow-fg}Fetching lyrics...{/yellow-fg}{/center}');
    this.screen.render();

    try {
      const result = await this.lyricsService.fetchLyrics(track.title, track.artist);
      if (result) {
        const formattedLyrics = this.lyricsService.formatLyrics(result.lyrics, 70);
        this.lyricsBox?.setContent(formattedLyrics.join('\n'));
      } else {
        this.lyricsBox?.setContent('{center}{gray-fg}Lyrics not found{/gray-fg}{/center}');
      }
    } catch (error) {
      this.lyricsBox?.setContent('{center}{red-fg}Failed to fetch lyrics{/red-fg}{/center}');
    }
    
    this.screen.render();
  }

  private async loadPlaylists(): Promise<void> {
    const playlists = this.playlistManager.getAllPlaylists();
    const items = playlists.map(p => 
      `${p.name} (${p.trackCount} tracks)`
    );
    
    this.playlistBox?.setItems(items);
    this.screen.render();
  }

  private async loadFileExplorer(): Promise<void> {
    const items = this.fileNavigator.getCurrentItems();
    const displayItems = items.map(item => {
      const icon = this.fileNavigator.getFileIcon(item);
      const size = item.type === 'file' ? ` (${this.fileNavigator.formatFileSize(item.size || 0)})` : '';
      return `${icon} ${item.name}${size}`;
    });
    
    this.fileExplorerBox?.setItems(displayItems);
    this.fileExplorerBox?.setLabel(` File Explorer - ${this.fileNavigator.getCurrentPath()} `);
    this.screen.render();
  }

  private async navigateToDirectory(dirPath: string): Promise<void> {
    try {
      await this.fileNavigator.navigate(dirPath);
      await this.loadFileExplorer();
    } catch (error) {
      this.showError(`Failed to navigate: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async playFile(filePath: string): Promise<void> {
    try {
      await this.player.play(filePath);
    } catch (error) {
      this.showError(`Failed to play file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async loadPlaylistTracks(playlistId: string): Promise<void> {
    const playlist = this.playlistManager.getPlaylist(playlistId);
    if (playlist) {
      // Clear current player playlist and add all tracks
      this.player.clearPlaylist();
      for (const track of playlist.tracks) {
        await this.player.addToPlaylist(track.filePath);
      }
      this.updateStatus(`Loaded playlist: ${playlist.name}`);
    }
  }

  private async performSearch(query: string): Promise<void> {
    this.updateStatus(`Searching for: ${query}`);
    
    // Search local files
    const localResults = await this.integration.searchLocal(query);
    
    if (localResults.length > 0) {
      // Display results in file explorer
      const displayItems = localResults.map(result => 
        `🎵 ${result.title} - ${result.artist}`
      );
      this.fileExplorerBox?.setItems(displayItems);
      this.fileExplorerBox?.setLabel(' Search Results ');
    } else {
      // Offer to download
      const downloadPrompt = blessed.question({
        parent: this.screen,
        border: 'line',
        height: 'shrink',
        width: 'half',
        top: 'center',
        left: 'center',
        label: ' Download? ',
        tags: true,
        keys: true,
        vi: true
      });
      
      downloadPrompt.ask(`No local results. Download "${query}"? (y/n)`, async (_err, value) => {
        if (value && value.toLowerCase() === 'y') {
          this.updateStatus(`Downloading: ${query}`);
          try {
            await this.integration.downloadAndPlay({
              query,
              autoPlay: true
            });
          } catch (error) {
            this.showError(`Download failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
          }
        }
      });
    }
    
    this.screen.render();
  }

  private switchView(view: 'player' | 'explorer' | 'playlists' | 'search'): void {
    switch (view) {
      case 'explorer':
        this.fileExplorerBox?.focus();
        break;
      case 'playlists':
        this.playlistBox?.focus();
        break;
      default:
        this.nowPlayingBox?.focus();
    }
    this.updateStatus(`View: ${view}`);
  }

  private focusNext(): void {
    this.screen.focusNext();
  }

  private focusPrevious(): void {
    this.screen.focusPrevious();
  }

  private updateStatus(message: string): void {
    const timestamp = new Date().toLocaleTimeString();
    const playlistInfo = this.selectedPlaylistId ? ' | Playlist Active' : '';
    this.statusBar?.setContent(`{center}${message} | ${timestamp}${playlistInfo}{/center}`);
    this.screen.render();
  }

  private showError(message: string): void {
    const errorBox = blessed.message({
      parent: this.screen,
      border: 'line',
      height: 'shrink',
      width: 'half',
      top: 'center',
      left: 'center',
      label: '{red-fg}{bold} Error {/bold}{/red-fg}',
      tags: true,
      keys: true,
      hidden: true,
      vi: true
    });
    
    errorBox.display(message, 0, () => {
      this.screen.render();
    });
  }

  private showHelp(): void {
    const helpContent = `{bold}{cyan-fg}Music Player Controls:{/cyan-fg}{/bold}
  Space     - Play/Pause
  ← / →     - Previous/Next track
  + / -     - Volume up/down
  S         - Toggle shuffle
  R         - Cycle repeat mode
  
{bold}{cyan-fg}Navigation:{/cyan-fg}{/bold}
  Tab       - Next panel
  Shift+Tab - Previous panel
  1/2/3     - Switch views
  /         - Search
  
{bold}{cyan-fg}File Operations:{/cyan-fg}{/bold}
  Enter     - Play file/Open folder
  N         - New playlist
  A         - Add to playlist
  D         - Download track
  
{bold}{cyan-fg}General:{/cyan-fg}{/bold}
  F1/?      - This help
  Q/Esc     - Quit`;

    const helpBox = blessed.box({
      parent: this.screen,
      border: 'line',
      height: 20,
      width: 50,
      top: 'center',
      left: 'center',
      label: ' Help ',
      content: helpContent,
      tags: true,
      keys: true,
      vi: true,
      scrollable: true,
      style: {
        border: { fg: 'cyan' },
        label: { fg: 'cyan', bold: true }
      }
    });
    
    helpBox.key(['escape', 'q'], () => {
      helpBox.destroy();
      this.screen.render();
    });
    
    helpBox.focus();
    this.screen.render();
  }

  private async createNewPlaylist(): Promise<void> {
    const prompt = blessed.prompt({
      parent: this.screen,
      border: 'line',
      height: 'shrink',
      width: 'half',
      top: 'center',
      left: 'center',
      label: ' New Playlist ',
      tags: true,
      keys: true,
      vi: true
    });
    
    prompt.input('Enter playlist name:', '', async (err, value) => {
      if (!err && value) {
        await this.playlistManager.createPlaylist(value);
        await this.loadPlaylists();
        this.updateStatus(`Created playlist: ${value}`);
      }
    });
  }

  private async addCurrentTrackToPlaylist(): Promise<void> {
    const track = this.player.getState().currentTrack;
    if (!track) {
      this.showError('No track is currently playing');
      return;
    }

    const playlists = this.playlistManager.getAllPlaylists();
    if (playlists.length === 0) {
      this.showError('No playlists available. Create one first.');
      return;
    }

    const list = blessed.list({
      parent: this.screen,
      border: 'line',
      height: 'shrink',
      width: 'half',
      top: 'center',
      left: 'center',
      label: ' Select Playlist ',
      items: playlists.map(p => p.name),
      keys: true,
      vi: true,
      mouse: true,
      style: {
        selected: { bg: 'blue' }
      }
    });
    
    list.on('select', async (_item, index) => {
      const playlist = playlists[index];
      if (!playlist) return;
      const metadata = await this.metadataService.extractMetadata(track.filePath);
      await this.playlistManager.addTrack(playlist.id, metadata);
      this.updateStatus(`Added to playlist: ${playlist.name}`);
      list.destroy();
      this.screen.render();
    });
    
    list.key(['escape'], () => {
      list.destroy();
      this.screen.render();
    });
    
    list.focus();
    this.screen.render();
  }

  private async showDownloadDialog(): Promise<void> {
    const form = blessed.form({
      parent: this.screen,
      keys: true,
      vi: true,
      left: 'center',
      top: 'center',
      width: '50%',
      height: 10,
      border: 'line',
      label: ' Download Music '
    });
    
    blessed.text({
      parent: form,
      top: 1,
      left: 2,
      content: 'Search query:'
    });
    
    const input = blessed.textbox({
      parent: form,
      name: 'query',
      top: 1,
      left: 16,
      width: 30,
      height: 1,
      inputOnFocus: true,
      border: 'line',
      style: {
        focus: { border: { fg: 'blue' } }
      }
    });
    
    const submitButton = blessed.button({
      parent: form,
      mouse: true,
      keys: true,
      shrink: true,
      padding: { left: 2, right: 2 },
      left: 2,
      top: 4,
      content: 'Download',
      style: {
        focus: { bg: 'blue' }
      }
    });
    
    const cancelButton = blessed.button({
      parent: form,
      mouse: true,
      keys: true,
      shrink: true,
      padding: { left: 2, right: 2 },
      left: 16,
      top: 4,
      content: 'Cancel',
      style: {
        focus: { bg: 'red' }
      }
    });
    
    submitButton.on('press', async () => {
      const query = (input as any).getValue();
      if (query) {
        form.destroy();
        this.updateStatus(`Downloading: ${query}`);
        try {
          await this.integration.downloadAndPlay({
            query,
            autoPlay: true
          });
        } catch (error) {
          this.showError(`Download failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }
      this.screen.render();
    });
    
    cancelButton.on('press', () => {
      form.destroy();
      this.screen.render();
    });
    
    form.key(['escape'], () => {
      form.destroy();
      this.screen.render();
    });
    
    input.focus();
    this.screen.render();
  }

  private cleanup(): void {
    this.player.stop();
    this.screen.destroy();
  }

  start(): void {
    this.screen.render();
  }
}