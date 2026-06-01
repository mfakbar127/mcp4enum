import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const exec = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const distPath = join(__dirname, '..', 'dist', 'cli.js');

describe('CLI', () => {
  it('prints help', async () => {
    const { stdout } = await exec('node', [distPath, '--help']);
    expect(stdout).toContain('mcp4enum');
    expect(stdout).toContain('--url');
    expect(stdout).toContain('--command');
    expect(stdout).toContain('--file');
    expect(stdout).toContain('--auth');
    expect(stdout).toContain('--input-schema');
  });

  it('prints version', async () => {
    const { stdout } = await exec('node', [distPath, '--version']);
    expect(stdout).toContain('1.0.0');
  });

  it('exits with error when no connection target is provided', async () => {
    try {
      await exec('node', [distPath, '--endpoint', 'mcp']);
      expect.fail('Should have thrown');
    } catch (error: any) {
      expect(error.code).toBe(1);
      expect(error.stderr || error.stdout).toContain('--url');
      expect(error.stderr || error.stdout).toContain('--command');
      expect(error.stderr || error.stdout).toContain('--file');
    }
  });

  it('exits with error on invalid url', async () => {
    try {
      await exec('node', [distPath, '--url', 'not-a-valid-url']);
      expect.fail('Should have thrown');
    } catch (error: any) {
      expect(error.code).toBe(2);
    }
  });
});
