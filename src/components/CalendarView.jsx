import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, ListChecks } from 'lucide-react'
import { getDeadlinesInRange } from '../lib/noteQueries'
import { toDayKey } from '../lib/dates'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function daysInMonth(year, month) {
  const count = new Date(year, month + 1, 0).getDate()
  return Array.from({ length: count }, (_, i) => new Date(year, month, i + 1))
}

export default function CalendarView({ onSelectDay, onCreateNote, onOpenNote }) {
  const [cursor, setCursor] = useState(() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), 1) })
  const [byDay, setByDay] = useState({})

  useEffect(() => {
    const start = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const end = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
    let cancelled = false
    getDeadlinesInRange(start.toISOString(), end.toISOString()).then((notes) => {
      if (cancelled) return
      const map = {}
      notes.forEach((n) => { const key = toDayKey(n.deadline); if (!map[key]) map[key] = []; map[key].push(n) })
      Object.values(map).forEach((list) => list.sort((a, b) => new Date(a.deadline) - new Date(b.deadline)))
      setByDay(map)
    })
    return () => { cancelled = true }
  }, [cursor])

  const days = daysInMonth(cursor.getFullYear(), cursor.getMonth())
  const todayKey = toDayKey(new Date())

  async function addEvent(date, kind) {
    const deadline = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 9, 0).toISOString()
    const note = kind === 'checklist' ? await onCreateNote({ title: 'Checklist', content: '- [ ] ', deadline }) : await onCreateNote({ deadline })
    onOpenNote(note.id)
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mb-2 flex items-center justify-between">
        <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} className="ctrl" aria-label="Bulan sebelumnya">
          <ChevronLeft size={15} />
        </button>
        <span className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--fg)', fontFamily: "'JetBrains Mono', monospace" }}>
          {cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        </span>
        <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} className="ctrl" aria-label="Bulan berikutnya">
          <ChevronRight size={15} />
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {days.map((date) => {
          const key = toDayKey(date)
          const notesForDay = byDay[key] || []
          const isToday = key === todayKey
          return (
            <div
              key={key}
              className="rounded-[1.35rem] border p-3"
              style={{
                borderColor: isToday ? 'var(--fg)' : 'var(--border)',
                background: 'var(--panel-2)',
              }}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <button
                  onClick={() => onSelectDay(key)}
                  className="text-xs font-semibold uppercase tracking-[0.1em]"
                  style={{ color: isToday ? 'var(--accent)' : 'var(--fg)' }}
                >
                  {WEEKDAYS[date.getDay()]}, {date.getDate()}{isToday ? ' · Today' : ''}
                </button>
                <div className="flex gap-1">
                  <button onClick={() => addEvent(date, 'note')} className="ctrl h-7 w-7" aria-label="Tambah catatan">
                    <Plus size={12} />
                  </button>
                  <button onClick={() => addEvent(date, 'checklist')} className="ctrl h-7 w-7" aria-label="Tambah checklist">
                    <ListChecks size={12} />
                  </button>
                </div>
              </div>

              {notesForDay.length > 0 ? (
                <div className="flex flex-col">
                  {notesForDay.map((note) => (
                    <button
                      key={note.id}
                      onClick={() => onOpenNote(note.id)}
                      className="border-t py-1.5 text-left text-xs"
                      style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
                    >
                      <span className={note.done ? 'line-through opacity-60' : ''}>{note.title || 'Untitled'}</span>
                      <span className="ml-2 text-[9.5px] uppercase tracking-wider" style={{ color: 'var(--muted)', fontFamily: "'JetBrains Mono', monospace" }}>
                        {new Date(note.deadline).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>Tidak ada deadline</p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
