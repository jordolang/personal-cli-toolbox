#!/usr/bin/env node

import { CLI } from './cli/index.js';

async function main() {
  const cli = new CLI();
  await cli.run();
}

main().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});
