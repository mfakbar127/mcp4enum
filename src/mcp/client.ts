import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import {
  StreamableHTTPClientTransport,
  type StreamableHTTPClientTransportOptions,
} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type { Tool, Resource, ResourceTemplate, Prompt } from '@modelcontextprotocol/sdk/types.js';
import { ConnectionError, ProtocolError } from '../utils/errors.js';
import { logVerbose } from '../utils/logger.js';
import type { MCPTransportType } from './detector.js';

export interface MCPConnectionOptions {
  url: string;
  endpoint: string;
  transportType?: MCPTransportType;
}

export class MCPClient {
  private client: Client | null = null;
  private transport: SSEClientTransport | StreamableHTTPClientTransport | null = null;

  async connect(options: MCPConnectionOptions): Promise<void> {
    const targetUrl = this.buildTargetUrl(options.url, options.endpoint);
    logVerbose(`Connecting to MCP server at ${targetUrl}`);
    logVerbose(`Transport type: ${options.transportType || 'auto-detect'}`);

    try {
      // Create client with minimal capabilities for enumeration
      this.client = new Client(
        {
          name: 'mcp4enum',
          version: '1.0.0',
        },
        {
          capabilities: {
            tools: {},
            resources: {},
            prompts: {},
          },
        }
      );

      const url = new URL(targetUrl);

      // Create appropriate transport based on detected type
      if (options.transportType === 'streamable-http') {
        logVerbose('Using Streamable HTTP transport');
        this.transport = new StreamableHTTPClientTransport(url);
      } else if (options.transportType === 'sse') {
        logVerbose('Using SSE transport');
        this.transport = new SSEClientTransport(url);
      } else {
        // Auto-detect: try Streamable HTTP first (more common), then SSE
        logVerbose('Auto-detecting transport type...');
        try {
          this.transport = new StreamableHTTPClientTransport(url);
          logVerbose('Trying Streamable HTTP transport...');
        } catch {
          logVerbose('Falling back to SSE transport');
          this.transport = new SSEClientTransport(url);
        }
      }

      // Add event listeners for debugging
      if ('onclose' in this.transport) {
        this.transport.onclose = () => {
          logVerbose('Transport closed');
        };
      }

      if ('onerror' in this.transport) {
        this.transport.onerror = (error) => {
          logVerbose(`Transport error: ${error}`);
        };
      }

      // Set a timeout for the connection attempt
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Connection timeout (10s)')), 10000);
      });

      logVerbose('Starting client.connect()...');
      await Promise.race([this.client.connect(this.transport), timeoutPromise]);
      logVerbose('Successfully connected to MCP server');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logVerbose(`Connection error: ${message}`);
      throw new ConnectionError(`Failed to connect to MCP server: ${message}`);
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this.transport = null;
    }
  }

  async listTools(): Promise<Tool[]> {
    if (!this.client) {
      throw new ProtocolError('Not connected to MCP server');
    }

    try {
      logVerbose('Enumerating tools...');
      const result = await this.client.listTools();
      return result.tools;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logVerbose(`Tool enumeration failed: ${message}`);
      return [];
    }
  }

  async listResources(): Promise<Resource[]> {
    if (!this.client) {
      throw new ProtocolError('Not connected to MCP server');
    }

    try {
      logVerbose('Enumerating resources...');
      const result = await this.client.listResources();
      return result.resources;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logVerbose(`Resource enumeration failed: ${message}`);
      return [];
    }
  }

  async listResourceTemplates(): Promise<ResourceTemplate[]> {
    if (!this.client) {
      throw new ProtocolError('Not connected to MCP server');
    }

    try {
      logVerbose('Enumerating resource templates...');
      const result = await this.client.listResourceTemplates();
      return result.resourceTemplates;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logVerbose(`Resource template enumeration failed: ${message}`);
      return [];
    }
  }

  async listPrompts(): Promise<Prompt[]> {
    if (!this.client) {
      throw new ProtocolError('Not connected to MCP server');
    }

    try {
      logVerbose('Enumerating prompts...');
      const result = await this.client.listPrompts();
      return result.prompts;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logVerbose(`Prompt enumeration failed: ${message}`);
      return [];
    }
  }

  async probeEndpoint(url: string, endpoint: string): Promise<boolean> {
    const targetUrl = this.buildTargetUrl(url, endpoint);
    logVerbose(`Probing ${targetUrl}`);

    try {
      const testClient = new Client(
        {
          name: 'mcp4enum-probe',
          version: '1.0.0',
        },
        {
          capabilities: {},
        }
      );

      // Try Streamable HTTP first, then SSE
      let transport: StreamableHTTPClientTransport | SSEClientTransport;
      try {
        transport = new StreamableHTTPClientTransport(new URL(targetUrl));
      } catch {
        transport = new SSEClientTransport(new URL(targetUrl));
      }

      const timeoutPromise = new Promise<boolean>((_, reject) => {
        setTimeout(() => reject(new Error('Connection timeout')), 5000);
      });

      const connectPromise = testClient.connect(transport).then(() => true);
      const result = await Promise.race([connectPromise, timeoutPromise]);

      await testClient.close();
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
