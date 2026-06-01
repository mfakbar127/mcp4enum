import { logVerbose, info, success, warn, error } from '../utils/logger.js';
import { ConnectionError } from '../utils/errors.js';

export type MCPTransportType = 'sse' | 'streamable-http' | null;

export interface MCPDetectionResult {
  isMCPServer: boolean;
  transportType: MCPTransportType;
  endpoint: string;
  supportsTools: boolean;
  supportsResources: boolean;
  supportsPrompts: boolean;
  serverInfo?: {
    name?: string;
    version?: string;
  };
}

/**
 * Detect if a URL is an MCP server and determine its transport type
 */
export async function detectMCPServer(
  url: string,
  endpoint: string
): Promise<MCPDetectionResult> {
  const targetUrl = buildTargetUrl(url, endpoint);
  logVerbose(`Probing ${targetUrl} for MCP server detection...`);

  // First, try a simple HTTP GET to see what we get
  try {
    const response = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Accept': 'text/event-stream, application/json, */*',
      },
    });

    logVerbose(`GET ${targetUrl} -> ${response.status} ${response.statusText}`);

    // Check response headers for clues
    const contentType = response.headers.get('content-type') || '';
    logVerbose(`Content-Type: ${contentType}`);

    // Try to read response body
    const body = await response.text();
    logVerbose(`Response body (first 500 chars): ${body.slice(0, 500)}`);

    // Check if it's SSE (Server-Sent Events)
    if (contentType.includes('text/event-stream')) {
      logVerbose('Detected SSE transport via Content-Type header');
      return await probeSSEEndpoint(url, endpoint);
    }

    // Check if body contains SSE format (starts with "data:" or "event:")
    if (body.trim().startsWith('data:') || body.trim().startsWith('event:')) {
      logVerbose('Detected SSE transport via body format');
      return await probeSSEEndpoint(url, endpoint);
    }

    // Check for JSON-RPC error which indicates MCP Streamable HTTP
    if (body.includes('"jsonrpc"') || body.includes('"jsonRpc"')) {
      logVerbose('Detected JSON-RPC response, likely Streamable HTTP');
      return await probeStreamableHTTPEndpoint(url, endpoint);
    }

    // If we got a 406 Not Acceptable, the server wants SSE
    if (response.status === 406) {
      logVerbose('Server returned 406 - likely requires SSE transport');
      return await probeSSEEndpoint(url, endpoint);
    }

    // If it's a 405 Method Not Allowed, try POST
    if (response.status === 405) {
      logVerbose('GET not allowed, trying POST for Streamable HTTP');
      return await probeStreamableHTTPEndpoint(url, endpoint);
    }

  } catch (fetchErr) {
    logVerbose(`Fetch error: ${fetchErr}`);
  }

  // Try SSE connection directly
  logVerbose('Trying direct SSE probe...');
  const sseResult = await probeSSEEndpoint(url, endpoint);
  if (sseResult.isMCPServer) {
    return sseResult;
  }

  // Try Streamable HTTP
  logVerbose('Trying Streamable HTTP probe...');
  const httpResult = await probeStreamableHTTPEndpoint(url, endpoint);
  if (httpResult.isMCPServer) {
    return httpResult;
  }

  // Not an MCP server
  warn(`No MCP server detected at ${targetUrl}`);
  return {
    isMCPServer: false,
    transportType: null,
    endpoint,
    supportsTools: false,
    supportsResources: false,
    supportsPrompts: false,
  };
}

/**
 * Probe endpoint for SSE transport
 */
async function probeSSEEndpoint(url: string, endpoint: string): Promise<MCPDetectionResult> {
  const targetUrl = buildTargetUrl(url, endpoint);
  logVerbose(`Probing SSE endpoint: ${targetUrl}`);

  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      logVerbose('SSE probe timeout - no events received');
      resolve({
        isMCPServer: false,
        transportType: null,
        endpoint,
        supportsTools: false,
        supportsResources: false,
        supportsPrompts: false,
      });
    }, 5000);

    try {
      const eventSource = new EventSource(targetUrl);

      eventSource.onopen = () => {
        logVerbose('SSE connection opened successfully');
      };

      eventSource.onmessage = (event) => {
        logVerbose(`SSE message received: ${event.data.slice(0, 200)}`);

        try {
          const data = JSON.parse(event.data);

          // Check for MCP protocol messages
          if (data.jsonrpc || data.method || data.result || data.error) {
            clearTimeout(timeout);
            eventSource.close();

            success(`MCP server detected (SSE) at ${targetUrl}`);
            resolve({
              isMCPServer: true,
              transportType: 'sse',
              endpoint,
              supportsTools: true, // Assume support, will verify during enumeration
              supportsResources: true,
              supportsPrompts: true,
              serverInfo: data.result?.serverInfo || data.serverInfo,
            });
          }
        } catch {
          // Not JSON, ignore
        }
      };

      eventSource.onerror = (err) => {
        logVerbose(`SSE error: ${err}`);
        clearTimeout(timeout);
        eventSource.close();
        resolve({
          isMCPServer: false,
          transportType: null,
          endpoint,
          supportsTools: false,
          supportsResources: false,
          supportsPrompts: false,
        });
      };
    } catch (err) {
      clearTimeout(timeout);
      logVerbose(`Failed to create EventSource: ${err}`);
      resolve({
        isMCPServer: false,
        transportType: null,
        endpoint,
        supportsTools: false,
        supportsResources: false,
        supportsPrompts: false,
      });
    }
  });
}

/**
 * Probe endpoint for Streamable HTTP transport
 */
async function probeStreamableHTTPEndpoint(url: string, endpoint: string): Promise<MCPDetectionResult> {
  const targetUrl = buildTargetUrl(url, endpoint);
  logVerbose(`Probing Streamable HTTP endpoint: ${targetUrl}`);

  try {
    // Send a JSON-RPC initialize request
    const initRequest = {
      jsonrpc: '2.0',
      id: 'probe-init',
      method: 'initialize',
      params: {
        protocolVersion: '2024-11-05',
        capabilities: {
          tools: {},
          resources: {},
          prompts: {},
        },
        clientInfo: {
          name: 'mcp4enum-probe',
          version: '1.0.0',
        },
      },
    };

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
      },
      body: JSON.stringify(initRequest),
    });

    logVerbose(`POST ${targetUrl} -> ${response.status}`);

    const contentType = response.headers.get('content-type') || '';
    const body = await response.text();
    logVerbose(`Response body: ${body.slice(0, 500)}`);

    // Try to parse as JSON-RPC
    try {
      const data = JSON.parse(body);

      if (data.jsonrpc === '2.0') {
        // It's a JSON-RPC response - MCP server!
        success(`MCP server detected (Streamable HTTP) at ${targetUrl}`);

        const serverInfo = data.result?.serverInfo || {};
        const capabilities = data.result?.capabilities || {};

        return {
          isMCPServer: true,
          transportType: 'streamable-http',
          endpoint,
          supportsTools: !!capabilities.tools,
          supportsResources: !!capabilities.resources,
          supportsPrompts: !!capabilities.prompts,
          serverInfo,
        };
      }
    } catch {
      // Not valid JSON-RPC
    }

    // Check for streaming response (line-delimited JSON)
    if (body.includes('"jsonrpc"') && body.includes('\n')) {
      success(`MCP server detected (Streamable HTTP with streaming) at ${targetUrl}`);
      return {
        isMCPServer: true,
        transportType: 'streamable-http',
        endpoint,
        supportsTools: true,
        supportsResources: true,
        supportsPrompts: true,
      };
    }

  } catch (err) {
    logVerbose(`Streamable HTTP probe error: ${err}`);
  }

  return {
    isMCPServer: false,
    transportType: null,
    endpoint,
    supportsTools: false,
    supportsResources: false,
    supportsPrompts: false,
  };
}

function buildTargetUrl(url: string, endpoint: string): string {
  const baseUrl = url.replace(/\/$/, '');
  const cleanEndpoint = endpoint.replace(/^\//, '');
  return `${baseUrl}/${cleanEndpoint}`;
}
