import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarClock, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { toDayKey, formatDeadline, isDeadlineNear } from '../lib/dates'
import { ensureNotificationPermission } from '../lib/reminders'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function buildMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1)
  const startWeekday = firstDay.getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < startWeekday; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d))
  return cells
}

export default function DeadlinePicker({ deadline, done = false, onSet, onClear }) {
  const [open, setOpen] = useState(false)
  const initial = deadline ? new Date(deadline) : new Date()
  const [cursor, setCursor] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1))
  const [selectedDay, setSelectedDay] = useState(deadline ? toDayKey(deadline) : null)
  const [time, setTime] = useState(
    deadline ? new Date(deadline).toTimeString().slice(0, 5) : '09:00'
  )

  useEffect(() => {
    if (!open) return
    function onKey(e) { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const cells = buildMonthGrid(cursor.getFullYear(), cursor.getMonth())
  const todayKey = toDayKey(new Date())

  function pickDay(date) {
    setSelectedDay(toDayKey(date))
  }

  function confirm() {
    if (!selectedDay) return
    const [h, m] = time.split(':').map(Number)
    const [y, mo, d] = selectedDay.split('-').map(Number)
    const dt = new Date(y, mo - 1, d, h, m)
    // Fired from a real click, so this is a safe place to ask the browser
    // for notification permission.
    ensureNotificationPermission().catch(() => {})
    onSet(dt.toISOString())
    setOpen(false)
  }

  function clearDeadline() {
    onClear()
    setSelectedDay(null)
    setOpen(false)
  }

  const near = deadline && !done && isDeadlineNear(deadline)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`pill-ghost ${near ? 'near' : ''}`}
      >
        <CalendarClock size={12} /> {deadline ? formatDeadline(deadline) : 'Deadline'}
      </button>

      {open && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Atur deadline"
          className="animate-fade fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-3 backdrop-blur-md md:items-center md:p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false) }}
        >
          <div
            className="animate-rise w-full max-w-sm rounded-[2rem] border p-3"
            style={{ background: 'var(--panel)', borderColor: 'var(--border)', boxShadow: 'var(--shadow)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1 pb-2">
              <span className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>Deadline</span>
              <button type="button" onClick={() => setOpen(false)} className="ctrl" aria-label="Tutup">
                <X size={15} />
              </button>
            </div>

            <div className="mb-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
                className="ctrl"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--fg)', fontFamily: "'JetBrains Mono', monospace" }}>
                {cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </span>
              <button
                type="button"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
                className="ctrl"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight size={15} />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((w, i) => (
                <span key={i} className="text-[9px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                  {w}
                </span>
              ))}
              {cells.map((date, i) => {
                if (!date) return <span key={i} />
                const key = toDayKey(date)
                const isToday = key === todayKey
                const isSelected = key === selectedDay
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => pickDay(date)}
                    className="flex h-9 items-center justify-center rounded-full text-sm transition-colors"
                    style={
                      isSelected
                        ? { background: 'var(--fg)', color: 'var(--bg)' }
                        : isToday
                          ? { color: 'var(--accent)', boxShadow: 'inset 0 0 0 1px var(--accent)' }
                          : { color: 'var(--fg)' }
                    }
                    onMouseEnter={(e) => { if (!isSelected && !isToday) e.currentTarget.style.background = 'var(--panel-2)' }}
                    onMouseLeave={(e) => { if (!isSelected && !isToday) e.currentTarget.style.background = 'transparent' }}
                  >
                    {date.getDate()}
                  </button>
                )
              })}
            </div>

            <div className="mt-3">
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="field-box"
              />
            </div>

            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={confirm}
                disabled={!selectedDay}
                className="pill-invert flex-1 py-2.5 text-[11px] uppercase tracking-[0.12em]"
              >
                Set
              </button>
              {deadline && (
                <button
                  type="button"
                  onClick={clearDeadline}
                  className="pill px-3 py-2.5"
                  aria-label="Hapus deadline"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
