#!/usr/bin/env node
import '@difflaw/client-contract';
import '@difflaw/local-client';
import '@difflaw/presentation';
import { USAGE } from './usage.js';

function main(argv: string[]): number {
  const args = argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(USAGE);
    return 0;
  }

  console.error(`Unsupported argument(s): ${args.join(' ')}`);
  console.error('');
  console.error(USAGE);
  return 1;
}

process.exitCode = main(process.argv);
