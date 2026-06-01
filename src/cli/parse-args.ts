import { defineCommand } from 'citty';
import { enumerateCommand } from '../commands/enumerate.js';
import { bruteforceCommand } from '../commands/bruteforce-endpoints.js';

export const mainCommand = defineCommand({
  meta: {
    name: 'mcp4enum',
    version: '1.0.0',
    description: 'MCP server enumeration tool for security professionals and CTF players',
  },
  args: {
    url: {
      type: 'string',
      description: 'Target URL (e.g., http://target:8080)',
      required: false,
    },
    endpoint: {
      type: 'string',
      description: 'MCP endpoint path (e.g., mcp)',
      default: 'mcp',
    },
    tool: {
      type: 'boolean',
      description: 'Enumerate only tools',
      default: false,
    },
    resource: {
      type: 'boolean',
      description: 'Enumerate only resources',
      default: false,
    },
    'list-resource-templates': {
      type: 'boolean',
      description: 'Enumerate resource templates',
      default: false,
    },
    'list-prompts': {
      type: 'boolean',
      description: 'Enumerate prompts',
      default: false,
    },
    wordlist: {
      type: 'string',
      alias: 'w',
      description: 'Wordlist file for endpoint discovery',
      required: false,
    },
    json: {
      type: 'boolean',
      description: 'Output results as JSON',
      default: false,
    },
    verbose: {
      type: 'boolean',
      alias: 'v',
      description: 'Enable verbose output',
      default: false,
    },
  },
  run({ args }) {
    // Determine which command to run based on arguments
    if (args.wordlist) {
      // Endpoint discovery mode
      return bruteforceCommand.run({ args: { url: args.url, wordlist: args.wordlist, json: args.json, verbose: args.verbose } });
    }

    // Enumeration mode
    return enumerateCommand.run({ args });
  },
});
