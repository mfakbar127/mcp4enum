import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';

const url = 'https://mcp.deepwiki.com/mcp';
console.log(`Testing connection to ${url}`);

const client = new Client(
  { name: 'test', version: '1.0.0' },
  { capabilities: {} }
);

const transport = new SSEClientTransport(new URL(url));

transport.onclose = () => console.log('Transport closed');
transport.onerror = (err) => console.log('Transport error:', err);

console.log('Connecting...');

try {
  const timeout = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Timeout')), 10000)
  );
  await Promise.race([client.connect(transport), timeout]);
  console.log('Connected!');
  await client.close();
} catch (err) {
  console.log('Connection failed:', err);
  process.exit(1);
}
