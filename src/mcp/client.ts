import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import type { Tool, Resource, ResourceTemplate, Prompt } from '@modelcontextprotocol/sdk/types.js';
import { ConnectionError, ProtocolError } from '../utils/errors.js';
import { logVerbose } from '../utils/logger.js';

export interface MCPConnectionOptions {
  url: string;
  endpoint: string;
}

export class MCPClient {
  private client: Client | null = null;
  private transport: SSEClientTransport | InMemoryTransport | null = null;

  async connect(options: MCPConnectionOptions): Promise<void> {
    const targetUrl = this.buildTargetUrl(options.url, options.endpoint);
    logVerbose(`Connecting to MCP server at ${targetUrl}`);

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

      // Use SSE transport for HTTP endpoints
      this.transport = new SSEClientTransport(new URL(targetUrl));

      await this.client.connect(this.transport);
      logVerbose('Successfully connected to MCP server');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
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
      // Return empty array if tools capability not supported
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

      const transport = new SSEClientTransport(new URL(targetUrl));

      // Set a timeout for the connection attempt
      const timeoutPromise = new Promise<boolean>((_, reject) => {
        setTimeout(() => reject(new Error('Connection timeout')), 5000);
      });

      const connectPromise = testClient.connect(transport).then(() => true);

      const result = await Promise.race([connectPromise, timeoutPromise]);

      // Clean up
      await testClient.close();
      return result;
    } catch {
      return false;
    }
  }

  private buildTargetUrl(url: string, endpoint: string): string {
    // Remove trailing slash from URL
    const baseUrl = url.replace(/\/$/, '');
    // Remove leading slash from endpoint
    const cleanEndpoint = endpoint.replace(/^\//, '');
    return `${baseUrl}/${cleanEndpoint}`;
  }
}
