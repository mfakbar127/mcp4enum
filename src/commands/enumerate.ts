import { defineCommand } from 'citty';
import { existsSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import process from 'node:process';
import { MCPClient } from '../mcp/client.js';
import { ValidationError } from '../utils/errors.js';
import { setLoggerOptions, logVerbose, error, warn, info } from '../utils/logger.js';
import {
  formatToolsTable,
  formatResourcesTable,
  formatResourceTemplatesTable,
  formatPromptsTable,
  renderInputSchema,
} from '../output/table.js';
import { formatEnumerationJson } from '../output/json.js';
import { formatSummary, formatTargetInfo } from '../output/summary.js';

interface EnumerateArgs {
  url: string | undefined;
  command: string | undefined;
  file: string | undefined;
  endpoint: string;
  auth: string | undefined;
  tool: boolean;
  resource: boolean;
  'list-resource-templates': boolean;
  'list-prompts': boolean;
  'input-schema': boolean;
  json: boolean;
  verbose: boolean;
}

/**
 * Parse a --file spec like "path/to/server.ts" or "path/to/server.ts:exportName".
 */
function parseFileSpec(spec: string): {
  filePath: string;
  exportName: string;
  isTypeScript: boolean;
} {
  const colonIdx = spec.lastIndexOf(':');
  let filePart: string;
  let exportName: string;

  if (colonIdx > 1) {
    filePart = spec.slice(0, colonIdx);
    exportName = spec.slice(colonIdx + 1) || 'default';
  } else {
    filePart = spec;
    exportName = 'default';
  }

  const filePath = resolve(process.cwd(), filePart);

  if (!existsSync(filePath)) {
    throw new ValidationError(`File not found: ${filePath}`);
  }

  const ext = extname(filePath).toLowerCase();
  const isTypeScript = ext === '.ts' || ext === '.tsx' || ext === '.mts';

  return { filePath, exportName, isTypeScript };
}

export const enumerateCommand = defineCommand({
  meta: {
    name: 'enumerate',
    description: 'Enumerate MCP server capabilities',
  },
  args: {},
  async run({ args }: { args: EnumerateArgs }) {
    setLoggerOptions({ verbose: args.verbose });

    // Resolve connection mode (one of --url, --command, --file)
    const mode: 'url' | 'stdio' =
      args.url ? 'url' : (args.command || args.file) ? 'stdio' : 'url';

    // If --url provided, validate it
    if (args.url) {
      try {
        new URL(args.url);
      } catch {
        error(`Invalid URL format: ${args.url}`);
        process.exit(2);
      }
    }

    // Resolve command + args for --file spec
    let stdioCommand: string | undefined;
    let stdioArgs: string[] | undefined;
    if (args.file) {
      try {
        const spec = parseFileSpec(args.file);
        stdioCommand = spec.isTypeScript ? 'npx' : 'node';
        stdioArgs = spec.isTypeScript ? ['tsx', spec.filePath] : [spec.filePath];
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(2);
      }
    } else if (args.command) {
      const parts = args.command.split(/\s+/);
      stdioCommand = parts[0];
      stdioArgs = parts.slice(1);
    }

    // Determine what to enumerate
    const enumerateAll =
      !args.tool &&
      !args.resource &&
      !args['list-resource-templates'] &&
      !args['list-prompts'];

    const shouldFetchTools = enumerateAll || args.tool;
    const shouldFetchResources = enumerateAll || args.resource;
    const shouldFetchResourceTemplates = enumerateAll || args['list-resource-templates'];
    const shouldFetchPrompts = enumerateAll || args['list-prompts'];

    const client = new MCPClient();

    try {
      // Connect
      if (mode === 'stdio' && stdioCommand) {
        info(`Connecting via stdio: ${stdioCommand} ${(stdioArgs ?? []).join(' ')}`);
        await client.connect(
          { kind: 'stdio', command: stdioCommand, args: stdioArgs },
          { auth: args.auth },
        );
      } else if (args.url) {
        info(`Connecting to ${args.url}/${args.endpoint}…`);
        await client.connect(
          { kind: 'http', url: args.url, endpoint: args.endpoint },
          { auth: args.auth },
        );
      }

      info('Connected successfully');

      // Phase 4 — Parallel fail-soft fetch (inspect strategy)
      info('Enumerating server capabilities…');

      const [tools, resources, resourceTemplates, prompts] = await Promise.all([
        shouldFetchTools
          ? client.listTools()
          : ([] as Awaited<ReturnType<typeof client.listTools>>),
        shouldFetchResources
          ? client.listResources()
          : ([] as Awaited<ReturnType<typeof client.listResources>>),
        shouldFetchResourceTemplates
          ? client.listResourceTemplates()
          : ([] as Awaited<ReturnType<typeof client.listResourceTemplates>>),
        shouldFetchPrompts
          ? client.listPrompts()
          : ([] as Awaited<ReturnType<typeof client.listPrompts>>),
      ]);

      // Phase 5 — Render output
      if (args.json) {
        console.log(
          formatEnumerationJson(
            args.url ?? stdioCommand ?? args.file ?? '',
            args.endpoint,
            tools,
            resources,
            resourceTemplates,
            prompts,
          ),
        );
      } else {
        if (args.url) {
          console.log(formatTargetInfo(args.url, args.endpoint));
        } else if (args.file) {
          console.log(formatTargetInfo(args.file, 'stdio'));
        } else if (args.command) {
          console.log(formatTargetInfo(args.command, 'stdio'));
        }

        if (shouldFetchTools) {
          console.log(formatToolsTable(tools, args['input-schema']));
        }
        if (shouldFetchResources) {
          console.log(formatResourcesTable(resources));
        }
        if (shouldFetchResourceTemplates) {
          console.log(formatResourceTemplatesTable(resourceTemplates));
        }
        if (shouldFetchPrompts) {
          console.log(formatPromptsTable(prompts));
        }

        console.log(
          formatSummary({
            tools: tools.length,
            resources: resources.length,
            resourceTemplates: resourceTemplates.length,
            prompts: prompts.length,
          }),
        );
      }

      process.exit(0);
    } catch (err) {
      if (err instanceof ValidationError) {
        error(err.message);
        process.exit(2);
      }

      const message = err instanceof Error ? err.message : String(err);
      error(`Enumeration failed: ${message}`);
      process.exit(1);
    } finally {
      await client.disconnect().catch(() => {});
    }
  },
});
