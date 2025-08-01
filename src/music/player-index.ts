export * from './player-core';
export * from './metadata-service';
export * from './lyrics-service';
export * from './file-navigator';
export * from './playlist-manager';
export * from './player-downloader-integration';
export * from './player-ui';

import { MusicPlayerUI } from './player-ui';

export class MusicPlayerLauncher {
  static async launch(): Promise<void> {
    const player = new MusicPlayerUI();
    player.start();
  }
}

// Script configuration for integration with the CLI toolbox
export const MusicPlayerScript = {
  name: 'music-player',
  description: 'Full-featured music player with file navigation, playlists, and lyrics',
  category: 'entertainment',
  requirements: {
    runtime: 'node',
    version: '>=16.0.0',
    dependencies: ['music-metadata', '@ffmpeg-installer/ffmpeg', 'play-sound']
  },
  parameters: [],
  examples: [
    {
      title: 'Launch music player',
      description: 'Start the interactive music player',
      command: 'cli-toolbox music-player'
    }
  ],
  tags: ['music', 'player', 'audio', 'entertainment']
};