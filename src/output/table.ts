import type { Tool, Resource, ResourceTemplate, Prompt } from '@modelcontextprotocol/sdk/types.js';
import pc from 'picocolors';

function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return `${str.slice(0, maxLength - 3)}...`;
}

export function formatToolsTable(tools: Tool[]): string {
  if (tools.length === 0) {
    return pc.dim('  No tools discovered');
  }

  const lines: string[] = [];
  lines.push(pc.bold(`\n  Tools (${tools.length}):`));
  lines.push('');

  for (const tool of tools) {
    lines.push(`  ${pc.cyan('•')} ${pc.bold(tool.name)}`);
    if (tool.description) {
      lines.push(`    ${pc.dim(truncate(tool.description, 70))}`);
    }
  }

  return lines.join('\n');
}

export function formatResourcesTable(resources: Resource[]): string {
  if (resources.length === 0) {
    return pc.dim('  No resources discovered');
  }

  const lines: string[] = [];
  lines.push(pc.bold(`\n  Resources (${resources.length}):`));
  lines.push('');

  for (const resource of resources) {
    lines.push(`  ${pc.magenta('•')} ${pc.bold(resource.uri)}`);
    if (resource.name) {
      lines.push(`    ${pc.dim(resource.name)}`);
    }
    if (resource.mimeType) {
      lines.push(`    ${pc.dim(`MIME: ${resource.mimeType}`)}`);
    }
  }

  return lines.join('\n');
}

export function formatResourceTemplatesTable(templates: ResourceTemplate[]): string {
  if (templates.length === 0) {
    return pc.dim('  No resource templates discovered');
  }

  const lines: string[] = [];
  lines.push(pc.bold(`\n  Resource Templates (${templates.length}):`));
  lines.push('');

  for (const template of templates) {
    lines.push(`  ${pc.yellow('•')} ${pc.bold(template.uriTemplate)}`);
    if (template.name) {
      lines.push(`    ${pc.dim(template.name)}`);
    }
    if (template.mimeType) {
      lines.push(`    ${pc.dim(`MIME: ${template.mimeType}`)}`);
    }
  }

  return lines.join('\n');
}

export function formatPromptsTable(prompts: Prompt[]): string {
  if (prompts.length === 0) {
    return pc.dim('  No prompts discovered');
  }

  const lines: string[] = [];
  lines.push(pc.bold(`\n  Prompts (${prompts.length}):`));
  lines.push('');

  for (const prompt of prompts) {
    lines.push(`  ${pc.green('•')} ${pc.bold(prompt.name)}`);
    if (prompt.description) {
      lines.push(`    ${pc.dim(truncate(prompt.description, 70))}`);
    }
    if (prompt.arguments && prompt.arguments.length > 0) {
      const args = prompt.arguments.map(a => a.name).join(', ');
      lines.push(`    ${pc.dim(`Args: ${args}`)}`);
    }
  }

  return lines.join('\n');
}

export function formatDiscoveryResults(results: Array<{ endpoint: string; success: boolean }>): string {
  const lines: string[] = [];
  lines.push(pc.bold('\n  Endpoint Discovery Results:'));
  lines.push('');

  const found = results.filter(r => r.success);
  const notFound = results.filter(r => !r.success);

  for (const result of found) {
    lines.push(`  ${pc.green('✓')} ${result.endpoint}`);
  }

  for (const result of notFound) {
    lines.push(`  ${pc.red('✗')} ${pc.dim(result.endpoint)}`);
  }

  lines.push('');
  lines.push(`  Found: ${pc.green(found.length.toString())} | Failed: ${pc.red(notFound.length.toString())}`);

  return lines.join('\n');
}
