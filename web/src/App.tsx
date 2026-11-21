import { useEffect } from 'react'
import { trackPublicPage } from './lib/publicAnalytics'
import { useState } from 'react'
import { useMe } from './hooks/useMe'
import LandingPage from './pages/LandingPage'
import AuthPage from './pages/AuthPage'
import VerifyPage from './pages/VerifyPage'
import ConnectPage, { rememberReturn } from './pages/ConnectPage'
import OnboardingPage from './pages/OnboardingPage'
import SpacesPage from './pages/SpacesPage'
import BoardPage from './pages/BoardPage'
import TrailPage from './pages/TrailPage'
import NotePage from './pages/NotePage'
import ListPage from './pages/ListPage'
import TablePage from './pages/TablePage'
import KeysPage from './pages/KeysPage'
import SearchPage from './pages/SearchPage'
import AuditPage from './pages/AuditPage'
import MqttPage from './pages/MqttPage'
import WebhooksPage from './pages/WebhooksPage'
import TrackersPage from './pages/TrackersPage'
import FeedbackPage from './pages/FeedbackPage'
import CalendarPage from './pages/CalendarPage'
import NotificationsPage from './pages/NotificationsPage'
import SharePage from './pages/SharePage'
import NowPage from './pages/NowPage'
import TapPage from './pages/TapPage'
import EntityPage from './pages/EntityPage'
import { PrivacyPage, TermsPage, AccessibilityPage, AndroidPage } from './pages/PublicPages'
import TagsPage from './pages/TagsPage'
import TagsPrintPage from './pages/TagsPrintPage'
import HelpPage from './pages/HelpPage'
import CoachesPage from './pages/CoachesPage'
import AdminPage from './pages/AdminPage'
import DataPage from './pages/DataPage'
import SkipLink from './components/SkipLink'
import { isToday, hasToday, todayOnData, homePath, otherFace, TODAY_PATHS } from './lib/surface'

// SVG icons for bottom nav
const Icons = {
  now: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  spaces: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
}

function Shell({ children }: { children: React.ReactNode }) {
  const { user } = useMe()
  const path = window.location.pathname
  const [menuOpen, setMenuOpen] = useState(false)

  const isActive = (href: string) => path === href || path.startsWith(href + '/')

  const navLink = (href: string, label: string) => (
    <a href={href} className={`text-sm transition hidden sm:block ${isActive(href) ? 'text-slate-200' : 'text-slate-500 hover:text-slate-300'}`}>
      {label}
    </a>
  )

  const tabLink = (href: string, icon: React.ReactNode, label: string) => (
    <a href={href} className={`flex flex-col items-center gap-0.5 px-3 py-1 transition ${isActive(href) ? 'text-indigo-400' : 'text-slate-600'}`}>
      {icon}
      <span className="text-[10px] font-medium">{label}</span>
    </a>
  )

  const drawerLink = (href: string, label: string) => (
    <a
      href={href}
      onClick={() => setMenuOpen(false)}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${isActive(href) ? 'bg-indigo-500/15 text-indigo-300' : 'text-slate-300 hover:bg-slate-800'}`}
    >
      {label}
    </a>
  )

  const spacesHref   = user ? `/${user.username}/spaces`   : '/auth'
  const entitiesHref = user ? `/${user.username}/entities` : '/auth'
  // Ah! Today (now.*) carries Today plus the account pages; the data host (ah-ha.app) has no Today page.
  const spacesLink = isToday ? otherFace(spacesHref) : spacesHref

  return (
    <div className="flex flex-col min-h-screen">
      <SkipLink />
      {/* Top bar */}
      <header className="border-b border-slate-800 px-4 h-12 flex items-center justify-between flex-shrink-0 z-30 relative">
        <div className="flex items-center gap-4">
          <a href={user ? homePath : '/'} className="font-bold text-sm tracking-tight">{isToday ? 'Ah! Today' : 'aH-Ha'}</a>
          {user && (
            <>
              <span className="text-xs font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full hidden sm:inline">@{user.username}</span>
              {hasToday && navLink('/now', 'Ah! Today')}
              {navLink(spacesLink, isToday ? 'Spaces ↗' : 'Spaces')}
              {navLink(entitiesHref, 'Entities')}
              {!isToday && navLink('/search', 'Search')}
              {!isToday && navLink('/audit', 'Audit')}
            </>
          )}
        </div>
        <div className="flex items-center gap-3">
          {user && (
            <>
              {!isToday && navLink('/trackers', 'Trackers')}
              {!isToday && navLink('/tags', 'Tags')}
              {!isToday && navLink('/keys', 'API Keys')}
              {!isToday && navLink('/data', 'Your data')}
              {navLink('/calendar', 'Calendar')}
              {navLink('/settings', 'Settings')}
              {navLink('/help', 'Help')}
              {user.is_admin && !isToday && navLink('/admin', 'Admin')}
              {/* Hamburger — mobile only */}
              <button
                onClick={() => setMenuOpen(true)}
                className="sm:hidden p-1.5 text-slate-400 hover:text-slate-200 transition"
                aria-label="Open menu"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-5 h-5">
                  <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
                </svg>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Mobile slide-in drawer */}
      {menuOpen && (
        <div className="sm:hidden fixed inset-0 z-50 flex" onClick={() => setMenuOpen(false)}>
          {/* Backdrop */}
          <div className="flex-1 bg-slate-950/70 backdrop-blur-sm" />
          {/* Panel */}
          <div
            className="w-64 bg-slate-900 border-l border-slate-800 flex flex-col h-full overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer header */}
            <div className="flex items-center justify-between px-4 h-12 border-b border-slate-800 flex-shrink-0">
              <span className="text-xs font-mono text-indigo-400">@{user?.username}</span>
              <button onClick={() => setMenuOpen(false)} className="p-1 text-slate-500 hover:text-slate-200 transition">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-4 h-4">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            {/* Nav items */}
            <nav className="flex-1 px-3 py-4 space-y-0.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-600 px-3 pb-1">Main</p>
              {hasToday && drawerLink('/now', '⏱  Ah! Today')}
              {drawerLink(spacesLink, isToday ? '⊞  Spaces ↗' : '⊞  Spaces')}
              {drawerLink(entitiesHref, '📍  Entities')}
              {!isToday && drawerLink('/search', '⌕  Search')}
              {!isToday && drawerLink('/tags', '🏷️  Tags & QR codes')}
              {!isToday && drawerLink('/trackers', '📡  Trackers')}
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-600 px-3 pb-1 pt-3">Settings</p>
              {drawerLink('/calendar', '📅  Calendar')}
              {drawerLink('/settings', '🔔  Notifications')}
              {!isToday && drawerLink('/keys', '🔑  API Keys')}
              {!isToday && drawerLink('/audit', '📋  Audit Log')}
              {!isToday && drawerLink('/mqtt', '📡  MQTT')}
              {!isToday && drawerLink('/webhooks', '🔗  Webhooks')}
              {!isToday && drawerLink('/data', '📦  Your data')}
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-600 px-3 pb-1 pt-3">More</p>
              {drawerLink('/help', '❓  Help')}
              {drawerLink('/feedback', '💬  Send feedback')}
              {user?.is_admin && !isToday && drawerLink('/admin', '🛠️  Admin')}
              {!hasToday && drawerLink(otherFace('/now'), '⏱  Open Ah! Today ↗')}
              {drawerLink('/', '🏠  Home page')}
            </nav>
          </div>
        </div>
      )}

      {user?.disabled && (
        <div role="status" className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-200">
          This account is disabled. You can still look around and <a href="/data" className="underline hover:text-amber-100">export your data</a>, but you can’t make changes.
        </div>
      )}

      {/* Main content */}
      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col overflow-hidden pb-16 sm:pb-0 focus:outline-none">{children}</main>

      {/* Mobile bottom tab bar */}
      {user && (
        <nav className="sm:hidden fixed bottom-0 left-0 right-0 h-16 bg-slate-950 border-t border-slate-800 flex items-center justify-around px-2 z-40">
          {hasToday && tabLink('/now', Icons.now, 'Today')}
          {tabLink(spacesLink, Icons.spaces, 'Spaces')}
          {!isToday && tabLink('/search', Icons.search, 'Search')}
          {tabLink('/settings', Icons.settings, 'Settings')}
        </nav>
      )}
    </div>
  )
}

export default function App() {
  const path = window.location.pathname
  const { user, isLoading, isLoggedOut } = useMe()

  useEffect(() => {
    if (!isLoading) trackPublicPage(path, !!isLoggedOut && !user)
  }, [path, isLoading, isLoggedOut, user])

  // Two faces of one app: Ah! Today (now.*) carries Today and the account pages; the data host has no
  // Today page, so /now sends people (and installed apps / old links) across.
  if (isToday && !TODAY_PATHS.some(re => re.test(path))) {
    window.location.replace(otherFace(path + window.location.search))
    return null
  }
  if (!isToday && !todayOnData && path === '/now') {
    window.location.replace(otherFace('/now' + window.location.search))
    return null
  }

  // Public routes — no auth needed
  // Public share link
  const shareMatch = path.match(/^\/s\/([A-Za-z0-9_-]{24})$/)
  if (shareMatch) {
    return <SharePage token={shareMatch[1]!} />
  }

  // Public pages, readable signed in or out (the names are reserved in /auth/claim-username)
  if (path === '/privacy') return <PrivacyPage />
  if (path === '/terms') return <TermsPage />
  if (path === '/accessibility') return <AccessibilityPage />
  if (path === '/android') return <AndroidPage />
  if (path === '/feedback') return <FeedbackPage />
  if (path === '/coaches' || path === '/coaches/') return <CoachesPage />
  if (path === '/help' || path.startsWith('/help/')) return <HelpPage path={path} />

  if (path === '/auth/verify' || path.startsWith('/auth/verify?')) {
    return <VerifyPage />
  }
  // Home: signed in or out (the installed web app starts at /now, see vite.config.ts).
  if (path === '/') {
    if (isToday && isLoading) return <div className="min-h-screen" />
    if (isToday && user?.username) return <Shell><NowPage /></Shell>
    return <LandingPage signedIn={!!user?.username} />
  }
  if (path === '/auth') {
    if (!isLoading && user?.username) {
      window.location.replace(homePath)
      return null
    }
    return <AuthPage />
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  // An app asking to connect: needs a signed-in user, so remember the request across sign-in.
  if (path === '/connect') {
    if (isLoggedOut) { rememberReturn(); window.location.href = '/auth'; return null }
    return <ConnectPage />
  }

  // Redirect to auth if logged out (a scanned tag link comes back here after sign-in)
  if (isLoggedOut) {
    if (/^\/t\/[2-9a-km-z]{20}$/.test(path)) rememberReturn()
    window.location.href = '/auth'
    return null
  }

  // Onboarding
  if (path === '/onboarding' || (user && !user.username)) {
    return <OnboardingPage />
  }

  // /spaces → redirect to /:username/spaces
  if (path === '/spaces') {
    if (user?.username) { window.location.replace(`/${user.username}/spaces`); return null }
    return <Shell><SpacesPage /></Shell>
  }

  // Search
  if (path === '/search') {
    return <Shell><SearchPage /></Shell>
  }

  // NFC tag link — what phones without the app open
  const tapMatch = path.match(/^\/t\/([2-9a-km-z]{20})$/)
  if (tapMatch) {
    return <Shell><TapPage tagId={tapMatch[1]!} /></Shell>
  }

  // Now view
  if (path === '/now') {
    return <Shell><NowPage /></Shell>
  }

  // /:username/entities
  const entitiesMatch = path.match(/^\/([^/]+)\/entities$/)
  if (entitiesMatch) {
    return <Shell><EntityPage /></Shell>
  }

  // MQTT subscriptions
  if (path === '/mqtt') {
    return <Shell><MqttPage /></Shell>
  }

  // Trackers: rules over the trail → phone push + statuses
  if (path === '/trackers') return <Shell><TrackersPage /></Shell>

  // Webhooks
  if (path === '/webhooks') {
    return <Shell><WebhooksPage /></Shell>
  }

  // Calendar sources
  if (path === '/calendar') {
    return <Shell><CalendarPage /></Shell>
  }

  // Notification settings
  if (path === '/settings') {
    return <Shell><NotificationsPage /></Shell>
  }

  // Audit Log
  if (path === '/audit') {
    return <Shell><AuditPage /></Shell>
  }

  // Export & import
  if (path === '/data') return <Shell><DataPage /></Shell>

  // Admin (the server answers 404 to anyone not in ADMIN_EMAILS)
  if (path === '/admin') return <Shell><AdminPage /></Shell>

  // API Keys
  if (path === '/keys') {
    return <Shell><KeysPage /></Shell>
  }
  if (path === '/tags') return <Shell><TagsPage /></Shell>
  if (path === '/tags/print') return <TagsPrintPage />

  // /:username — redirect to /:username/spaces
  const userHomeMatch = path.match(/^\/([^/]+)$/)
  if (userHomeMatch) {
    window.location.replace(`/${userHomeMatch[1]}/spaces`)
    return null
  }

  // /:username/spaces — spaces list
  const spacesHomeMatch = path.match(/^\/([^/]+)\/spaces$/)
  if (spacesHomeMatch) {
    return <Shell><SpacesPage /></Shell>
  }

  // /:username/spaces/:type/:slug — space detail
  const spaceMatch = path.match(/^\/([^/]+)\/spaces\/([^/]+)\/([^/]+)$/)
  if (spaceMatch) {
    const [, , type, slug] = spaceMatch
    if (type === 'board') return <Shell><BoardPage slug={slug} /></Shell>
    if (type === 'trail') return <Shell><TrailPage slug={slug} /></Shell>
    if (type === 'note')  return <Shell><NotePage slug={slug} /></Shell>
    if (type === 'list')  return <Shell><ListPage slug={slug} /></Shell>
    if (type === 'table') return <Shell><TablePage slug={slug} /></Shell>
  }

  // Legacy redirect: /spaces/:username/:type/:slug → /:username/spaces/:type/:slug
  const legacyMatch = path.match(/^\/spaces\/([^/]+)\/([^/]+)\/([^/]+)$/)
  if (legacyMatch) {
    const [, username, type, slug] = legacyMatch
    window.location.replace(`/${username}/spaces/${type}/${slug}`)
    return null
  }

  // Fallback
  return (
    <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
      404 — <a href="/" className="ml-1 underline hover:text-slate-300">Go home</a>
    </div>
  )
}
