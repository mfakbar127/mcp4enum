import { ValidationError } from '../utils/errors.js';

export interface EnumerateOptions {
  url?: string;
  endpoint: string;
  tool: boolean;
  resource: boolean;
  'list-resource-templates': boolean;
  'list-prompts': boolean;
  json: boolean;
  verbose: boolean;
}

export interface BruteforceOptions {
  url?: string;
  wordlist: string;
  json: boolean;
  verbose: boolean;
}

export function validateEnumerateOptions(args: EnumerateOptions): { url: string; endpoint: string } {
  if (!args.url) {
    throw new ValidationError('URL is required. Use --url <url>');
  }

  // Validate URL format
  try {
    new URL(args.url);
  } catch {
    throw new ValidationError(`Invalid URL format: ${args.url}`);
  }

  return {
    url: args.url,
    endpoint: args.endpoint,
  };
}

export function validateBruteforceOptions(args: BruteforceOptions): { url: string; wordlist: string } {
  if (!args.url) {
    throw new ValidationError('URL is required for endpoint discovery. Use --url <url>');
  }

  // Validate URL format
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

export function shouldEnumerateAll(args: EnumerateOptions): boolean {
  return !args.tool && !args.resource && !args['list-resource-templates'] && !args['list-prompts'];
}
