#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createLifevorMcpServer } from './server.js';

async function main() {
  const server = createLifevorMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error('[lifevor-mcp] Fatal startup error:', error);
  process.exit(1);
});
