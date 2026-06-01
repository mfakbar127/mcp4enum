import type { Tool, Resource, ResourceTemplate, Prompt } from '@modelcontextprotocol/sdk/types.js';
import pc from 'picocolors';

function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return `${str.slice(0, maxLength - 3)}...`;
}

export function formatToolsTable(tools: Tool[], expandSchema?: boolean): string {
  const lines: string[] = [];
  lines.push(pc.bold(`\n  Tools (${tools.length}):`));

  if (tools.length === 0) {
    lines.push(pc.dim('  No tools found.'));
    return lines.join('\n');
  }

  lines.push('');

  for (const tool of tools) {
    lines.push(`  ${pc.cyan('•')} ${pc.bold(tool.name)}`);
    if (tool.description) {
      lines.push(`    ${pc.dim(truncate(tool.description, 70))}`);
    }

    if (expandSchema && tool.inputSchema) {
      const schema = tool.inputSchema as Record<string, unknown>;
      const properties = (schema as { properties?: Record<string, { type?: string; description?: string }> }).properties;
      const required = (schema as { required?: string[] }).required ?? [];
      if (properties) {
        const propEntries = Object.entries(properties);
        for (const [name, prop] of propEntries) {
          const req = required.includes(name) ? pc.red('*') : '';
          const type = prop.type ?? 'any';
          lines.push(`    ${pc.dim(`  ${name}${req}: ${type}${prop.description ? ` — ${prop.description}` : ''}`)}`);
        }
      }
    }
  }

  return lines.join('\n');
}

export function formatResourcesTable(resources: Resource[]): string {
  const lines: string[] = [];
  lines.push(pc.bold(`\n  Resources (${resources.length}):`));

  if (resources.length === 0) {
    lines.push(pc.dim('  No resources found.'));
    return lines.join('\n');
  }

  lines.push('');

  for (const resource of resources) {
    lines.push(`  ${pc.magenta('•')} ${pc.bold(resource.uri)}`);
    if (resource.name) {
      lines.push(`    ${pc.dim(resource.name)}`);
    }
    if (resource.mimeType) {
      lines.push(`    ${pc.dim(`MIME: ${resource.mimeType}`)}`);
    }
    if (resource.description) {
      lines.push(`    ${pc.dim(truncate(resource.description, 70))}`);
    }
  }

  return lines.join('\n');
}

export function formatResourceTemplatesTable(templates: ResourceTemplate[]): string {
  const lines: string[] = [];
  lines.push(pc.bold(`\n  Resource Templates (${templates.length}):`));

  if (templates.length === 0) {
    lines.push(pc.dim('  No resource templates found.'));
    return lines.join('\n');
  }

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
  const lines: string[] = [];
  lines.push(pc.bold(`\n  Prompts (${prompts.length}):`));

  if (prompts.length === 0) {
    lines.push(pc.dim('  No prompts found.'));
    return lines.join('\n');
  }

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

export function renderInputSchema(
  toolName: string,
  schema: Record<string, unknown>,
): string {
  const lines: string[] = [];
  const properties = (
    schema as { properties?: Record<string, { type?: string; description?: string }> }
  ).properties;
  const required = (schema as { required?: string[] }).required ?? [];

  if (!properties) return '';

  lines.push(`${pc.bold(`  ${toolName} input:`)}`);
  for (const [name, prop] of Object.entries(properties)) {
    const req = required.includes(name) ? pc.red(' *required') : '';
    const type = prop.type ?? 'any';
    const desc = prop.description ? ` — ${prop.description}` : '';
    lines.push(`    ${name}: ${type}${req}${desc}`);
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
