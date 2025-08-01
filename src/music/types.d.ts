declare module 'genius-lyrics-api' {
  export interface Options {
    apiKey: string;
    title: string;
    artist: string;
    optimizeQuery?: boolean;
  }

  export interface Song {
    id: number;
    title: string;
    artist: string;
    url: string;
    albumArt?: string;
    lyrics?: string;
  }

  export function getLyrics(options: Options): Promise<string | null>;
  export function getSong(options: Options): Promise<Song | null>;
  export function searchSong(options: Options): Promise<Song[] | null>;
}

declare module 'fluent-ffmpeg' {
  interface FfmpegCommand {
    // Add methods as needed
  }
  
  function ffmpeg(input?: string): FfmpegCommand;
  
  namespace ffmpeg {
    function setFfmpegPath(path: string): void;
    function setFfprobePath(path: string): void;
    function setFlvtoolPath(path: string): void;
  }
  
  export = ffmpeg;
}

declare module 'play-sound' {
  interface Player {
    play(path: string, callback?: (err: any) => void): any;
    play(path: string, options: any, callback?: (err: any) => void): any;
  }
  
  interface Options {
    player?: string;
    players?: string[];
  }
  
  function player(options?: Options): Player;
  
  export = player;
}

declare module 'get-artist-title' {
  interface Result {
    artist: string;
    title: string;
  }
  
  function getArtistTitle(input: string): Result | null;
  
  export = getArtistTitle;
}