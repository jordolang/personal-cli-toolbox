#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
const packageJson = require('../../package.json');
const { version } = packageJson;

export class CLI {
  private program: Command;

  constructor() {
    this.program = new Command();
    this.setupCommands();
  }

  private setupCommands() {
    this.program
      .name('pct')
      .description('Personal CLI Toolbox - A comprehensive toolkit for automation and productivity')
      .version(version, '-v, --version', 'Display version information');

    this.program
      .command('hello')
      .description('Say hello - test command')
      .action(() => {
        console.log(chalk.green('Hello from Personal CLI Toolbox!'));
        console.log(chalk.blue('Your toolbox is ready to use.'));
      });

    this.program
      .command('info')
      .description('Display system information')
      .action(() => {
        console.log(chalk.cyan('System Information:'));
        console.log(`Platform: ${process.platform}`);
        console.log(`Node.js Version: ${process.version}`);
        console.log(`Architecture: ${process.arch}`);
      });
  }

  async run() {
    await this.program.parseAsync(process.argv);
  }
}
