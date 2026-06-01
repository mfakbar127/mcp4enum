# mcp4enum

MCP server enumeration tool for security professionals and CTF players.

Quickly assess the accessible attack surface and capabilities of a target MCP endpoint.

## Installation

```bash
npx mcp4enum --help
```

Or install globally:

```bash
npm install -g mcp4enum
mcp4enum --help
```

## Usage

### Enumerate All MCP Objects

```bash
npx mcp4enum --url http://target:8080 --endpoint mcp
```

### Enumerate Specific Objects

```bash
# List only tools
npx mcp4enum --url http://target:8080 --endpoint mcp --tool

# List only resources
npx mcp4enum --url http://target:8080 --endpoint mcp --resource

# List only resource templates
npx mcp4enum --url http://target:8080 --endpoint mcp --list-resource-templates

# List only prompts
npx mcp4enum --url http://target:8080 --endpoint mcp --list-prompts
```

### Endpoint Discovery

```bash
# Bruteforce MCP endpoints using a wordlist
npx mcp4enum --url http://target:8080 -w endpoints.txt

# Use default endpoint list
npx mcp4enum --url http://target:8080 --discover
```

### Output Options

```bash
# Machine-readable JSON output
npx mcp4enum --url http://target:8080 --endpoint mcp --json

# Verbose output for debugging
npx mcp4enum --url http://target:8080 --endpoint mcp -v
```

## CLI Reference

```
Usage: mcp4enum [options]

Options:
  --url <url>              Target URL (e.g., http://target:8080)
  --endpoint <path>        MCP endpoint path (default: mcp)
  --tool                   Enumerate only tools
  --resource               Enumerate only resources
  --list-resource-templates Enumerate resource templates
  --list-prompts           Enumerate prompts
  -w, --wordlist <file>    Wordlist file for endpoint discovery
  --json                   Output results as JSON
  -v, --verbose            Enable verbose output
  --help                   Show help
  --version                Show version
```

## Exit Codes

- `0` - Success (or endpoints found in discovery mode)
- `1` - General error / No endpoints found
- `2` - Invalid arguments
- `130` - Interrupted (Ctrl+C)

## Security Notice

This tool is intended for authorized security testing, CTF competitions, and defensive security purposes only. Always ensure you have permission before scanning target systems.

## License

MIT
