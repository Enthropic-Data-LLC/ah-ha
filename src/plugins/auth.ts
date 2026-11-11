import fp from 'fastify-plugin'
import type { FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify'
import { verifyJWT } from '../lib/jwt.js'
import { validateApiKey } from '../lib/api-key.js'
import { scopesAllow } from '../lib/scopes.js'
import { blockedBy } from '../lib/usage.js'

// Never reachable with an API key, whatever its scopes or access: otherwise a limited
// key could mint itself a full one, or approve another app's connection.
const SESSION_ONLY = ['/api/keys', '/api/connect/authorize', '/api/export', '/api/import']

// Routes that carry other requests inside them: the hosted MCP endpoint (routes/mcp.ts).
// A bearer key only, never the session cookie, so no web page can drive it. And none of the
// per-request checks below (read-only, scopes, plan storage), because its method (always POST)
// says nothing about what it does: each request it makes is checked on its own route, with
// the same key.
const TRANSPORT_ROUTES = new Set(['/mcp'])

// A disabled account (users.disabled_at, set from /admin) can still sign in, look and export,
// but changes nothing. The flag is read from the DB on every request, so disabling ends
// writes at once — a session token issued earlier carries no say in it.
const READ_METHODS = new Set(['GET', 'HEAD'])
const DISABLED = { error: 'This account is disabled: it is read-only. You can still export your data.', code: 'ACCOUNT_DISABLED' }

const authPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.decorateRequest('user', undefined)
  fastify.decorateRequest('apiKeyId', undefined)
  fastify.decorateRequest('apiKeyScopes', undefined)

  fastify.decorate('authenticate', authenticate)
}

async function authenticate(req: FastifyRequest, reply: FastifyReply) {
  const transport = TRANSPORT_ROUTES.has(req.routeOptions.url ?? '')

  // 1. Session cookie (browser)
  const cookie = transport ? undefined : req.cookies?.['aha_session']
  if (cookie) {
    const user = await verifyJWT(cookie).catch(() => null)
    if (user) {
      const doc = await req.server.mongo.collection('users').findOne({ _id: user.id }, { projection: { disabled_at: 1 } })
      if (!doc) return reply.status(401).send({ error: 'Authentication required' })
      req.user = { ...user, disabled: !!doc['disabled_at'] }
      if (req.user.disabled && !READ_METHODS.has(req.method)) return reply.status(403).send(DISABLED)
      return storageGate(req, reply)
    }
  }

  // 2. Bearer token (API keys + MCP)
  const bearer = req.headers['authorization']?.replace('Bearer ', '')
  if (bearer?.startsWith('aha_live_')) {
    const key = await validateApiKey(req.server.mongo, bearer)
    if (!key) {
      return reply.status(401).send({ error: 'Invalid API key' })
    }
    if (key.disabled) return reply.status(403).send(DISABLED)
    const route = req.routeOptions.url
    if (!transport) {
      if (route && SESSION_ONLY.some(p => route === p || route.startsWith(p + '/'))) {
        return reply.status(403).send({ error: 'Not available to API keys' })
      }
      // `access: read` was stored but never enforced until 2026-10-03.
      if (key.access === 'read' && req.method !== 'GET' && req.method !== 'HEAD') {
        return reply.status(403).send({ error: 'This key is read-only' })
      }
      if (key.scopes && !scopesAllow(key.scopes, req.method, route)) {
        return reply.status(403).send({ error: 'This app was not given permission for that' })
      }
    }
    req.apiKeyScopes = key.scopes
    req.user = { id: key.user_id, orgId: key.org_id, plan: key.plan as import('../types.js').Plan, username: key.username }
    req.apiKeyId = key._id
    // Update last_used async — fire and forget
    req.server.mongo.collection('api_keys')
      .updateOne({ _id: key._id }, { $set: { last_used: new Date() } })
      .catch(() => {})
    return transport ? undefined : storageGate(req, reply)
  }

  return reply.status(401).send({ error: 'Authentication required' })
}

// Over the plan's storage with PLAN_LIMITS=enforce (lib/plans): reading and deleting still
// work, adding doesn't. A no-op otherwise — blockedBy returns before measuring anything.
async function storageGate(req: FastifyRequest, reply: FastifyReply) {
  if (READ_METHODS.has(req.method) || req.method === 'DELETE') return
  const why = await blockedBy(req.server, req.user!.orgId, 'write')
  if (why) return reply.status(403).send({ error: `${why}. Delete something or upgrade to add more.`, code: 'PLAN_LIMIT' })
}

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (req: FastifyRequest, reply: FastifyReply) => Promise<void>
  }
}

export default fp(authPlugin, { name: 'auth', dependencies: ['db', 'redis'] })
