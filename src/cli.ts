import { runMain } from 'citty';
import { mainCommand } from './cli/parse-args.js';
import process from 'node:process';

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\nInterrupted. Exiting...');
  process.exit(130);
});

// Handle unhandled rejections
process.on('unhandledRejection', (err) => {
  console.error('Unexpected error:', err instanceof Error ? err.message : err);
  if (process.env['DEBUG']) {
    console.error(err);
  }
  process.exit(1);
});

void runMain(mainCommand);
