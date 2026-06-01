import pc from 'picocolors';
import type { Tool, Resource, ResourceTemplate, Prompt } from '@modelcontextprotocol/sdk/types.js';

export interface SummaryCounts {
  tools: number;
  resources: number;
  resourceTemplates: number;
  prompts: number;
}

export function formatSummary(counts: SummaryCounts): string {
  const lines: string[] = [];
  lines.push(pc.bold('\n  Enumeration Summary:'));
  lines.push('');
  lines.push(`  ${pc.cyan('Tools:')}              ${counts.tools}`);
  lines.push(`  ${pc.magenta('Resources:')}         ${counts.resources}`);
  lines.push(`  ${pc.yellow('Resource Templates:')} ${counts.resourceTemplates}`);
  lines.push(`  ${pc.green('Prompts:')}            ${counts.prompts}`);

  const total = counts.tools + counts.resources + counts.resourceTemplates + counts.prompts;
  lines.push('');
  lines.push(`  ${pc.bold('Total MCP Objects:')}   ${total}`);

  return lines.join('\n');
}

export function formatTargetInfo(url: string, endpoint: string): string {
  return [
    pc.bold('\n  Target:'),
    `  ${pc.dim('URL:')}      ${url}`,
    `  ${pc.dim('Endpoint:')} ${endpoint}`,
  ].join('\n');
}

export function formatDiscoverySummary(url: string, found: number, failed: number): string {
  const lines: string[] = [];
  lines.push(pc.bold('\n  Discovery Summary:'));
  lines.push('');
  lines.push(`  ${pc.dim('Target:')} ${url}`);
  lines.push(`  ${pc.green('Found:')}    ${found}`);
  lines.push(`  ${pc.red('Failed:')}   ${failed}`);
  lines.push(`  ${pc.bold('Total:')}     ${found + failed}`);

  return lines.join('\n');
}
