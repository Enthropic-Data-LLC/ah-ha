/**
 * Hosted MCP endpoint, POST /mcp (src/routes/mcp.ts).
 *
 * Every tool call is replayed through the real API route with the caller's own key, so these
 * tests check that the endpoint adds no access of its own: bearer key only (no cookie), tenant
 * isolation, read-only keys stay read-only, and tool arguments cannot reach other routes.
 * Also checks that page links work as data (aha_open and the space resources).
 *
 * Runs against a live dev API — same contract as tests/api.test.ts
 * (API_URL, NODE_ENV=development, ALLOW_DEV_LINK=1, loopback/LAN caller).
 */
import { describe, it, expect, beforeAll } from 'vitest'

const API = process.env['API_URL'] ?? 'http://localhost:3100'
const STAMP = Date.now()

async function raw<T = any>(cookie: string, method: string, path: string, body?: unknown) {
  const res = await fetch(API + path, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const scList = typeof (res.headers as any).getSetCookie === 'function'
    ? (res.headers as any).getSetCookie()
    : [res.headers.get('set-cookie') ?? '']
  const setCookie = ((scList[0] as string) ?? '').split(';')[0] ?? ''
  return { status: res.status, body: (await res.json().catch(() => ({}))) as T, setCookie }
}

async function login(email: string): Promise<string> {
  const link = await raw<{ url: string }>('', 'GET', `/auth/dev-link?email=${encodeURIComponent(email)}`)
  const token = new URL(link.body.url).searchParams.get('token')
  const verify = await raw('', 'POST', '/api/auth/verify', { token })
  expect(verify.setCookie).toMatch(/aha_session/)
  return verify.setCookie
}

async function claim(cookie: string, username: string): Promise<string> {
  const r = await raw(cookie, 'POST', '/auth/claim-username', { username })
  expect(r.status).toBe(200)
  return r.setCookie || cookie
}

async function makeSpace(cookie: string, type: string, slug: string): Promise<string> {
  const r = await raw<{ data: { slug: string } }>(cookie, 'POST', '/api/spaces', { type, name: `${type} ${slug}`, slug })
  expect(r.status).toBe(201)
  return r.body.data.slug
}

async function makeKey(cookie: string, access: 'read' | 'write'): Promise<string> {
  const r = await raw<{ data: { key: string } }>(cookie, 'POST', '/api/keys', { name: `mcp test ${access}`, access })
  expect(r.status).toBe(201)
  return r.body.data.key
}

let rpcId = 0
async function rpc(headers: Record<string, string>, method: string, params: unknown = {}) {
  const res = await fetch(API + '/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...headers },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method, params }),
  })
  return { status: res.status, body: (await res.json().catch(() => ({}))) as any }
}
const bearer = (key: string) => ({ Authorization: `Bearer ${key}` })

async function call(key: string, name: string, args: Record<string, unknown>) {
  const r = await rpc(bearer(key), 'tools/call', { name, arguments: args })
  expect(r.status).toBe(200)
  const result = r.body.result as { isError?: boolean; content: Array<{ text: string }> }
  return { isError: !!result.isError, text: result.content[0]?.text ?? '' }
}

let cookieA = ''
let userA = ''
let keyA = ''
let readKeyA = ''
let keyB = ''
let listA = ''
let trailA = ''
const ITEM = `mcp item ${STAMP}`

beforeAll(async () => {
  userA = `mcpa${STAMP}`.slice(0, 30)
  cookieA = await claim(await login(`mcp-a-${STAMP}@ah-ha.local`), userA)
  const cookieB = await claim(await login(`mcp-b-${STAMP}@ah-ha.local`), `mcpb${STAMP}`.slice(0, 30))
  listA = await makeSpace(cookieA, 'list', `mcp-list-${STAMP}`)
  trailA = await makeSpace(cookieA, 'trail', `mcp-trail-${STAMP}`)
  keyA = await makeKey(cookieA, 'write')
  readKeyA = await makeKey(cookieA, 'read')
  keyB = await makeKey(cookieB, 'write')
})

describe('POST /mcp — access', () => {
  it('requires a key', async () => {
    expect((await rpc({}, 'tools/list')).status).toBe(401)
    expect((await rpc(bearer('aha_live_not-a-real-key'), 'tools/list')).status).toBe(401)
  })

  it('does not accept the session cookie (no web page can drive it)', async () => {
    expect((await rpc({ Cookie: cookieA }, 'tools/list')).status).toBe(401)
  })

  it('is POST only (stateless: no stream, no session)', async () => {
    expect((await fetch(API + '/mcp', { headers: bearer(keyA) })).status).toBe(405)
    expect((await fetch(API + '/mcp', { method: 'DELETE', headers: bearer(keyA) })).status).toBe(405)
  })
})

describe('POST /mcp — protocol', () => {
  it('initializes', async () => {
    const r = await rpc(bearer(keyA), 'initialize', {
      protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'vitest', version: '0' },
    })
    expect(r.status).toBe(200)
    expect(r.body.result.serverInfo.name).toBe('ah-ha')
    expect(r.body.result.capabilities.tools).toBeTruthy()
    expect(r.body.result.capabilities.resources).toBeTruthy()
  })

  it('lists the same tools as the npm package, plus aha_open', async () => {
    const r = await rpc(bearer(keyA), 'tools/list')
    const names = (r.body.result.tools as Array<{ name: string }>).map(t => t.name)
    expect(names).toEqual(expect.arrayContaining(['aha_spaces_list', 'aha_list_add', 'aha_board_create_card', 'aha_table_rows', 'aha_trail_append', 'aha_open']))
    expect(names.length).toBeGreaterThanOrEqual(44)
  })
})

describe('POST /mcp — tools act through the API as the key owner', () => {
  it('writes and reads a list', async () => {
    expect((await call(keyA, 'aha_list_add', { slug: listA, text: ITEM })).isError).toBe(false)
    const read = await call(keyA, 'aha_list_items', { slug: listA })
    expect(read.isError).toBe(false)
    expect(read.text).toContain(ITEM)
    // Really stored, not just echoed: the owner sees it over the plain API.
    const direct = await raw<{ data: Array<{ title: string }> }>(cookieA, 'GET', `/api/list/${listA}/items`)
    expect(JSON.stringify(direct.body)).toContain(ITEM)
  })

  it('marks trail entries it writes as source mcp', async () => {
    expect((await call(keyA, 'aha_trail_append', { slug: trailA, text: `from mcp ${STAMP}` })).isError).toBe(false)
    const entries = await raw(cookieA, 'GET', `/api/trail/${trailA}/entries`)
    const entry = (entries.body.data as Array<{ text: string; source: string }>).find(e => e.text === `from mcp ${STAMP}`)
    expect(entry?.source).toBe('mcp')
  })

  it('keeps a read-only key read-only', async () => {
    expect((await call(readKeyA, 'aha_list_items', { slug: listA })).isError).toBe(false)
    const write = await call(readKeyA, 'aha_list_add', { slug: listA, text: 'should not land' })
    expect(write.isError).toBe(true)
    expect(write.text).toMatch(/read-only/)
  })

  it('keeps tenants apart', async () => {
    // Slugs are per account: B asking for A's slug finds B's own (none), never A's items.
    const items = await call(keyB, 'aha_list_items', { slug: listA })
    expect(items.text).not.toContain(ITEM)
    expect((await call(keyB, 'aha_open', { url: `${API}/${userA}/spaces/list/${listA}` })).isError).toBe(true)
  })

  it('refuses tool arguments that would reach a different route', async () => {
    for (const slug of ['..', '%2e%2e', 'x/../../keys', 'x?y=1']) {
      const r = await call(keyA, 'aha_list_items', { slug })
      expect(r.isError, slug).toBe(true)
      expect(r.text, slug).toMatch(/Refused/)
    }
  })
})

describe('POST /mcp — pages are data', () => {
  it('aha_open reads a space from the link a person opens', async () => {
    const r = await call(keyA, 'aha_open', { url: `https://ah-ha.app/${userA}/spaces/list/${listA}` })
    expect(r.isError).toBe(false)
    const page = JSON.parse(r.text) as { url: string; space: { ref: string }; contents: unknown }
    expect(page.url).toMatch(new RegExp(`/${userA}/spaces/list/${listA}$`))
    expect(page.space.ref).toBe(`${userA}/list/${listA}`)
    expect(JSON.stringify(page.contents)).toContain(ITEM)
  })

  it('aha_open also takes a bare ref, and says so when the input is neither', async () => {
    expect((await call(keyA, 'aha_open', { url: `${userA}/list/${listA}` })).isError).toBe(false)
    const bad = await call(keyA, 'aha_open', { url: 'https://example.com/nothing' })
    expect(bad.isError).toBe(true)
    expect(bad.text).toMatch(/Not an Ah-Ha space link/)
  })

  it('lists spaces as resources addressed by their page links, and reads them', async () => {
    const list = await rpc(bearer(keyA), 'resources/list')
    expect(list.status).toBe(200)
    const uris = (list.body.result.resources as Array<{ uri: string }>).map(r => r.uri)
    const uri = uris.find(u => u.endsWith(`/${userA}/spaces/list/${listA}`))
    expect(uri).toBeTruthy()

    const read = await rpc(bearer(keyA), 'resources/read', { uri })
    expect(read.status).toBe(200)
    expect(read.body.result.contents[0].text).toContain(ITEM)
  })
})
