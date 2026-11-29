import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Sparkles, Loader2, Plus, RefreshCw, X } from 'lucide-react'

const OPTIONS = [
  {
    mode: 'append',
    icon: Plus,
    title: 'Lengkapi catatan',
    desc: 'Tambah bagian yang kurang di bawah catatan. Tiap penjelasan diberi contoh.',
  },
  {
    mode: 'rewrite',
    icon: RefreshCw,
    title: 'Tulis ulang lengkap + contoh',
    desc: 'Kembangkan seluruh catatan sampai tuntas, tiap penjelasan ada contohnya. Bisa di-Undo.',
  },
]

/**
 * The trigger lives in the editor toolbar, which is a scrollable container.
 * An absolutely-positioned dropdown gets clipped by it (that was the bug:
 * the AI menu never appeared). So the menu is rendered in a portal attached
 * to <body> as a fixed overlay — it can never be clipped or pushed off-screen.
 */
export default function AiMenu({ loading, onPick }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    function onKey(e) { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  function pick(mode) {
    setOpen(false)
    onPick(mode)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={loading}
        className="ctrl ctrl-accent"
        aria-label="Buka menu AI"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="AI"
      >
        {loading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
      </button>

      {open && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu AI"
          className="animate-fade fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-3 backdrop-blur-md md:items-center md:p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false) }}
        >
          <div
            className="animate-rise w-full max-w-md rounded-[2rem] border p-3 md:p-4"
            style={{ background: 'var(--panel)', borderColor: 'var(--border)', boxShadow: 'var(--shadow)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-2 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: 'var(--accent)', color: '#fff' }}>
                  <Sparkles size={16} />
                </span>
                <div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>AI Assistant</p>
                  <p className="text-[11px]" style={{ color: 'var(--muted)' }}>Bantu lengkapi catatanmu</p>
                </div>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="ctrl" aria-label="Tutup menu AI">
                <X size={15} />
              </button>
            </div>

            <div className="space-y-2">
              {OPTIONS.map(({ mode, icon: Icon, title, desc }) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => pick(mode)}
                  disabled={loading}
                  className="group flex w-full items-start gap-3 rounded-[1.35rem] border p-4 text-left transition-all hover:-translate-y-0.5"
                  style={{ borderColor: 'var(--border)', background: 'var(--panel-2)' }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--fg)' }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)' }}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: 'var(--fg)', color: 'var(--bg)' }}>
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold leading-tight" style={{ color: 'var(--fg)' }}>{title}</span>
                    <span className="mt-1 block text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>{desc}</span>
                  </span>
                </button>
              ))}
            </div>

            <p className="px-2 pt-3 text-[11px]" style={{ color: 'var(--muted)' }}>
              Butuh koneksi internet. Hasil AI bisa di-Undo.
            </p>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
