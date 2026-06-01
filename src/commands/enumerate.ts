import { defineCommand } from 'citty';
import { MCPClient } from '../mcp/client.js';
import { ValidationError } from '../utils/errors.js';
import { setLoggerOptions, logVerbose, success, error, warn, header, info } from '../utils/logger.js';
import { formatToolsTable, formatResourcesTable, formatResourceTemplatesTable, formatPromptsTable } from '../output/table.js';
import { formatEnumerationJson } from '../output/json.js';
import { formatSummary, formatTargetInfo } from '../output/summary.js';
import process from 'node:process';

interface EnumerateArgs {
  url: string | undefined;
  endpoint: string;
  tool: boolean;
  resource: boolean;
  'list-resource-templates': boolean;
  'list-prompts': boolean;
  json: boolean;
  verbose: boolean;
}

export const enumerateCommand = defineCommand({
  meta: {
    name: 'enumerate',
    description: 'Enumerate MCP server capabilities',
  },
  args: {}, // Args handled at main level
  async run({ args }: { args: EnumerateArgs }) {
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

    try {
      info(`Connecting to ${args.url}/${args.endpoint}...`);
      await client.connect({ url: args.url, endpoint: args.endpoint });
      success('Connected successfully');

      // Determine what to enumerate
      const enumerateAll = !args.tool && !args.resource && !args['list-resource-templates'] && !args['list-prompts'];

      let tools: any[] = [];
      let resources: any[] = [];
      let resourceTemplates: any[] = [];
      let prompts: any[] = [];

      if (enumerateAll || args.tool) {
        tools = await client.listTools();
      }

      if (enumerateAll || args.resource) {
        resources = await client.listResources();
      }

      if (enumerateAll || args['list-resource-templates']) {
        resourceTemplates = await client.listResourceTemplates();
      }

      if (enumerateAll || args['list-prompts']) {
        prompts = await client.listPrompts();
      }

      await client.disconnect();

      if (args.json) {
        console.log(formatEnumerationJson(args.url, args.endpoint, tools, resources, resourceTemplates, prompts));
      } else {
        console.log(formatTargetInfo(args.url, args.endpoint));

        if (enumerateAll || args.tool) {
          console.log(formatToolsTable(tools));
        }

        if (enumerateAll || args.resource) {
          console.log(formatResourcesTable(resources));
        }

        if (enumerateAll || args['list-resource-templates']) {
          console.log(formatResourceTemplatesTable(resourceTemplates));
        }

        if (enumerateAll || args['list-prompts']) {
          console.log(formatPromptsTable(prompts));
        }

        console.log(formatSummary({
          tools: tools.length,
          resources: resources.length,
          resourceTemplates: resourceTemplates.length,
          prompts: prompts.length,
        }));
      }

      process.exit(0);
    } catch (err) {
      await client.disconnect().catch(() => {});

      if (err instanceof ValidationError) {
        error(err.message);
        process.exit(2);
      }

      const message = err instanceof Error ? err.message : String(err);
      error(`Enumeration failed: ${message}`);
      process.exit(1);
    }
  },
});
