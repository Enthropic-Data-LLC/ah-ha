import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { createClient } from '../../mcp/src/client.js'
import { registerAllTools, SERVER_VERSION } from '../../mcp/src/tools/index.js'
import { dataOrigin } from '../lib/hosts.js'

/**
 * Hosted MCP: POST https://ah-ha.app/mcp, Authorization: Bearer aha_live_…
 *
 * The same tools and page resources as the npm package (mcp/), for MCP clients that take a
 * URL rather than running a local command: cloud agents, phone and web apps.
 *
 * Stateless Streamable HTTP with plain JSON responses: every POST builds its own server bound
 * to the caller's key and is done when it answers. No sessions, no server-to-client stream.
 *
 * Nothing here touches the database. Each tool call is replayed through the real API route
 * (fastify.inject) with the caller's own Authorization header and IP, so key scopes,
 * read-only keys, disabled accounts, plan limits, rate limits, tenancy and the audit log all
 * apply exactly as they do to a direct API call. The auth plugin lets /mcp itself through on
 * any valid key (TRANSPORT_ROUTES), never on a session cookie.
 */
const mcpRoutes: FastifyPluginAsync = async (fastify) => {
  const origin = dataOrigin()

  fastify.post('/mcp', { preHandler: fastify.authenticate }, async (req, reply) => {
    const authorization = req.headers['authorization'] as string // authenticate() checked it
    const client = createClient(async (method, url, body) => {
      const res = await fastify.inject({
        method: method as 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
        url,
        headers: {
          authorization,
          'x-aha-source': 'mcp',
          ...(req.headers.host ? { host: req.headers.host } : {}),
          ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
        },
        ...(body !== undefined ? { payload: JSON.stringify(body) } : {}),
        // Rate limits and audit see the real caller, not loopback.
        remoteAddress: req.ip,
      })
      return { status: res.statusCode, text: res.body }
    })

    const server = new McpServer({ name: 'ah-ha', version: SERVER_VERSION })
    registerAllTools(server, client, origin)
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })

    // The SDK writes the response itself.
    reply.hijack()
    reply.raw.on('close', () => {
      void transport.close()
      void server.close()
    })
    try {
      await server.connect(transport)
      await transport.handleRequest(req.raw, reply.raw, req.body)
    } catch (err) {
      req.log.error({ err, reqId: req.id }, 'mcp request failed')
      if (!reply.raw.headersSent) {
        reply.raw.writeHead(500, { 'content-type': 'application/json' })
        reply.raw.end(JSON.stringify({ jsonrpc: '2.0', error: { code: -32603, message: 'Internal error' }, id: null }))
      }
    }
  })

  // Stateless: there is no stream to open (GET) and no session to end (DELETE).
  const notAllowed = async (_req: FastifyRequest, reply: FastifyReply) =>
    reply.status(405).header('allow', 'POST').send({ jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed: POST only' }, id: null })
  fastify.get('/mcp', notAllowed)
  fastify.delete('/mcp', notAllowed)
}

export default mcpRoutes
