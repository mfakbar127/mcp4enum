import type { Tool, Resource, ResourceTemplate, Prompt } from '@modelcontextprotocol/sdk/types.js';

export interface EnumerationResults {
  url: string;
  endpoint: string;
  timestamp: string;
  tools: Tool[];
  resources: Resource[];
  resourceTemplates: ResourceTemplate[];
  prompts: Prompt[];
}

export interface DiscoveryResults {
  url: string;
  timestamp: string;
  discovered: string[];
  failed: string[];
}

export function formatEnumerationJson(
  url: string,
  endpoint: string,
  tools: Tool[],
  resources: Resource[],
  resourceTemplates: ResourceTemplate[],
  prompts: Prompt[]
): string {
  const results: EnumerationResults = {
    url,
    endpoint,
    timestamp: new Date().toISOString(),
    tools,
    resources,
    resourceTemplates,
    prompts,
  };

  return JSON.stringify(results, null, 2);
}

export function formatDiscoveryJson(url: string, results: Array<{ endpoint: string; success: boolean }>): string {
  const output: DiscoveryResults = {
    url,
    timestamp: new Date().toISOString(),
    discovered: results.filter(r => r.success).map(r => r.endpoint),
    failed: results.filter(r => !r.success).map(r => r.endpoint),
  };

  return JSON.stringify(output, null, 2);
}
