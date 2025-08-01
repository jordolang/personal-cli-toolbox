import * as path from 'path';
import * as fs from 'fs/promises';
import { PreviewOptions } from '../core/types.js';
import chalk from 'chalk';

export class FilePreview {
  private readonly textExtensions = ['.txt', '.md', '.js', '.ts', '.json', '.xml', '.html', '.css', '.py', '.java', '.c', '.cpp', '.h', '.log', '.yaml', '.yml', '.toml', '.ini', '.conf', '.sh', '.bat', '.ps1'];
  private readonly imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.webp'];
  private readonly maxPreviewSize = 1024 * 1024; // 1MB

  async generate(filePath: string, content: Buffer, type?: string): Promise<string> {
    const ext = path.extname(filePath).toLowerCase();
    const detectedType = type || this.detectType(ext);
    
    switch (detectedType) {
      case 'text':
        return this.previewText(content);
      case 'image':
        return this.previewImage(filePath, content);
      case 'hex':
        return this.previewHex(content);
      default:
        return this.previewAuto(filePath, content);
    }
  }

  private detectType(ext: string): string {
    if (this.textExtensions.includes(ext)) return 'text';
    if (this.imageExtensions.includes(ext)) return 'image';
    return 'hex';
  }

  private async previewAuto(filePath: string, content: Buffer): Promise<string> {
    const ext = path.extname(filePath).toLowerCase();
    
    if (this.isTextContent(content)) {
      return this.previewText(content);
    } else if (this.imageExtensions.includes(ext)) {
      return this.previewImage(filePath, content);
    } else {
      return this.previewHex(content);
    }
  }

  private isTextContent(content: Buffer): boolean {
    const sample = content.slice(0, Math.min(512, content.length));
    for (let i = 0; i < sample.length; i++) {
      const byte = sample[i];
      if (byte === 0 || (byte < 32 && byte !== 9 && byte !== 10 && byte !== 13)) {
        return false;
      }
    }
    return true;
  }

  private previewText(content: Buffer, options: PreviewOptions = {}): string {
    const text = content.toString('utf-8');
    const lines = text.split('\n');
    const maxLines = options.maxLines || 50;
    
    let preview = '';
    const totalLines = lines.length;
    const displayLines = Math.min(totalLines, maxLines);
    
    for (let i = 0; i < displayLines; i++) {
      const lineNum = (i + 1).toString().padStart(4, ' ');
      preview += chalk.gray(lineNum + ' │ ') + lines[i] + '\n';
    }
    
    if (totalLines > maxLines) {
      preview += chalk.yellow(`\n... ${totalLines - maxLines} more lines ...`);
    }
    
    return preview;
  }

  private previewImage(filePath: string, content: Buffer): string {
    const stats = {
      size: content.length,
      sizeKB: (content.length / 1024).toFixed(2),
      sizeMB: (content.length / 1024 / 1024).toFixed(2)
    };
    
    let preview = chalk.cyan('Image Preview\n');
    preview += chalk.gray('─'.repeat(50)) + '\n';
    preview += `File: ${path.basename(filePath)}\n`;
    preview += `Type: ${path.extname(filePath).substring(1).toUpperCase()}\n`;
    preview += `Size: ${stats.sizeKB} KB`;
    
    if (parseFloat(stats.sizeMB) > 1) {
      preview += ` (${stats.sizeMB} MB)`;
    }
    
    preview += '\n\n';
    preview += chalk.yellow('Note: For full image preview, open with an image viewer.\n');
    preview += chalk.gray('Terminal-based image preview requires additional tools.\n');
    
    return preview;
  }

  private previewHex(content: Buffer): string {
    const maxBytes = 512;
    const bytes = Math.min(content.length, maxBytes);
    let preview = chalk.cyan('Hexadecimal Preview\n');
    preview += chalk.gray('─'.repeat(70)) + '\n';
    
    for (let i = 0; i < bytes; i += 16) {
      const offset = i.toString(16).padStart(8, '0');
      preview += chalk.gray(offset + '  ');
      
      // Hex bytes
      for (let j = 0; j < 16; j++) {
        if (i + j < bytes) {
          const byte = content[i + j];
          preview += byte.toString(16).padStart(2, '0') + ' ';
        } else {
          preview += '   ';
        }
        
        if (j === 7) preview += ' ';
      }
      
      preview += ' ';
      
      // ASCII representation
      for (let j = 0; j < 16 && i + j < bytes; j++) {
        const byte = content[i + j];
        if (byte >= 32 && byte <= 126) {
          preview += String.fromCharCode(byte);
        } else {
          preview += chalk.gray('.');
        }
      }
      
      preview += '\n';
    }
    
    if (content.length > maxBytes) {
      preview += chalk.yellow(`\n... ${content.length - maxBytes} more bytes ...`);
    }
    
    return preview;
  }

  async previewFile(filePath: string, options: PreviewOptions = {}): Promise<void> {
    try {
      const content = await fs.readFile(filePath);
      const preview = await this.generate(filePath, content);
      console.log(preview);
    } catch (error: any) {
      console.error(chalk.red(`Failed to preview file: ${error.message}`));
    }
  }
}