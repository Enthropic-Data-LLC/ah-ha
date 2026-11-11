/**
 * How a tool reaches the Ah-Ha API. The tools take an AhaClient instead of calling fetch
 * themselves, so one set of tool definitions serves both ways of running them:
 *
 *   - the npm package (stdio): httpClient() over HTTPS with the user's key
 *   - the hosted endpoint (https://ah-ha.app/mcp): fastify.inject() inside the API,
 *     with the caller's own key (src/routes/mcp.ts)
 */

export type Query = Record<string, string | number | undefined>

/** Sends one request. `path` already carries its query string. */
export type Transport = (method: string, path: string, body?: unknown) => Promise<{ status: number; text: string }>

export interface AhaClient {
  get<T = unknown>(path: string, query?: Query): Promise<T>
  post<T = unknown>(path: string, body: unknown): Promise<T>
  put<T = unknown>(path: string, body: unknown): Promise<T>
  patch<T = unknown>(path: string, body: unknown): Promise<T>
  del<T = unknown>(path: string): Promise<T>
}

// Tool arguments (slugs, ids) are put straight into the path. A "." or ".." segment would be
// resolved by URL parsing and land on a different route than the tool meant, and a stray
// ? or # would rewrite the query. The key's own permissions still apply either way; this
// keeps a tool doing only what its description says.
const DOT_SEGMENT = /(^|\/)(\.|%2e){1,2}(\/|$)/i

export function createClient(send: Transport): AhaClient {
  async function api<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
    if (!path.startsWith('/api/') || DOT_SEGMENT.test(path) || /[?#\\]/.test(path)) {
      throw new Error(`Refused: ${path} is not a plain API path`)
    }
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined) qs.set(k, String(v))
    const q = qs.toString()

    const res = await send(method, q ? `${path}?${q}` : path, body)
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`Ah-Ha API ${method} ${path} → ${res.status}: ${res.text}`)
    }
    return (res.text ? JSON.parse(res.text) : null) as T
  }

  return {
    get:   (path, query) => api('GET', path, undefined, query),
    post:  (path, body) => api('POST', path, body),
    put:   (path, body) => api('PUT', path, body),
    patch: (path, body) => api('PATCH', path, body),
    del:   (path) => api('DELETE', path),
  }
}

/** The npm package's client: HTTPS to an Ah-Ha deployment with an aha_live_* key. */
export function httpClient(baseUrl: string, apiKey: string): AhaClient {
  const base = baseUrl.replace(/\/+$/, '')
  return createClient(async (method, path, body) => {
    const hasBody = body !== undefined
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
        'Authorization': `Bearer ${apiKey}`,
        'X-Aha-Source': 'mcp',
      },
      body: hasBody ? JSON.stringify(body) : undefined,
    })
    return { status: res.status, text: await res.text().catch(() => res.statusText) }
  })
}
