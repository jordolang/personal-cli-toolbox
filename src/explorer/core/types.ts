export interface FileEntry {
  name: string;
  path: string;
  isDirectory: boolean;
  size?: number;
  modified?: Date;
  permissions?: string;
  owner?: string;
  group?: string;
  isHidden?: boolean;
  isSymlink?: boolean;
  linkTarget?: string;
  type?: string;
}

export interface FileSystem {
  list(path: string): Promise<FileEntry[]>;
  stat(path: string): Promise<FileEntry>;
  read(path: string): Promise<Buffer>;
  write(path: string, content: Buffer): Promise<void>;
  copy(source: string, destination: string): Promise<void>;
  move(source: string, destination: string): Promise<void>;
  delete(path: string): Promise<void>;
  mkdir(path: string): Promise<void>;
  exists(path: string): Promise<boolean>;
}

export interface ExplorerOptions {
  startPath?: string;
  showHidden?: boolean;
  viewMode?: 'list' | 'grid' | 'tree';
  sortBy?: 'name' | 'size' | 'modified';
}

export interface FileOperation {
  type: 'copy' | 'cut';
  paths: string[];
}

export interface NetworkCredentials {
  username?: string;
  password?: string;
  host?: string;
  port?: number;
}

export interface PreviewOptions {
  maxLines?: number;
  encoding?: string;
  imageWidth?: number;
  imageHeight?: number;
}

export interface Playlist {
  name: string;
  files: string[];
  created: Date;
  modified: Date;
}

export interface Library {
  name: string;
  paths: string[];
  type: 'documents' | 'images' | 'videos' | 'music' | 'custom';
}