import { getLyrics, getSong } from 'genius-lyrics-api';

export interface LyricsResult {
  lyrics: string;
  title?: string;
  artist?: string;
  url?: string;
  albumArt?: string;
}

export interface LyricsOptions {
  apiKey: string;
  title: string;
  artist: string;
  optimizeQuery?: boolean;
}

export class LyricsService {
  private apiKey: string;
  private cache: Map<string, LyricsResult> = new Map();

  constructor(apiKey?: string) {
    // Use environment variable or provided key
    this.apiKey = apiKey || process.env['GENIUS_API_KEY'] || '';
  }

  async fetchLyrics(title: string, artist: string): Promise<LyricsResult | null> {
    try {
      // Check cache first
      const cacheKey = `${artist}-${title}`.toLowerCase();
      if (this.cache.has(cacheKey)) {
        return this.cache.get(cacheKey)!;
      }

      // Fetch lyrics from Genius
      const options: LyricsOptions = {
        apiKey: this.apiKey,
        title,
        artist,
        optimizeQuery: true
      };

      const lyrics = await getLyrics(options);
      
      if (!lyrics) {
        // Try to get song info even without lyrics
        const songInfo = await getSong(options);
        if (songInfo) {
          const result: LyricsResult = {
            lyrics: 'Lyrics not available',
            title: songInfo.title,
            artist: songInfo.artist
          };
          
          if (songInfo.url) {
            result.url = songInfo.url;
          }
          if (songInfo.albumArt) {
            result.albumArt = songInfo.albumArt;
          }
          this.cache.set(cacheKey, result);
          return result;
        }
        return null;
      }

      // Get additional song info
      const songInfo = await getSong(options);
      
      const result: LyricsResult = {
        lyrics,
        title: songInfo?.title || title,
        artist: songInfo?.artist || artist
      };
      
      if (songInfo?.url) {
        result.url = songInfo.url;
      }
      if (songInfo?.albumArt) {
        result.albumArt = songInfo.albumArt;
      }

      // Cache the result
      this.cache.set(cacheKey, result);
      
      return result;
    } catch (error) {
      console.error('Failed to fetch lyrics:', error);
      
      // Return a fallback result
      return {
        lyrics: 'Unable to fetch lyrics. Please check your internet connection or API key.',
        title,
        artist
      };
    }
  }

  formatLyrics(lyrics: string, maxWidth: number = 80): string[] {
    const lines = lyrics.split('\n');
    const formattedLines: string[] = [];

    for (const line of lines) {
      if (line.length <= maxWidth) {
        formattedLines.push(line);
      } else {
        // Word wrap long lines
        const words = line.split(' ');
        let currentLine = '';
        
        for (const word of words) {
          if (currentLine.length + word.length + 1 <= maxWidth) {
            currentLine += (currentLine ? ' ' : '') + word;
          } else {
            if (currentLine) formattedLines.push(currentLine);
            currentLine = word;
          }
        }
        
        if (currentLine) formattedLines.push(currentLine);
      }
    }

    return formattedLines;
  }

  parseLyrics(lyrics: string): { lines: string[]; timestamps?: number[] } {
    const lines = lyrics.split('\n');
    const result: { lines: string[]; timestamps?: number[] } = {
      lines: []
    };

    // Check if lyrics have timestamps (LRC format)
    const timestampRegex = /^\[(\d{2}):(\d{2})\.(\d{2})\]/;
    const hasTimestamps = lines.some(line => timestampRegex.test(line));

    if (hasTimestamps) {
      result.timestamps = [];
      
      for (const line of lines) {
        const match = line.match(timestampRegex);
        if (match) {
          const minutes = parseInt(match[1] || '0');
          const seconds = parseInt(match[2] || '0');
          const milliseconds = parseInt(match[3] || '0') * 10;
          const timestamp = (minutes * 60 + seconds) * 1000 + milliseconds;
          
          result.timestamps.push(timestamp);
          result.lines.push(line.replace(timestampRegex, '').trim());
        } else {
          // Line without timestamp
          result.lines.push(line);
          if (result.timestamps) {
            result.timestamps.push(-1); // Invalid timestamp
          }
        }
      }
    } else {
      result.lines = lines;
    }

    return result;
  }

  highlightCurrentLine(lyrics: string[], currentIndex: number, highlightColor: string = '\x1b[33m'): string[] {
    return lyrics.map((line, index) => {
      if (index === currentIndex) {
        return `${highlightColor}▶ ${line}\x1b[0m`;
      }
      return `  ${line}`;
    });
  }

  clearCache(): void {
    this.cache.clear();
  }

  getCacheSize(): number {
    return this.cache.size;
  }

  // Offline lyrics support - read from file metadata or local files
  async getOfflineLyrics(filePath: string): Promise<string | null> {
    try {
      // Try to read from a .lrc file with the same name
      const lrcPath = filePath.replace(/\.[^.]+$/, '.lrc');
      const fs = await import('fs/promises');
      
      try {
        const lrcContent = await fs.readFile(lrcPath, 'utf-8');
        return lrcContent;
      } catch {
        // LRC file doesn't exist
      }

      // Try to read from a .txt file with the same name
      const txtPath = filePath.replace(/\.[^.]+$/, '.txt');
      try {
        const txtContent = await fs.readFile(txtPath, 'utf-8');
        return txtContent;
      } catch {
        // TXT file doesn't exist
      }

      return null;
    } catch (error) {
      console.error('Failed to read offline lyrics:', error);
      return null;
    }
  }

  // Save lyrics to a file
  async saveLyrics(filePath: string, lyrics: string, format: 'lrc' | 'txt' = 'txt'): Promise<void> {
    try {
      const fs = await import('fs/promises');
      const outputPath = filePath.replace(/\.[^.]+$/, `.${format}`);
      await fs.writeFile(outputPath, lyrics, 'utf-8');
    } catch (error) {
      throw new Error(`Failed to save lyrics: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}