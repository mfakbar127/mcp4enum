import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import {
  StreamableHTTPClientTransport,
} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import type { Tool, Resource, ResourceTemplate, Prompt } from '@modelcontextprotocol/sdk/types.js';
import { ConnectionError, ProtocolError } from '../utils/errors.js';
import { logVerbose } from '../utils/logger.js';
import type { MCPTransportType } from './detector.js';

/** HTTP / SSE transport connection parameters */
export interface HTTPConnectionOptions {
  kind: 'http';
  url: string;
  endpoint: string;
  transportType?: MCPTransportType;
}

/** Stdio subprocess transport connection parameters */
export interface StdioConnectionOptions {
  kind: 'stdio';
  command: string;
  args?: string[];
}

export type MCPConnectionOptions = HTTPConnectionOptions | StdioConnectionOptions;

/** Optional auth token (Bearer token for HTTP, FASTMCP_CLI_AUTH_TOKEN env for stdio) */
export interface MCPClientOptions {
  auth?: string;
}

export class MCPClient {
  private client: Client | null = null;
  private transport: object | null = null;
  private authToken?: string;

  async connect(
    mode: MCPConnectionOptions,
    opts?: MCPClientOptions,
  ): Promise<void> {
    this.authToken = opts?.auth;

    if (mode.kind === 'stdio') {
      await this.connectStdio(mode);
    } else {
      await this.connectHttp(mode);
    }
  }

  private async connectStdio(mode: StdioConnectionOptions): Promise<void> {
    logVerbose(`Connecting via stdio: ${mode.command} ${(mode.args ?? []).join(' ')}`);

    const env: Record<string, string> = { ...process.env as Record<string, string> };
    if (this.authToken) {
      env['FASTMCP_CLI_AUTH_TOKEN'] = this.authToken;
    }

    this.client = this.createClient();
    this.transport = new StdioClientTransport({
      command: mode.command,
      args: mode.args,
      env,
    });

    try {
      await this.client.connect(this.transport);
      logVerbose('Stdio transport connected');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new ConnectionError(`Failed to connect to stdio server: ${message}`);
    }
  }

  private async connectHttp(mode: HTTPConnectionOptions): Promise<void> {
    const targetUrl = this.buildTargetUrl(mode.url, mode.endpoint);
    logVerbose(`Connecting to MCP server at ${targetUrl}`);
    logVerbose(`Transport type: ${mode.transportType || 'auto-detect'}`);

    try {
      this.client = this.createClient();
      const url = new URL(targetUrl);

      // Build common request init with optional auth header
      const requestInit: RequestInit = {};
      if (this.authToken) {
        requestInit.headers = { Authorization: `Bearer ${this.authToken}` };
      }

      if (mode.transportType === 'streamable-http') {
        logVerbose('Using Streamable HTTP transport');
        this.transport = new StreamableHTTPClientTransport(url, { requestInit });
      } else if (mode.transportType === 'sse') {
        logVerbose('Using SSE transport');
        this.transport = new SSEClientTransport(url, { requestInit });
      } else {
        // Auto-detect: try Streamable HTTP first, then SSE
        logVerbose('Auto-detecting transport type…');
        try {
          this.transport = new StreamableHTTPClientTransport(url, { requestInit });
          logVerbose('Trying Streamable HTTP transport…');
        } catch {
          logVerbose('Falling back to SSE transport');
          this.transport = new SSEClientTransport(url, { requestInit });
        }
      }

      // Set up event listeners for debugging
      const t = this.transport as Record<string, unknown>;
      if (typeof t.onclose === 'undefined') {
        // some transports expose onclose/onerror as settable properties
        Object.defineProperty(t, 'onclose', {
          configurable: true,
          value: () => logVerbose('Transport closed'),
          writable: true,
        });
        Object.defineProperty(t, 'onerror', {
          configurable: true,
          value: (error: Error) => logVerbose(`Transport error: ${error}`),
          writable: true,
        });
      }

      // Connection timeout (10 s)
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Connection timeout (10s)')), 10000);
      });

      logVerbose('Starting client.connect()…');
      await Promise.race([this.client.connect(this.transport), timeoutPromise]);
      logVerbose('Successfully connected to MCP server');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logVerbose(`Connection error: ${message}`);
      throw new ConnectionError(`Failed to connect to MCP server: ${message}`);
    }
  }

  private createClient(): Client {
    return new Client(
      { name: 'mcp4enum', version: '1.0.0' },
      { capabilities: { tools: {}, resources: {}, prompts: {} } },
    );
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close().catch(() => {});
      this.client = null;
      this.transport = null;
    }
  }

  async listTools(): Promise<Tool[]> {
    if (!this.client) throw new ProtocolError('Not connected to MCP server');
    try {
      logVerbose('Enumerating tools…');
      const result = await this.client.listTools();
      return result.tools;
    } catch (err) {
      logVerbose(`Tool enumeration failed: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    }
  }

  async listResources(): Promise<Resource[]> {
    if (!this.client) throw new ProtocolError('Not connected to MCP server');
    try {
      logVerbose('Enumerating resources…');
      const result = await this.client.listResources();
      return result.resources;
    } catch (err) {
      logVerbose(`Resource enumeration failed: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    }
  }

  async listResourceTemplates(): Promise<ResourceTemplate[]> {
    if (!this.client) throw new ProtocolError('Not connected to MCP server');
    try {
      logVerbose('Enumerating resource templates…');
      const result = await this.client.listResourceTemplates();
      return result.resourceTemplates;
    } catch (err) {
      logVerbose(`Resource template enumeration failed: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    }
  }

  async listPrompts(): Promise<Prompt[]> {
    if (!this.client) throw new ProtocolError('Not connected to MCP server');
    try {
      logVerbose('Enumerating prompts…');
      const result = await this.client.listPrompts();
      return result.prompts;
    } catch (err) {
      logVerbose(`Prompt enumeration failed: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    }
  }

  async probeEndpoint(url: string, endpoint: string): Promise<boolean> {
    const targetUrl = this.buildTargetUrl(url, endpoint);
    logVerbose(`Probing ${targetUrl}`);

    try {
      const testClient = new Client(
        { name: 'mcp4enum-probe', version: '1.0.0' },
        { capabilities: {} },
      );

      let transport: StreamableHTTPClientTransport | SSEClientTransport;
      try {
        transport = new StreamableHTTPClientTransport(new URL(targetUrl));
      } catch {
        transport = new SSEClientTransport(new URL(targetUrl));
      }

      const timeoutPromise = new Promise<boolean>((_, reject) => {
        setTimeout(() => reject(new Error('Connection timeout')), 5000);
      });

      const result = await Promise.race([
        testClient.connect(transport).then(() => true),
        timeoutPromise,
      ]);

      await testClient.close().catch(() => {});
      return result;
    } catch {
      return false;
    }
  }

  private buildTargetUrl(url: string, endpoint: string): string {
    const baseUrl = url.replace(/\/$/, '');
    const cleanEndpoint = endpoint.replace(/^\//, '');
    return `${baseUrl}/${cleanEndpoint}`;
  }
}
