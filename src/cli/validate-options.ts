import { existsSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import process from 'node:process';
import { ValidationError } from '../utils/errors.js';

export interface EnumerateOptions {
  connectionTarget: { kind: 'url'; url: string; endpoint: string } | { kind: 'file'; filePath: string } | { kind: 'command'; command: string };
  auth?: string;
  tool: boolean;
  resource: boolean;
  'list-resource-templates': boolean;
  'list-prompts': boolean;
  'input-schema': boolean;
  json: boolean;
  verbose: boolean;
}

export interface BruteforceOptions {
  url?: string;
  wordlist: string;
  json: boolean;
  verbose: boolean;
}

export function validateEnumerateOptions(args: {
  url?: string;
  command?: string;
  file?: string;
  endpoint: string;
}): EnumerateOptions['connectionTarget'] {
  if (args.file) {
    const colonIdx = args.file.lastIndexOf(':');
    const filePart = colonIdx > 1 ? args.file.slice(0, colonIdx) : args.file;
    const filePath = resolve(process.cwd(), filePart);

    if (!existsSync(filePath)) {
      throw new ValidationError(`File not found: ${filePath}`);
    }

    return { kind: 'file', filePath };
  }

  if (args.command) {
    return { kind: 'command', command: args.command };
  }

  if (args.url) {
    try {
      new URL(args.url);
    } catch {
      throw new ValidationError(`Invalid URL format: ${args.url}`);
    }
    return { kind: 'url', url: args.url, endpoint: args.endpoint };
  }

  throw new ValidationError('Provide one of --url <url>, --command <cmd>, or --file <file>');
}

export function validateBruteforceOptions(args: BruteforceOptions): { url: string; wordlist: string } {
  if (!args.url) {
    throw new ValidationError('URL is required for endpoint discovery. Use --url <url>');
  }

  try {
    new URL(args.url);
  } catch {
    throw new ValidationError(`Invalid URL format: ${args.url}`);
  }

  return {
    url: args.url,
    wordlist: args.wordlist,
  };
}

export function shouldEnumerateAll(args: {
  tool: boolean;
  resource: boolean;
  'list-resource-templates': boolean;
  'list-prompts': boolean;
}): boolean {
  return !args.tool && !args.resource && !args['list-resource-templates'] && !args['list-prompts'];
}
