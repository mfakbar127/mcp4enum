import { readFile } from 'node:fs/promises';
import { ValidationError } from '../utils/errors.js';
import { logVerbose } from '../utils/logger.js';

export async function loadWordlist(filePath: string): Promise<string[]> {
  try {
    logVerbose(`Loading wordlist from ${filePath}`);
    const content = await readFile(filePath, 'utf-8');
    const lines = content
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0 && !line.startsWith('#'));

    logVerbose(`Loaded ${lines.length} endpoints from wordlist`);
    return lines;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new ValidationError(`Failed to load wordlist: ${message}`);
  }
}

export const DEFAULT_ENDPOINTS = [
  'mcp',
  'mcp/sse',
  'sse',
  'api/mcp',
  'api/mcp/sse',
  'v1/mcp',
  'v1/mcp/sse',
  'mcp/v1',
  'mcp/v1/sse',
  'stream',
  'events',
  'mcp/stream',
  'mcp/events',
];
