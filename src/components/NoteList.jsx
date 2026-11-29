import { Pin, RotateCcw, Trash2, ArchiveRestore, CheckCircle2 } from 'lucide-react'
import { formatRelative, formatDeadline, isDeadlineNear } from '../lib/dates'

function snippet(content = '', len = 120) {
  const plain = content.replace(/[#*_`>\-]/g, '').trim()
  return plain.length > len ? plain.slice(0, len) + '…' : plain
}

export default function NoteList({
  notes, activeId, onSelect, hasMore, isFetchingMore, onLoadMore,
  trashedView = false, onRestore, onHardDelete,
  archivedView = false, onUnarchive,
}) {
  if (notes.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <div className="dot-pattern flex h-20 w-20 items-center justify-center rounded-[1.5rem] border" style={{ borderColor: 'var(--border)', background: 'var(--panel-2)' }}>
          <span className="text-2xl font-bold" style={{ color: 'var(--muted)' }}>0</span>
        </div>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>Belum ada catatan.</p>
      </div>
    )
  }

  function handleHardDelete(id) {
    if (window.confirm('Hapus permanen? Tindakan ini tidak bisa dibatalkan.')) onHardDelete(id)
  }

  return (
    <div className="h-full overflow-y-auto pb-1">
      {notes.map((note) => {
        const near = !note.done && isDeadlineNear(note.deadline)
        const active = activeId === note.id
        return (
          <div
            key={note.id}
            className="note-card mb-2 cursor-pointer p-3.5"
            style={{
              borderColor: active ? 'var(--fg)' : 'var(--border)',
              background: active ? 'var(--fg)' : 'var(--panel-2)',
              color: active ? 'var(--bg)' : 'var(--fg)',
              transform: active ? 'none' : undefined,
            }}
            onClick={() => onSelect(note.id)}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h3 className={`truncate text-sm font-semibold ${note.done ? 'line-through' : ''}`}>
                    {note.title || 'Untitled'}
                  </h3>
                  {note.pinned && <Pin size={12} className="shrink-0 opacity-80" />}
                  {note.done && <CheckCircle2 size={12} className="shrink-0 opacity-80" />}
                </div>
                {note.content && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed opacity-60">{snippet(note.content)}</p>
                )}
                <div
                  className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9.5px] uppercase tracking-[0.14em]"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  <span className="opacity-60">{formatRelative(note.updated_at)}</span>
                  {note.deadline && (
                    <span
                      className={near ? 'font-semibold' : 'opacity-60'}
                      style={{ color: near ? (active ? '#ff8a80' : 'var(--accent)') : undefined }}
                    >
                      • {formatDeadline(note.deadline)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {trashedView && (
              <div className="mt-3 flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                <button onClick={() => onRestore(note.id)} className="flex items-center gap-1 rounded-full border border-current px-3 py-1.5 text-xs font-semibold">
                  <RotateCcw size={12} /> Restore
                </button>
                <button onClick={() => handleHardDelete(note.id)} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold" style={{ background: 'var(--accent)', color: '#fff' }}>
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            )}
            {archivedView && (
              <div className="mt-3" onClick={(e) => e.stopPropagation()}>
                <button onClick={() => onUnarchive(note.id)} className="flex items-center gap-1 rounded-full border border-current px-3 py-1.5 text-xs font-semibold">
                  <ArchiveRestore size={12} /> Unarchive
                </button>
              </div>
            )}
          </div>
        )
      })}

      {hasMore && (
        <div className="py-2">
          <button onClick={onLoadMore} disabled={isFetchingMore} className="pill-invert w-full py-2.5 text-sm">
            {isFetchingMore ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  )
}
