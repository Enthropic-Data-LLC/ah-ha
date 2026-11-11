#!/usr/bin/env node
/**
 * @enthropicdata/ah-ha-mcp-server
 * Exposes Ah-Ha Spaces as MCP tools over stdio, for MCP clients that run a local command
 * (Claude Desktop, Claude Code, Cursor…). Clients that take a URL instead can use the hosted
 * endpoint, https://ah-ha.app/mcp, with the same tools (see README).
 *
 * Config via environment:
 *   AHA_API_KEY   — required, an aha_live_* API key
 *   AHA_BASE_URL  — optional, defaults to https://ah-ha.app
 *
 * Claude Desktop claude_desktop_config.json example:
 * {
 *   "mcpServers": {
 *     "ah-ha": {
 *       "command": "npx",
 *       "args": ["-y", "@enthropicdata/ah-ha-mcp-server"],
 *       "env": { "AHA_API_KEY": "aha_live_..." }
 *     }
 *   }
 * }
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { httpClient } from './client.js'
import { registerAllTools, SERVER_VERSION } from './tools/index.js'

const apiKey = process.env['AHA_API_KEY']
if (!apiKey) {
  process.stderr.write('AHA_API_KEY is required\n')
  process.exit(1)
}
const baseUrl = (process.env['AHA_BASE_URL'] ?? 'https://ah-ha.app').replace(/\/+$/, '')

const server = new McpServer({ name: 'ah-ha', version: SERVER_VERSION })
registerAllTools(server, httpClient(baseUrl, apiKey), baseUrl)

const transport = new StdioServerTransport()
await server.connect(transport)
