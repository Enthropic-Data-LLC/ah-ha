import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import type { AhaClient } from '../client.js'

/**
 * Pages are data. The address a person opens, <origin>/<username>/spaces/<type>/<slug>,
 * is also how an AI reads that space: as a tool (aha_open, for a pasted link) and as an
 * MCP resource whose URI is that same address. One URL, three readers.
 */

const PAGE_TYPES = ['board', 'list', 'note', 'table', 'trail'] as const
type PageType = typeof PAGE_TYPES[number]
const isPageType = (t: string): t is PageType => (PAGE_TYPES as readonly string[]).includes(t)

// The API's own rules: usernames /^[a-z0-9-]+$/ (3-32), slugs /^[a-z0-9-]{3,64}$/.
const SEGMENT = /^[a-z0-9-]{1,64}$/

export interface PageRef { username: string; type: PageType; slug: string }

/** A page link (any host) or a ref like "sam/list/groceries". Null when it is neither. */
export function parsePageRef(input: string): PageRef | null {
  let path = input.trim()
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(path)) {
    try { path = new URL(path).pathname } catch { return null }
  }
  const parts = path.split(/[?#]/)[0]!.replace(/^\/+|\/+$/g, '').split('/')
  if (parts.length === 4 && parts[1] === 'spaces') parts.splice(1, 1) // page URL → ref
  if (parts.length !== 3) return null
  const [username, type, slug] = parts as [string, string, string]
  if (!SEGMENT.test(username) || !isPageType(type) || !SEGMENT.test(slug)) return null
  return { username, type, slug }
}

export const pageUrl = (origin: string, r: PageRef) => `${origin}/${r.username}/spaces/${r.type}/${r.slug}`

const CONTENTS: Record<PageType, (c: AhaClient, slug: string) => Promise<unknown>> = {
  board: async (c, slug) => ({
    columns: await c.get(`/api/board/${slug}/columns`),
    cards: await c.get(`/api/board/${slug}/cards`),
  }),
  list:  (c, slug) => c.get(`/api/list/${slug}/items`),
  note:  (c, slug) => c.get(`/api/note/${slug}`),
  table: (c, slug) => c.get(`/api/table/${slug}`),
  trail: (c, slug) => c.get(`/api/trail/${slug}/entries`, { limit: 50 }),
}

/** The space and everything in it. The first call 404s unless the space is the caller's. */
export async function readPage(c: AhaClient, origin: string, r: PageRef) {
  const space = await c.get<{ data: unknown }>(`/api/${r.username}/${r.type}/${r.slug}`)
  return { url: pageUrl(origin, r), space: space.data, contents: await CONTENTS[r.type](c, r.slug) }
}

export function registerPageTools(server: McpServer, client: AhaClient, origin: string) {
  server.tool(
    'aha_open',
    `Read an Ah-Ha page by its link. Every page a person opens at ${origin}/<username>/spaces/<type>/<slug> is also data: pass that link (or the ref "<username>/<type>/<slug>") and get the space and everything in it (board columns and cards, list items, note text, table rows, recent trail entries). Use it whenever the user pastes or mentions an Ah-Ha link.`,
    { url: z.string().min(3).max(500).describe('A page link like https://ah-ha.app/sam/spaces/list/groceries, or a ref like sam/list/groceries') },
    async ({ url }) => {
      const ref = parsePageRef(url)
      if (!ref) {
        return { isError: true, content: [{ type: 'text', text: `Not an Ah-Ha space link: expected ${origin}/<username>/spaces/<board|list|note|table|trail>/<slug>` }] }
      }
      return { content: [{ type: 'text', text: JSON.stringify(await readPage(client, origin, ref), null, 2) }] }
    },
  )

  server.resource(
    'space',
    new ResourceTemplate(`${origin}/{username}/spaces/{type}/{slug}`, {
      list: async () => {
        const res = await client.get<{ data: Array<{ ref?: string; name?: string; type?: string; description?: string }> }>('/api/spaces')
        return {
          resources: res.data.flatMap(s => {
            const ref = s.ref ? parsePageRef(s.ref) : null
            return ref ? [{
              uri: pageUrl(origin, ref),
              name: s.name ?? ref.slug,
              description: s.description ? `${ref.type}: ${s.description}` : ref.type,
              mimeType: 'application/json',
            }] : []
          }),
        }
      },
    }),
    { description: 'An Ah-Ha space, addressed by the same link a person opens in the browser', mimeType: 'application/json' },
    async (uri) => {
      const ref = parsePageRef(uri.href)
      if (!ref) throw new Error(`Not an Ah-Ha space link: ${uri.href}`)
      return { contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(await readPage(client, origin, ref), null, 2) }] }
    },
  )
}
