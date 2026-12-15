#!/usr/bin/env node
import { runCli } from '../src/cli.mjs';
import { startMcpServer } from '../src/mcp-server.mjs';

const args = process.argv.slice(2);
if (args.includes('--mcp') || args.length === 0) {
  startMcpServer();
} else {
  runCli(args).catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  });
}
