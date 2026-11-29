import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Check, Trash2, X, Tag as TagIcon } from 'lucide-react'
import { TAG_PALETTE, nextTagColor } from '../lib/tagColors'

export default function TagPicker({ allTags, selectedTags = [], onToggle, onCreateTag, onDeleteTag }) {
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(() => nextTagColor(allTags.length))

  useEffect(() => {
    if (!open) return
    function onKey(e) { if (e.key === 'Escape') close() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  function close() {
    setOpen(false)
    setCreating(false)
  }

  async function handleCreate(e) {
    e.preventDefault()
    if (!newName.trim()) return
    const tag = await onCreateTag(newName, newColor)
    if (tag) onToggle(tag.name, true)
    setNewName('')
    setNewColor(nextTagColor(allTags.length + 1))
    setCreating(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pill-ghost"
      >
        <Plus size={12} /> Tag
      </button>

      {open && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pilih tag"
          className="animate-fade fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-3 backdrop-blur-md md:items-center md:p-4"
          onClick={(e) => { if (e.target === e.currentTarget) close() }}
        >
          <div
            className="animate-rise w-full max-w-sm rounded-[2rem] border p-3"
            style={{ background: 'var(--panel)', borderColor: 'var(--border)', boxShadow: 'var(--shadow)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-2 pb-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: 'var(--fg)', color: 'var(--bg)' }}>
                  <TagIcon size={15} />
                </span>
                <p className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>Tag</p>
              </div>
              <button type="button" onClick={close} className="ctrl" aria-label="Tutup">
                <X size={15} />
              </button>
            </div>

            <div className="max-h-[50vh] space-y-1 overflow-y-auto pb-1">
              {allTags.length === 0 && !creating && (
                <p className="px-3 py-4 text-sm" style={{ color: 'var(--muted)' }}>Belum ada tag.</p>
              )}

              {allTags.map((t) => {
                const active = selectedTags.includes(t.name)
                return (
                  <div key={t.id} className="flex items-center gap-1 rounded-xl transition-colors hover:bg-[var(--panel-2)]">
                    <button
                      type="button"
                      onClick={() => onToggle(t.name, !active)}
                      className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-2.5 text-left text-sm"
                      style={{ color: 'var(--fg)' }}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: t.color, boxShadow: `0 0 8px ${t.color}66` }}
                        />
                        <span className="truncate">{t.name}</span>
                      </span>
                      {active && <Check size={15} className="shrink-0" style={{ color: 'var(--accent)' }} />}
                    </button>
                    {onDeleteTag && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Hapus tag "${t.name}"? Tag ini akan dilepas dari semua catatan.`)) {
                            onDeleteTag(t.id, t.name)
                          }
                        }}
                        className="p-2 pr-3"
                        style={{ color: 'var(--muted)' }}
                        aria-label={`Hapus tag ${t.name}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="mt-1 border-t pt-2" style={{ borderColor: 'var(--border)' }}>
              {creating ? (
                <form onSubmit={handleCreate} className="space-y-2.5 p-1">
                  <input
                    autoFocus
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Nama tag baru"
                    className="field-box"
                  />
                  <div className="flex flex-wrap gap-2">
                    {TAG_PALETTE.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewColor(c)}
                        className="h-7 w-7 rounded-full border-2 transition-transform hover:scale-110"
                        style={{
                          backgroundColor: c,
                          borderColor: newColor === c ? 'var(--fg)' : 'transparent',
                          boxShadow: newColor === c ? '0 0 0 2px var(--panel)' : undefined,
                        }}
                        aria-label={`Pilih warna ${c}`}
                      />
                    ))}
                  </div>
                  <button type="submit" className="pill-invert w-full py-2.5 text-[10px] uppercase tracking-[0.12em]">
                    Tambah Tag
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setCreating(true)}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors hover:bg-[var(--panel-2)]"
                  style={{ color: 'var(--muted)' }}
                >
                  <Plus size={15} /> Buat tag baru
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
