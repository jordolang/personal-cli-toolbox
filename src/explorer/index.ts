#!/usr/bin/env node
import { Command } from 'commander';
import { FileExplorer } from './core/explorer.js';
import { ExplorerUI } from './ui/interface.js';

const program = new Command();

program
  .name('explorer')
  .description('Full-featured CLI file explorer with network support')
  .version('1.0.0');

program
  .command('launch')
  .alias('start')
  .description('Launch the interactive file explorer')
  .option('-p, --path <path>', 'Start in specific directory', process.cwd())
  .option('-s, --show-hidden', 'Show hidden files by default', false)
  .option('-v, --view <mode>', 'View mode (list, grid, tree)', 'list')
  .action(async (options) => {
    const explorer = new FileExplorer({
      startPath: options.path,
      showHidden: options.showHidden,
      viewMode: options.view
    });
    
    const ui = new ExplorerUI(explorer);
    await ui.start();
  });

program
  .command('browse <path>')
  .description('Browse a specific path (local, ftp://, smb://, webdav://, nfs://)')
  .option('-r, --recursive', 'List recursively', false)
  .action(async (path, options) => {
    const explorer = new FileExplorer();
    await explorer.browse(path, options);
  });

program
  .command('preview <file>')
  .description('Preview a file')
  .option('-t, --type <type>', 'Force preview type (text, image, hex)', 'auto')
  .action(async (file, options) => {
    const explorer = new FileExplorer();
    await explorer.preview(file, options.type);
  });

program.parse();