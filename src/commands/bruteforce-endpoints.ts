import { defineCommand } from 'citty';
import { MCPClient } from '../mcp/client.js';
import { loadWordlist, DEFAULT_ENDPOINTS } from '../wordlist/loader.js';
import { ValidationError } from '../utils/errors.js';
import { setLoggerOptions, logVerbose, success, error, info, warn } from '../utils/logger.js';
import { formatDiscoveryResults } from '../output/table.js';
import { formatDiscoveryJson } from '../output/json.js';
import { formatDiscoverySummary } from '../output/summary.js';
import process from 'node:process';

interface BruteforceArgs {
  url: string | undefined;
  wordlist: string | undefined;
  json: boolean;
  verbose: boolean;
}

export const bruteforceCommand = defineCommand({
  meta: {
    name: 'bruteforce',
    description: 'Bruteforce MCP endpoints using wordlist',
  },
  args: {},
  async run({ args }: { args: BruteforceArgs }) {
    setLoggerOptions({ verbose: args.verbose });

    if (!args.url) {
      error('Target URL is required. Use --url <url>');
      process.exit(2);
    }

    // Validate URL format
    try {
      new URL(args.url);
    } catch {
      error(`Invalid URL format: ${args.url}`);
      process.exit(2);
    }

    const client = new MCPClient();
    const results: Array<{ endpoint: string; success: boolean }> = [];

    try {
      // Load endpoints to test
      let endpoints: string[];
      if (args.wordlist) {
        endpoints = await loadWordlist(args.wordlist);
      } else {
        endpoints = DEFAULT_ENDPOINTS;
        info(`Using default endpoint list (${endpoints.length} endpoints)`);
      }

      info(`Probing ${endpoints.length} endpoints on ${args.url}...`);
      logVerbose('This may take a moment...');

      // Test each endpoint
      for (const endpoint of endpoints) {
        const success = await client.probeEndpoint(args.url, endpoint);
        results.push({ endpoint, success });

        if (success) {
          logVerbose(`Found MCP endpoint: ${endpoint}`);
        }
      }

      const found = results.filter(r => r.success);
      const failed = results.filter(r => !r.success);

      if (args.json) {
        console.log(formatDiscoveryJson(args.url, results));
      } else {
        console.log(formatDiscoveryResults(results));
        console.log(formatDiscoverySummary(args.url, found.length, failed.length));

        if (found.length > 0) {
          success(`Found ${found.length} valid MCP endpoint(s)`);
          for (const result of found) {
            info(`  ${args.url}/${result.endpoint}`);
          }
        } else {
          warn('No valid MCP endpoints discovered');
        }
      }

      process.exit(found.length > 0 ? 0 : 1);
    } catch (err) {
      if (err instanceof ValidationError) {
        error(err.message);
        process.exit(2);
      }

      const message = err instanceof Error ? err.message : String(err);
      error(`Discovery failed: ${message}`);
      process.exit(1);
    }
  },
});
