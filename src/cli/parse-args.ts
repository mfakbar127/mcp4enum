import { defineCommand } from 'citty';
import pc from 'picocolors';
import { enumerateCommand } from '../commands/enumerate.js';
import { bruteforceCommand } from '../commands/bruteforce-endpoints.js';

function showCustomHelp() {
  const name = 'mcp4enum';
  const version = '1.0.0';
  const description = 'MCP server enumeration tool for security professionals and CTF players';

  console.log(`${description} (${name} v${version})\n`);
  console.log(`${pc.underline(pc.bold('USAGE'))} ${pc.cyan(name + ' [OPTIONS]')}\n`);
  console.log(pc.underline(pc.bold('CONNECTION (pick one)')));
  console.log();
  console.log(`  ${pc.cyan('--url=<url>')}                 Remote URL (HTTP SSE / Streamable HTTP)`);
  console.log(`  ${pc.cyan('--command=<cmd>')}             Spawn a server as a subprocess (stdio)`);
  console.log(`  ${pc.cyan('--file=<file.ts>')}            Run a server file via tsx/node (stdio)`);
  console.log();
  console.log(pc.underline(pc.bold('ENUMERATION')));
  console.log();
  console.log(`  ${pc.cyan('--endpoint=<path>')}           MCP endpoint path ${pc.dim('(Default: mcp, URL mode only)')}`);
  console.log(`  ${pc.cyan('--tool')}                      List only tools`);
  console.log(`  ${pc.cyan('--resource')}                  List only resources`);
  console.log(`  ${pc.cyan('--list-prompts')}              List only prompts`);
  console.log(`  ${pc.cyan('--list-resource-templates')}   List resource templates`);
  console.log(`  ${pc.cyan('--input-schema')}              Expand tool input schemas`);
  console.log();
  console.log(pc.underline(pc.bold('AUTH')));
  console.log();
  console.log(`  ${pc.cyan('--auth=<token>')}              Bearer token (HTTP header / env var)`);
  console.log();
  console.log(pc.underline(pc.bold('DISCOVERY')));
  console.log();
  console.log(`  ${pc.cyan('-w, --wordlist=<file>')}       Wordlist for endpoint discovery`);
  console.log();
  console.log(pc.underline(pc.bold('OUTPUT')));
  console.log();
  console.log(`  ${pc.cyan('--json')}                      JSON output`);
  console.log(`  ${pc.cyan('-v, --verbose')}               Verbose / debug output`);
  console.log(`  ${pc.cyan('-h, --help')}                  Show this help`);
  console.log();
}

export const mainCommand = defineCommand({
  meta: {
    name: 'mcp4enum',
    version: '1.0.0',
    description: 'MCP server enumeration tool for security professionals and CTF players',
  },
  args: {
    help: {
      type: 'boolean',
      alias: 'h',
      description: 'Show help',
      default: false,
    },
    url: {
      type: 'string',
      description: 'Target URL (e.g., http://target:8080)',
      required: false,
    },
    command: {
      type: 'string',
      description: 'Server command to spawn (stdio)',
      required: false,
    },
    file: {
      type: 'string',
      description: 'Server file to run via tsx/node (stdio)',
      required: false,
    },
    endpoint: {
      type: 'string',
      description: 'MCP endpoint path (URL mode only)',
      default: 'mcp',
    },
    auth: {
      type: 'string',
      description: 'Bearer token for authentication',
      required: false,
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
      description: 'Enumerate only prompts',
      default: false,
    },
    'input-schema': {
      type: 'boolean',
      description: 'Expand tool input schemas',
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
    if (args.help) {
      showCustomHelp();
      return;
    }

    // Endpoint discovery mode
    if (args.wordlist) {
      return bruteforceCommand.run({
        args: {
          url: args.url,
          wordlist: args.wordlist,
          json: args.json,
          verbose: args.verbose,
        },
      });
    }

    // Must have one of --url, --command, --file
    if (!args.url && !args.command && !args.file) {
      console.error(pc.red('✗ Provide one of --url <url>, --command <cmd>, or --file <file>'));
      console.error();
      showCustomHelp();
      process.exit(1);
    }

    // Enumeration mode
    return enumerateCommand.run({ args });
  },
});
