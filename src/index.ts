#!/usr/bin/env node

import { CLI } from './cli/index';
import chalk from 'chalk';

async function main() {
  try {
    const cli = new CLI();
    await cli.run();
  } catch (error) {
    console.error(chalk.red('❌ Fatal Error:'), error instanceof Error ? error.message : error);
    if (process.env['DEBUG']) {
      console.error(chalk.gray('Stack trace:'), error);
    }
    process.exit(1);
  }
}

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error(chalk.red('❌ Uncaught Exception:'), error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error(chalk.red('❌ Unhandled Rejection at:'), promise, 'reason:', reason);
  process.exit(1);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log(chalk.yellow('\n👋 Goodbye!'));
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log(chalk.yellow('\n👋 Goodbye!'));
  process.exit(0);
});

main();
