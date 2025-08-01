import { FileOperation } from './types.js';

export class ClipboardManager {
  private operation: FileOperation | null = null;

  async copy(paths: string[]): Promise<void> {
    this.operation = {
      type: 'copy',
      paths: [...paths]
    };
  }

  async cut(paths: string[]): Promise<void> {
    this.operation = {
      type: 'cut',
      paths: [...paths]
    };
  }

  getOperation(): FileOperation | null {
    return this.operation;
  }

  clear(): void {
    this.operation = null;
  }

  hasContent(): boolean {
    return this.operation !== null;
  }

  getType(): 'copy' | 'cut' | null {
    return this.operation?.type || null;
  }

  getPaths(): string[] {
    return this.operation?.paths || [];
  }
}