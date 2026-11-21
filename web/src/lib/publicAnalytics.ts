// Cookie-free, self-hosted visit counts for signed-out visitors on public pages.
// Never runs for a signed-in user, on /s/ share links, /auth, or any app page.
// Auto-tracking stays off so client-side navigation into the app cannot send a page view.

const WEBSITE_ID = 'bb27837b-c450-4be8-80d1-9f429c95cf0c'
const HOSTS = new Set(['ah-ha.app', 'www.ah-ha.app'])
const PUBLIC_PATH = /^\/(?:|privacy|terms|accessibility|android|feedback|coaches\/?|help(?:\/[A-Za-z0-9_-]+)*\/?)$/

type UmamiProps = Record<string, unknown>
type Umami = { track: (fn: (props: UmamiProps) => UmamiProps) => void }

let loading: Promise<void> | null = null
let lastPath: string | null = null

function loadTracker(): Promise<void> {
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.defer = true
    s.src = '/umami/script.js'
    s.dataset.websiteId = WEBSITE_ID
    s.dataset.hostUrl = `${window.location.origin}/umami`
    s.dataset.autoTrack = 'false'
    s.dataset.domains = 'ah-ha.app,www.ah-ha.app'
    s.dataset.excludeSearch = 'true'
    s.dataset.excludeHash = 'true'
    s.dataset.doNotTrack = 'true'
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('analytics unavailable'))
    document.head.appendChild(s)
  })
  return loading
}

export function trackPublicPage(path: string, isLoggedOut: boolean): void {
  if (!isLoggedOut || !HOSTS.has(window.location.hostname) || !PUBLIC_PATH.test(path)) return
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
  if (nav.globalPrivacyControl === true || nav.doNotTrack === '1') return
  if (path === lastPath) return
  lastPath = path
  loadTracker()
    .then(() => {
      const umami = (window as unknown as { umami?: Umami }).umami
      umami?.track(props => ({ ...props, url: path }))
    })
    .catch(() => {})
}
