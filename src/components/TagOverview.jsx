import { useEffect, useState } from 'react'
import { Pencil, Trash2, Check, X } from 'lucide-react'
import { countNotesByTag } from '../lib/noteQueries'
import { TAG_PALETTE } from '../lib/tagColors'

export default function TagOverview({ tags, onSelectTag, onUpdateTag, onDeleteTag }) {
  const [counts, setCounts] = useState({})
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState('#999999')

  useEffect(() => {
    let cancelled = false
    countNotesByTag(tags.map((t) => t.name)).then((c) => { if (!cancelled) setCounts(c) })
    return () => { cancelled = true }
  }, [tags])

  function startEdit(tag) { setEditingId(tag.id); setEditName(tag.name); setEditColor(tag.color) }
  async function saveEdit(tag) { await onUpdateTag(tag.id, { name: editName, color: editColor }); setEditingId(null) }
  function handleDelete(tag) { if (window.confirm(`Hapus tag "${tag.name}"?`)) onDeleteTag(tag.id, tag.name) }

  if (tags.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <div className="dot-pattern flex h-20 w-20 items-center justify-center rounded-[1.5rem] border" style={{ borderColor: 'var(--border)', background: 'var(--panel-2)' }}>
          <span className="text-lg font-bold" style={{ color: 'var(--muted)' }}>#</span>
        </div>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>Belum ada tag.</p>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto">
      <p className="px-1 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--muted)' }}>
        Tags · {tags.length}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {tags.map((tag) => {
          const isEditing = editingId === tag.id
          return (
            <div
              key={tag.id}
              className="rounded-[1.35rem] border p-3"
              style={{ borderColor: 'var(--border)', background: 'var(--panel-2)' }}
            >
              {isEditing ? (
                <div className="space-y-2.5">
                  <input
                    autoFocus
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="field-box py-1.5 text-sm"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {TAG_PALETTE.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setEditColor(c)}
                        className="h-6 w-6 rounded-full border-2 transition-transform hover:scale-110"
                        style={{
                          backgroundColor: c,
                          borderColor: editColor === c ? 'var(--fg)' : 'transparent',
                        }}
                        aria-label={`Pilih warna ${c}`}
                      />
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => saveEdit(tag)} className="pill-invert flex-1 py-1.5 text-[10px] uppercase tracking-[0.1em]">
                      <Check size={12} /> Save
                    </button>
                    <button onClick={() => setEditingId(null)} className="ctrl h-7 w-7" aria-label="Batal">
                      <X size={12} />
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <button onClick={() => onSelectTag(tag.name)} className="w-full text-left">
                    <span className="flex items-center gap-2">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: tag.color, boxShadow: `0 0 8px ${tag.color}66` }} />
                      <span className="truncate text-sm font-semibold" style={{ color: 'var(--fg)' }}>{tag.name}</span>
                    </span>
                    <p className="mt-1.5 text-[10px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
                      {counts[tag.name] ?? 0} notes
                    </p>
                  </button>
                  <div className="mt-2.5 flex gap-1.5">
                    <button onClick={() => startEdit(tag)} className="ctrl h-7 w-7" aria-label={`Edit tag ${tag.name}`}>
                      <Pencil size={12} />
                    </button>
                    <button onClick={() => handleDelete(tag)} className="ctrl ctrl-danger h-7 w-7" aria-label={`Hapus tag ${tag.name}`}>
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
