import { useEffect, useState } from 'react'
import {
  Plus, Moon, Sun, Search, X,
  FileText, Pin, CheckCircle2, Tags, CalendarDays, Archive, Trash2,
} from 'lucide-react'
import { supabase } from './lib/supabaseClient'
import { db } from './lib/localDb'
import { useNotes } from './hooks/useNotes'
import { useTags } from './hooks/useTags'
import NoteList from './components/NoteList'
import NoteEditor from './components/NoteEditor'
import TagOverview from './components/TagOverview'
import CalendarView from './components/CalendarView'
import AuthScreen from './pages/AuthScreen'
import { syncWidget } from './lib/widgetBridge'
import { rehydrateReminders, onNotificationTap } from './lib/reminders'
import { getUpcomingDeadlines } from './lib/noteQueries'

const FILTERS = [
  { key: 'all', label: 'All', icon: FileText },
  { key: 'pinned', label: 'Pinned', icon: Pin },
  { key: 'done', label: 'Done', icon: CheckCircle2 },
  { key: 'grouped', label: 'Tags', icon: Tags },
  { key: 'calendar', label: 'Calendar', icon: CalendarDays },
  { key: 'archived', label: 'Archived', icon: Archive },
  { key: 'trashed', label: 'Trash', icon: Trash2 },
]

export default function App() {
  const [session, setSession] = useState(undefined)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [view, setView] = useState('list')
  const [activeId, setActiveId] = useState(null)
  const [activeTag, setActiveTag] = useState(null)
  const [activeDay, setActiveDay] = useState(null)
  const [darkMode, setDarkMode] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const [mobileShowEditor, setMobileShowEditor] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', darkMode ? '#0a0a0a' : '#e9e9e7')
  }, [darkMode])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id
  const { tags, createTag, updateTag, deleteTag, colorOf } = useTags(userId)
  const { notes, hasMore, isFetchingMore, loadMore, createNote, updateNote, deleteNote, togglePin, toggleDone } = useNotes({
    userId, filter, search, tag: activeTag, day: activeDay,
  })

  const [directNote, setDirectNote] = useState(null)
  useEffect(() => {
    if (!activeId || notes.some((n) => n.id === activeId)) { setDirectNote(null); return }
    let cancelled = false
    db.notes.get(activeId).then((n) => { if (!cancelled) setDirectNote(n ?? null) })
    return () => { cancelled = true }
  }, [activeId, notes])

  const activeNote = notes.find((n) => n.id === activeId) ?? directNote

  useEffect(() => { syncWidget(notes) }, [notes])
  useEffect(() => { if (!userId) return; rehydrateReminders(getUpcomingDeadlines).catch(() => {}) }, [userId])
  useEffect(() => {
    let cleanup = () => {}
    onNotificationTap((noteId) => { setActiveId(noteId); setMobileShowEditor(true) }).then((r) => { cleanup = r })
    return () => cleanup()
  }, [])

  async function handleCreateNote() {
    const note = await createNote()
    setActiveId(note.id)
    setMobileShowEditor(true)
  }

  function handleSelectNote(id) {
    setActiveId(id)
    setMobileShowEditor(true)
  }

  function handleFilterChange(f) {
    setFilter(f); setActiveTag(null); setActiveDay(null); setActiveId(null); setMobileShowEditor(false)
  }

  if (session === undefined) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex items-center gap-3 rounded-full px-5 py-3" style={{ background: 'var(--panel)', border: '1px solid var(--border)' }}>
          <span className="h-2.5 w-2.5 animate-pulse rounded-full" style={{ background: 'var(--accent)' }} />
          <span className="text-sm" style={{ color: 'var(--muted)' }}>Loading…</span>
        </div>
      </div>
    )
  }
  if (!session) return <AuthScreen />

  const showTagOverview = filter === 'grouped' && !activeTag
  const showCalendarOverview = filter === 'calendar' && !activeDay
  const trashedView = filter === 'trashed'
  const archivedView = filter === 'archived'

  return (
    <div className="flex h-[100dvh] flex-col gap-2 overflow-hidden p-2 md:gap-3 md:p-3" style={{ background: 'var(--bg)' }}>
      {/* ---------------- Top bar ---------------- */}
      <header className={`panel flex items-center justify-between gap-2 rounded-full px-3 py-2 md:px-4 ${mobileShowEditor ? 'hidden md:flex' : 'flex'}`}>
        <div className="flex items-center gap-2.5">
          <div
            className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-[0.8rem]"
            style={{ background: 'var(--fg)', color: 'var(--bg)' }}
          >
            <span className="dot-pattern absolute inset-0 opacity-50" style={{ '--dot': 'var(--bg)' }} />
            <span className="relative text-base font-bold leading-none">m</span>
          </div>
          <div className="leading-none">
            <p className="text-base font-semibold tracking-tight md:text-lg" style={{ color: 'var(--fg)' }}>monote</p>
            <p className="mt-1 hidden text-[9px] uppercase tracking-[0.28em] md:block" style={{ color: 'var(--muted)' }}>notes</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 md:gap-2">
          <div className="relative hidden lg:block lg:w-56 xl:w-64">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
              className="field py-2 pl-9 pr-8 text-sm"
              style={{ color: 'var(--fg)' }}
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2" aria-label="Clear search">
                <X size={14} style={{ color: 'var(--muted)' }} />
              </button>
            )}
          </div>
          <button onClick={() => setDarkMode(d => !d)} className="ctrl" aria-label="Toggle theme">
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button onClick={handleCreateNote} className="pill-invert h-9 px-3 py-0 md:px-4">
            <Plus size={16} /> <span className="hidden sm:inline">New</span>
          </button>
        </div>
      </header>

      {/* ---------------- Main ---------------- */}
      <main className="flex min-h-0 flex-1 gap-2 md:gap-3">
        {/* Left: control tiles + list */}
        <section
          className={`panel flex min-h-0 w-full flex-col overflow-hidden md:w-[370px] lg:w-[410px] md:shrink-0 ${
            mobileShowEditor ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="grid grid-cols-4 gap-1.5 p-2 md:p-3">
            <button onClick={handleCreateNote} className="tile tile-accent" aria-label="New note">
              <Plus size={18} />
              <span className="tile-label">New</span>
            </button>
            {FILTERS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => handleFilterChange(key)}
                className={`tile ${filter === key ? 'tile-active' : ''}`}
                aria-pressed={filter === key}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span className="tile-label">{label}</span>
              </button>
            ))}
          </div>

          {/* Mobile search */}
          <div className="px-2 pb-2 md:hidden">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes…"
                className="field py-2 pl-9 pr-8 text-sm"
                style={{ color: 'var(--fg)' }}
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2" aria-label="Clear search">
                  <X size={14} style={{ color: 'var(--muted)' }} />
                </button>
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 px-2 pb-2">
            {showTagOverview ? (
              <TagOverview
                tags={tags}
                onSelectTag={(name) => { setActiveTag(name); setMobileShowEditor(false) }}
                onUpdateTag={updateTag}
                onDeleteTag={deleteTag}
              />
            ) : showCalendarOverview ? (
              <CalendarView
                onSelectDay={(d) => { setActiveDay(d); setMobileShowEditor(false) }}
                onCreateNote={createNote}
                onOpenNote={handleSelectNote}
              />
            ) : (
              <NoteList
                notes={notes}
                activeId={activeId}
                onSelect={handleSelectNote}
                view={view}
                colorOf={colorOf}
                hasMore={hasMore}
                isFetchingMore={isFetchingMore}
                onLoadMore={loadMore}
                trashedView={trashedView}
                onRestore={async (id) => { await updateNote(id, { trashed: false }) }}
                onHardDelete={async (id) => { await deleteNote(id, { hard: true }); if (activeId === id) setActiveId(null) }}
                archivedView={archivedView}
                onUnarchive={async (id) => { await updateNote(id, { archived: false }) }}
              />
            )}
          </div>
        </section>

        {/* Right: editor */}
        <section
          className={`panel flex min-h-0 flex-1 flex-col overflow-hidden ${
            mobileShowEditor ? 'flex' : 'hidden md:flex'
          }`}
        >
          <NoteEditor
            note={activeNote}
            allTags={tags}
            colorOf={colorOf}
            onCreateTag={createTag}
            onDeleteTag={deleteTag}
            onChange={updateNote}
            onTogglePin={togglePin}
            onToggleDone={toggleDone}
            onBack={() => setMobileShowEditor(false)}
            onArchive={(id, archived) => { updateNote(id, { archived }); setActiveId(null); setMobileShowEditor(false) }}
            onDelete={(id) => { deleteNote(id); setActiveId(null); setMobileShowEditor(false) }}
            onRestore={async (id) => { await updateNote(id, { trashed: false }) }}
            onHardDelete={async (id) => { await deleteNote(id, { hard: true }); setActiveId(null); setMobileShowEditor(false) }}
          />
        </section>
      </main>
    </div>
  )
}
