import blessed from 'blessed';
import { FileExplorer } from '../core/explorer.js';
import { FileEntry } from '../core/types.js';
import { FilePreview } from '../preview/preview.js';
import chalk from 'chalk';
import * as path from 'path';

export class ExplorerUI {
  private screen: blessed.Widgets.Screen;
  private fileList: blessed.Widgets.ListElement;
  private previewBox: blessed.Widgets.BoxElement;
  private statusBar: blessed.Widgets.BoxElement;
  private pathBar: blessed.Widgets.BoxElement;
  private helpBar: blessed.Widgets.BoxElement;
  private explorer: FileExplorer;
  private selectedFiles: Set<string> = new Set();
  private currentFiles: FileEntry[] = [];

  constructor(explorer: FileExplorer) {
    this.explorer = explorer;
    this.screen = blessed.screen({
      smartCSR: true,
      title: 'Vibe File Explorer'
    });

    this.pathBar = blessed.box({
      top: 0,
      left: 0,
      width: '100%',
      height: 1,
      style: {
        fg: 'white',
        bg: 'blue'
      }
    });

    this.fileList = blessed.list({
      top: 1,
      left: 0,
      width: '50%',
      height: '100%-4',
      keys: true,
      vi: true,
      mouse: true,
      scrollbar: {
        ch: ' ',
        track: {
          bg: 'cyan'
        },
        style: {
          inverse: true
        }
      },
      style: {
        item: {
          hover: {
            bg: 'blue'
          }
        },
        selected: {
          bg: 'blue',
          bold: true
        }
      }
    });

    this.previewBox = blessed.box({
      top: 1,
      left: '50%',
      width: '50%',
      height: '100%-4',
      scrollable: true,
      alwaysScroll: true,
      mouse: true,
      keys: true,
      vi: true,
      scrollbar: {
        ch: ' ',
        track: {
          bg: 'cyan'
        }
      },
      border: {
        type: 'line'
      },
      style: {
        border: {
          fg: 'cyan'
        }
      },
      label: ' Preview '
    });

    this.statusBar = blessed.box({
      bottom: 1,
      left: 0,
      width: '100%',
      height: 1,
      style: {
        fg: 'white',
        bg: 'black'
      }
    });

    this.helpBar = blessed.box({
      bottom: 0,
      left: 0,
      width: '100%',
      height: 1,
      style: {
        fg: 'black',
        bg: 'white'
      }
    });

    this.screen.append(this.pathBar);
    this.screen.append(this.fileList);
    this.screen.append(this.previewBox);
    this.screen.append(this.statusBar);
    this.screen.append(this.helpBar);

    this.setupKeyBindings();
    this.updateHelpBar();
  }

  private setupKeyBindings(): void {
    this.fileList.on('select', async (item, index) => {
      const file = this.currentFiles[index];
      if (file.isDirectory) {
        await this.navigateToDirectory(file.path);
      } else {
        await this.previewFile(file.path);
      }
    });

    this.fileList.key(['space'], () => {
      const index = this.fileList.selected;
      const file = this.currentFiles[index];
      if (file) {
        if (this.selectedFiles.has(file.path)) {
          this.selectedFiles.delete(file.path);
        } else {
          this.selectedFiles.add(file.path);
        }
        this.refreshFileList();
      }
    });

    this.screen.key(['q', 'C-c'], () => {
      return process.exit(0);
    });

    this.screen.key(['h'], () => {
      this.explorer.toggleHidden();
      this.refreshDirectory();
    });

    this.screen.key(['backspace', 'left'], async () => {
      await this.navigateUp();
    });

    this.screen.key(['c'], async () => {
      if (this.selectedFiles.size > 0) {
        await this.explorer.copy(Array.from(this.selectedFiles));
        this.updateStatus(`Copied ${this.selectedFiles.size} item(s)`);
      }
    });

    this.screen.key(['x'], async () => {
      if (this.selectedFiles.size > 0) {
        await this.explorer.cut(Array.from(this.selectedFiles));
        this.updateStatus(`Cut ${this.selectedFiles.size} item(s)`);
      }
    });

    this.screen.key(['v'], async () => {
      try {
        await this.explorer.paste();
        this.updateStatus('Paste completed');
        await this.refreshDirectory();
      } catch (error: any) {
        this.updateStatus(`Paste failed: ${error.message}`);
      }
    });

    this.screen.key(['delete', 'd'], async () => {
      if (this.selectedFiles.size > 0) {
        const confirmed = await this.confirm(`Delete ${this.selectedFiles.size} item(s)?`);
        if (confirmed) {
          await this.explorer.delete(Array.from(this.selectedFiles));
          this.selectedFiles.clear();
          await this.refreshDirectory();
        }
      }
    });

    this.screen.key(['n'], async () => {
      const name = await this.prompt('Create directory:');
      if (name) {
        await this.explorer.createDirectory(name);
        await this.refreshDirectory();
      }
    });

    this.screen.key(['r'], async () => {
      const index = this.fileList.selected;
      const file = this.currentFiles[index];
      if (file) {
        const newName = await this.prompt('Rename to:', file.name);
        if (newName && newName !== file.name) {
          await this.explorer.rename(file.name, newName);
          await this.refreshDirectory();
        }
      }
    });

    this.screen.key(['1'], () => {
      this.explorer.setViewMode('list');
      this.refreshFileList();
    });

    this.screen.key(['2'], () => {
      this.explorer.setViewMode('grid');
      this.refreshFileList();
    });

    this.screen.key(['3'], () => {
      this.explorer.setViewMode('tree');
      this.refreshFileList();
    });

    this.screen.key(['s'], () => {
      this.showSortMenu();
    });

    this.screen.key(['g'], () => {
      this.showGoToMenu();
    });

    this.screen.key(['C-r', 'f5'], async () => {
      await this.refreshDirectory();
      this.updateStatus('Refreshed');
    });
  }

  private updateHelpBar(): void {
    const shortcuts = [
      'q:Quit',
      'h:Hidden',
      'Space:Select',
      'c:Copy',
      'x:Cut',
      'v:Paste',
      'd:Delete',
      'n:NewDir',
      'r:Rename',
      's:Sort',
      'g:GoTo'
    ];
    this.helpBar.setContent(shortcuts.join(' | '));
  }

  private updatePathBar(): void {
    const currentPath = this.explorer.getCurrentPath();
    const options = this.explorer.getOptions();
    const hiddenStatus = options.showHidden ? '[H]' : '';
    this.pathBar.setContent(` ${currentPath} ${hiddenStatus}`);
  }

  private updateStatus(message: string): void {
    this.statusBar.setContent(` ${message}`);
    this.screen.render();
  }

  private async refreshDirectory(): Promise<void> {
    try {
      this.currentFiles = await this.explorer.listDirectory();
      this.refreshFileList();
      this.updatePathBar();
      this.screen.render();
    } catch (error: any) {
      this.updateStatus(`Error: ${error.message}`);
    }
  }

  private refreshFileList(): void {
    const items = this.currentFiles.map(file => {
      const icon = file.isDirectory ? '📁' : '📄';
      const selected = this.selectedFiles.has(file.path) ? '*' : ' ';
      const size = file.size ? `${(file.size / 1024).toFixed(1)}K` : '';
      const name = file.name.padEnd(30);
      const sizeStr = size.padStart(8);
      return `${selected} ${icon} ${name} ${sizeStr}`;
    });

    this.fileList.setItems(items);
    this.screen.render();
  }

  private async navigateToDirectory(dirPath: string): Promise<void> {
    try {
      await this.explorer.navigate(dirPath);
      this.selectedFiles.clear();
      await this.refreshDirectory();
    } catch (error: any) {
      this.updateStatus(`Cannot navigate: ${error.message}`);
    }
  }

  private async navigateUp(): Promise<void> {
    const currentPath = this.explorer.getCurrentPath();
    const parentPath = path.dirname(currentPath);
    if (parentPath !== currentPath) {
      await this.navigateToDirectory(parentPath);
    }
  }

  private async previewFile(filePath: string): Promise<void> {
    try {
      const preview = await this.explorer.preview(filePath);
      this.previewBox.setContent(preview);
      this.previewBox.setScrollPerc(0);
      this.screen.render();
    } catch (error: any) {
      this.previewBox.setContent(`Error: ${error.message}`);
      this.screen.render();
    }
  }

  private async confirm(message: string): Promise<boolean> {
    return new Promise((resolve) => {
      const box = blessed.question({
        parent: this.screen,
        border: 'line',
        height: 'shrink',
        width: 'half',
        top: 'center',
        left: 'center',
        label: ' Confirm ',
        tags: true,
        keys: true,
        hidden: false
      });

      box.ask(message, (err, result) => {
        resolve(result === true || result === 'y' || result === 'yes');
      });
    });
  }

  private async prompt(message: string, defaultValue?: string): Promise<string | null> {
    return new Promise((resolve) => {
      const box = blessed.prompt({
        parent: this.screen,
        border: 'line',
        height: 'shrink',
        width: 'half',
        top: 'center',
        left: 'center',
        label: ' Input ',
        tags: true,
        keys: true,
        hidden: false
      });

      box.input(message, defaultValue || '', (err, result) => {
        resolve(result || null);
      });
    });
  }

  private showSortMenu(): void {
    const menu = blessed.list({
      parent: this.screen,
      border: 'line',
      height: 6,
      width: 20,
      top: 'center',
      left: 'center',
      label: ' Sort By ',
      keys: true,
      vi: true,
      mouse: true,
      style: {
        selected: {
          bg: 'blue'
        }
      }
    });

    menu.setItems(['Name', 'Size', 'Modified']);

    menu.on('select', (item, index) => {
      const sortOptions = ['name', 'size', 'modified'] as const;
      this.explorer.setSortBy(sortOptions[index]);
      menu.destroy();
      this.refreshFileList();
    });

    menu.key(['escape', 'q'], () => {
      menu.destroy();
      this.screen.render();
    });

    menu.focus();
    this.screen.render();
  }

  private showGoToMenu(): void {
    const menu = blessed.list({
      parent: this.screen,
      border: 'line',
      height: 10,
      width: 30,
      top: 'center',
      left: 'center',
      label: ' Go To ',
      keys: true,
      vi: true,
      mouse: true,
      style: {
        selected: {
          bg: 'blue'
        }
      }
    });

    const items = [
      'Home',
      'Documents',
      'Downloads',
      'Desktop',
      'Root (/)',
      'Enter Path...'
    ];

    menu.setItems(items);

    menu.on('select', async (item, index) => {
      menu.destroy();
      
      let targetPath: string | null = null;
      
      switch (index) {
        case 0: targetPath = process.env.HOME || process.env.USERPROFILE || '/'; break;
        case 1: targetPath = path.join(process.env.HOME || process.env.USERPROFILE || '/', 'Documents'); break;
        case 2: targetPath = path.join(process.env.HOME || process.env.USERPROFILE || '/', 'Downloads'); break;
        case 3: targetPath = path.join(process.env.HOME || process.env.USERPROFILE || '/', 'Desktop'); break;
        case 4: targetPath = '/'; break;
        case 5:
          targetPath = await this.prompt('Enter path:');
          break;
      }
      
      if (targetPath) {
        await this.navigateToDirectory(targetPath);
      }
    });

    menu.key(['escape', 'q'], () => {
      menu.destroy();
      this.screen.render();
    });

    menu.focus();
    this.screen.render();
  }

  async start(): Promise<void> {
    await this.refreshDirectory();
    this.fileList.focus();
    this.screen.render();
  }
}