import * as fs from 'fs/promises';
import { Dirent } from 'fs';
import * as path from 'path';
import { glob } from 'glob';
import * as fuzzy from 'fuzzy';

export interface AutocompleteOptions {
  basePath?: string;
  includeFiles?: boolean;
  includeDirectories?: boolean;
  extensions?: string[];
  maxResults?: number;
  showHidden?: boolean;
}

export class PathAutocomplete {
  private basePath: string;
  private options: Required<AutocompleteOptions>;

  constructor(options: AutocompleteOptions = {}) {
    this.basePath = options.basePath || process.cwd();
    this.options = {
      basePath: this.basePath,
      includeFiles: options.includeFiles ?? true,
      includeDirectories: options.includeDirectories ?? true,
      extensions: options.extensions || [],
      maxResults: options.maxResults || 20,
      showHidden: options.showHidden ?? false
    };
  }

  /**
   * Search for paths matching the input query
   */
  async searchPaths(input: string = ''): Promise<string[]> {
    try {
      const searchPath = this.resolveSearchPath(input);
      const searchDir = path.dirname(searchPath);
      const searchTerm = path.basename(searchPath);

      // Check if the search directory exists
      try {
        await fs.access(searchDir);
      } catch {
        return [];
      }

      const entries = await this.getDirectoryEntries(searchDir);
      const filteredEntries = this.filterEntries(entries, searchTerm);
      
      return filteredEntries
        .slice(0, this.options.maxResults)
        .map(entry => this.formatPath(entry, searchDir));
    } catch (error) {
      console.error('Error searching paths:', error);
      return [];
    }
  }

  /**
   * Get autocomplete suggestions for file paths
   */
  async getFileCompletions(input: string = ''): Promise<string[]> {
    const originalOptions = { ...this.options };
    this.options.includeDirectories = false;
    this.options.includeFiles = true;
    
    const results = await this.searchPaths(input);
    this.options = originalOptions;
    
    return results;
  }

  /**
   * Get autocomplete suggestions for directory paths
   */
  async getDirectoryCompletions(input: string = ''): Promise<string[]> {
    const originalOptions = { ...this.options };
    this.options.includeDirectories = true;
    this.options.includeFiles = false;
    
    const results = await this.searchPaths(input);
    this.options = originalOptions;
    
    return results;
  }

  /**
   * Search files using glob patterns
   */
  async globSearch(pattern: string): Promise<string[]> {
    try {
      const fullPattern = path.resolve(this.basePath, pattern);
      const matches = await glob(fullPattern, { 
        windowsPathsNoEscape: true,
        absolute: false,
        cwd: this.basePath
      });
      
      return matches.slice(0, this.options.maxResults);
    } catch (error) {
      console.error('Error with glob search:', error);
      return [];
    }
  }

  /**
   * Fuzzy search for paths
   */
  async fuzzySearch(input: string): Promise<string[]> {
    if (!input.trim()) {
      return await this.searchPaths('');
    }

    const allPaths = await this.getAllPaths();
    const results = fuzzy.filter(input, allPaths);
    
    return results
      .slice(0, this.options.maxResults)
      .map(result => result.string);
  }

  private resolveSearchPath(input: string): string {
    if (path.isAbsolute(input)) {
      return input;
    }
    return path.resolve(this.basePath, input);
  }

  private async getDirectoryEntries(dirPath: string): Promise<Dirent[]> {
    try {
      return await fs.readdir(dirPath, { withFileTypes: true });
    } catch {
      return [];
    }
  }

  private filterEntries(entries: Dirent[], searchTerm: string): Dirent[] {
    return entries.filter(entry => {
      // Filter hidden files/directories
      if (!this.options.showHidden && entry.name.startsWith('.')) {
        return false;
      }

      // Filter by type
      if (entry.isDirectory() && !this.options.includeDirectories) {
        return false;
      }
      if (entry.isFile() && !this.options.includeFiles) {
        return false;
      }

      // Filter by extension
      if (this.options.extensions.length > 0 && entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (!this.options.extensions.includes(ext)) {
          return false;
        }
      }

      // Filter by search term
      if (searchTerm && !entry.name.toLowerCase().includes(searchTerm.toLowerCase())) {
        return false;
      }

      return true;
    });
  }

  private formatPath(entry: Dirent, parentPath: string): string {
    const fullPath = path.join(parentPath, entry.name);
    const relativePath = path.relative(this.basePath, fullPath);
    
    // Add trailing slash for directories
    if (entry.isDirectory()) {
      return relativePath + path.sep;
    }
    
    return relativePath;
  }

  private async getAllPaths(currentPath: string = this.basePath): Promise<string[]> {
    const paths: string[] = [];
    
    try {
      const entries = await fs.readdir(currentPath, { withFileTypes: true });
      
      for (const entry of entries) {
        if (!this.options.showHidden && entry.name.startsWith('.')) {
          continue;
        }

        const fullPath = path.join(currentPath, entry.name);
        const relativePath = path.relative(this.basePath, fullPath);

        if (entry.isDirectory() && this.options.includeDirectories) {
          paths.push(relativePath + path.sep);
          // Recursively get subdirectory paths (limit depth for performance)
          const depth = relativePath.split(path.sep).length;
          if (depth < 3) {
            const subPaths = await this.getAllPaths(fullPath);
            paths.push(...subPaths);
          }
        } else if (entry.isFile() && this.options.includeFiles) {
          // Check extensions filter
          if (this.options.extensions.length > 0) {
            const ext = path.extname(entry.name).toLowerCase();
            if (this.options.extensions.includes(ext)) {
              paths.push(relativePath);
            }
          } else {
            paths.push(relativePath);
          }
        }
      }
    } catch (error) {
      // Ignore errors for inaccessible directories
    }

    return paths;
  }

  /**
   * Update the base path for searches
   */
  setBasePath(newBasePath: string): void {
    this.basePath = path.resolve(newBasePath);
    this.options.basePath = this.basePath;
  }

  /**
   * Update autocomplete options
   */
  updateOptions(options: Partial<AutocompleteOptions>): void {
    this.options = { ...this.options, ...options };
  }
}

/**
 * Create an autocomplete function for use with inquirer
 */
export function createInquirerAutocomplete(options: AutocompleteOptions = {}) {
  const autocomplete = new PathAutocomplete(options);
  
  return async (answers: any, input: string = '') => {
    return await autocomplete.searchPaths(input);
  };
}

/**
 * Utility functions for common autocomplete scenarios
 */
export const AutocompletePresets = {
  /**
   * Autocomplete for all files
   */
  files: (basePath?: string) => new PathAutocomplete({
    basePath,
    includeFiles: true,
    includeDirectories: false,
    showHidden: false
  }),

  /**
   * Autocomplete for directories only
   */
  directories: (basePath?: string) => new PathAutocomplete({
    basePath,
    includeFiles: false,
    includeDirectories: true,
    showHidden: false
  }),

  /**
   * Autocomplete for specific file types
   */
  filesByExtension: (extensions: string[], basePath?: string) => new PathAutocomplete({
    basePath,
    includeFiles: true,
    includeDirectories: false,
    extensions,
    showHidden: false
  }),

  /**
   * Autocomplete for JavaScript/TypeScript files
   */
  codeFiles: (basePath?: string) => new PathAutocomplete({
    basePath,
    includeFiles: true,
    includeDirectories: true,
    extensions: ['.js', '.ts', '.jsx', '.tsx', '.json', '.md'],
    showHidden: false
  }),

  /**
   * Autocomplete for media files
   */
  mediaFiles: (basePath?: string) => new PathAutocomplete({
    basePath,
    includeFiles: true,
    includeDirectories: false,
    extensions: ['.mp3', '.mp4', '.wav', '.flac', '.avi', '.mov', '.jpg', '.png', '.gif'],
    showHidden: false
  })
};
