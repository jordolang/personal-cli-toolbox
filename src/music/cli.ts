#!/usr/bin/env node

import { MusicDownloaderCLI, Logger } from './downloader';

/**
 * Main entry point for the music downloader CLI
 * This file handles the command-line interface and integrates with the personal-cli-toolbox
 */

// Handle unhandled rejections and exceptions gracefully
process.on('unhandledRejection', async (reason) => {
  const logger = Logger.getInstance();
  await logger.error('Unhandled Rejection', reason as Error);
  console.error('❌ An unexpected error occurred. Check the log file for details.');
  process.exit(1);
});

process.on('uncaughtException', async (error) => {
  const logger = Logger.getInstance();
  await logger.error('Uncaught Exception', error);
  console.error('❌ An unexpected error occurred. Check the log file for details.');
  process.exit(1);
});

// Handle SIGINT (Ctrl+C) gracefully
process.on('SIGINT', async () => {
  const logger = Logger.getInstance();
  await logger.info('User interrupted the process');
  console.log('\n🛑 Download interrupted by user');
  process.exit(0);
});

// Handle SIGTERM gracefully
process.on('SIGTERM', async () => {
  const logger = Logger.getInstance();
  await logger.info('Process terminated');
  console.log('\n🛑 Download terminated');
  process.exit(0);
});

/**
 * Main function to run the CLI
 */
async function main(): Promise<void> {
  try {
    const cli = new MusicDownloaderCLI();
    const args = process.argv.slice(2);
    
    await cli.run(args);
  } catch (error) {
    const logger = Logger.getInstance();
    await logger.error('CLI main function failed', error as Error);
    console.error('❌ Failed to start music downloader:', (error as Error).message);
    process.exit(1);
  }
}

// Run the CLI if this file is executed directly
if (require.main === module) {
  main().catch(async (error) => {
    const logger = Logger.getInstance();
    await logger.error('Main execution failed', error);
    console.error('❌ Critical error:', error.message);
    process.exit(1);
  });
}

export { main };
