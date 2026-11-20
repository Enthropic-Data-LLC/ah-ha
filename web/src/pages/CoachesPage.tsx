import { useEffect, useRef } from 'react'
import { PublicLayout } from './PublicPages'
import { useMe } from '../hooks/useMe'

const VIDEO = '/media/ah-today-coaches-v1.mp4'
const POSTER = '/media/ah-today-coaches-v1.jpg'

// Chapter starts (seconds) are where each chapter's picture begins in the video. The lines are the
// words as spoken, which are also the burned-in captions.
const CHAPTERS: { t: number; title: string; lines: string[] }[] = [
  { t: 0, title: 'The plan gets buried', lines: [
    'You know how it goes. A client leaves the session with a good plan.',
    "By Thursday it's buried: in a notebook, in three apps, in a list they've stopped opening.",
    'Too many lists, too many choices. And out of sight is out of mind.',
  ] },
  { t: 18.8, title: 'One thing at a time', lines: [
    'Ah-Ha is executive support. It keeps your lists, your tasks, notes and your day in one place. It shows you a little at a time, reminds you at the right moment, and stays quiet the rest of the time.',
    "This is Ah! Today. At the top there's one thing: what deserves your attention right now, and why.",
    'Tap Done when the focus is finished, or Not now to put it aside for two hours.',
  ] },
  { t: 50.5, title: 'Nobody goes looking', lines: [
    'Nobody has to go looking.',
    "Below that is only what matters today, gathered from all your lists and boards: what's overdue, what's due today, and what's in progress.",
    'Low on energy? Tap the energy chip, and Ah! Today picks easier things to match, until tonight.',
  ] },
  { t: 72.2, title: 'What keeps getting put off', lines: [
    'Some things keep getting pushed back.',
    'Snooze one three times, and Ah! Today brings it forward with one small first step, something you could do in five minutes.',
    "Claude writes that step from the item's title, and only the title.",
  ] },
  { t: 90.5, title: 'Where you are', lines: [
    "And it shows things where they're useful.",
    'At the grocery store, the things you put in there show up on Ah! Today, under Pick up.',
    'Before you leave, tap the door for your Heading out checklist.',
    "Tick off things as you pack. When everything's ticked, you're all packed. Go.",
  ] },
  { t: 111.3, title: 'The end of the day', lines: [
    'In the evening, a wrap-up shows what you got done, and your streak counts the days in a row you got at least one thing done.',
    "It only lists what you've got done. A quiet day is allowed too.",
  ] },
  { t: 126.8, title: 'Your data', lines: [
    "Your lists, tasks, places and trail live in your Ah-Ha account, so they're the same on the web and on your phone.",
    'The helpers only read your own account. They never send you notifications on their own.',
    "It works in any web browser. The Android app is in beta, and it isn't in the Play Store yet.",
  ] },
  { t: 149.5, title: 'Join the beta', lines: [
    "We're looking for coaches to try it in the free beta. Use it yourself, and invite two or three clients who'd like one thing at a time.",
    'Then tell us what helps, and what gets in the way, at ah-ha.app/feedback.',
    'Start at ah-ha.app.',
  ] },
]

const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400'

/** ah-ha.app/coaches: the three-minute Ah! Today intro, for coaches thinking about the beta. Not linked from the home page. */
export default function CoachesPage() {
  const { user } = useMe()
  const signedIn = !!user?.username
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => { document.title = 'Ah! Today in three minutes · Ah-Ha' }, [])

  function playFrom(t: number) {
    const v = video.current
    if (!v) return
    v.currentTime = t
    v.focus()
    void v.play().catch(() => { /* the browser may block play; the seek still happened */ })
  }

  return (
    <PublicLayout>
      <article className="max-w-4xl mx-auto px-4 sm:px-6 pb-16 space-y-8 text-slate-300">
        <header className="space-y-3 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-50">Ah! Today in three minutes</h1>
          <p className="text-slate-400 max-w-2xl mx-auto">For coaches: what your clients would see, and how to join the free beta.</p>
        </header>

        <figure className="space-y-2">
          <video
            ref={video}
            controls
            preload="metadata"
            playsInline
            poster={POSTER}
            aria-label="Ah! Today in three minutes"
            className={`w-full aspect-video rounded-2xl border border-slate-800 bg-black ${FOCUS}`}
          >
            <source src={VIDEO} type="video/mp4" />
            Your browser can't play this video. <a href={VIDEO} className="underline">Download it (MP4, 2:53)</a>.
          </video>
          <figcaption className="text-xs text-slate-400 text-center">
            2:53 · captions are part of the picture · shown on a demo account with made-up data
          </figcaption>
        </figure>

        <section aria-labelledby="beta" className="rounded-2xl border border-indigo-900/50 bg-indigo-950/10 p-6 text-center space-y-4">
          <h2 id="beta" className="text-xl font-bold text-slate-100">Try it in the free beta</h2>
          <p className="text-sm text-slate-400 max-w-xl mx-auto">
            Use it yourself, then invite two or three clients who'd like one thing at a time. Works in any web
            browser. The <a href="/android" className="text-indigo-300 underline underline-offset-4">Android app</a> is
            in beta and isn't in the Play Store yet.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a href={signedIn ? '/now' : '/auth'} className={`px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white rounded-xl transition ${FOCUS}`}>
              {signedIn ? 'Open Ah! Today' : 'Join the free beta'}
            </a>
            <a href="/feedback?from=/coaches" className={`px-6 py-2.5 border border-slate-700 hover:border-slate-500 text-sm text-slate-300 hover:text-slate-100 rounded-xl transition ${FOCUS}`}>
              Tell us what helps
            </a>
          </div>
        </section>

        <section aria-labelledby="chapters" className="space-y-3">
          <h2 id="chapters" className="text-xs font-mono text-slate-400 tracking-widest uppercase">Chapters</h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
            {CHAPTERS.map(c => (
              <li key={c.t}>
                <button type="button" onClick={() => playFrom(c.t)} className={`w-full flex gap-3 text-left py-3 px-2 -mx-2 rounded-lg hover:bg-slate-900 ${FOCUS}`}>
                  <span className="font-mono text-xs text-indigo-300 w-10 pt-0.5 shrink-0">{mmss(c.t)}</span>
                  <span className="text-sm text-slate-200">{c.title}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>

        <details className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 group">
          <summary className={`cursor-pointer text-sm font-semibold text-slate-200 rounded ${FOCUS}`}>Read the transcript</summary>
          <div className="pt-4 space-y-5 text-sm leading-relaxed">
            {CHAPTERS.map(c => (
              <section key={c.t} className="space-y-2">
                <h3 className="text-slate-100 font-semibold"><span className="font-mono text-xs text-slate-400 mr-2">{mmss(c.t)}</span>{c.title}</h3>
                {c.lines.map(l => <p key={l}>{l}</p>)}
              </section>
            ))}
          </div>
        </details>
      </article>
    </PublicLayout>
  )
}
