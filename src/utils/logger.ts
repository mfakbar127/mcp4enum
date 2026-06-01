import pc from 'picocolors';

export interface LoggerOptions {
  verbose: boolean;
}

let options: LoggerOptions = { verbose: false };

export function setLoggerOptions(opts: LoggerOptions): void {
  options = opts;
}

export function getLoggerOptions(): LoggerOptions {
  return options;
}

export function log(message: string): void {
  console.log(message);
}

export function logVerbose(message: string): void {
  if (options.verbose) {
    console.log(pc.dim(message));
  }
}

export function success(message: string): void {
  console.log(pc.green(`✓ ${message}`));
}

export function error(message: string): void {
  console.error(pc.red(`✗ ${message}`));
}

export function warn(message: string): void {
  console.warn(pc.yellow(`⚠ ${message}`));
}

export function info(message: string): void {
  console.log(pc.blue(`ℹ ${message}`));
}

export function header(message: string): void {
  console.log(pc.bold(pc.cyan(`\n${message}`)));
  console.log(pc.cyan('─'.repeat(message.length)));
}
