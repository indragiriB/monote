import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  Pin, Archive, ArchiveRestore, Trash2, Eye, Edit3, RotateCcw,
  CheckCircle2, Circle, Undo2, X, ArrowLeft, AlertTriangle, Loader2,
} from 'lucide-react'
import TagBadge from './TagBadge'
import TagPicker from './TagPicker'
import DeadlinePicker from './DeadlinePicker'
import { formatFullTimestamp } from '../lib/dates'
import { completeNote } from '../lib/ai'
import AiMenu from './AiMenu'

function toggleChecklistLine(source, lineNumber) {
  if (!lineNumber) return source
  const lines = source.split('\n')
  const idx = lineNumber - 1
  if (idx < 0 || idx >= lines.length) return source
  if (/\[ \]/.test(lines[idx])) lines[idx] = lines[idx].replace('[ ]', '[x]')
  else if (/\[[xX]\]/.test(lines[idx])) lines[idx] = lines[idx].replace(/\[[xX]\]/, '[ ]')
  return lines.join('\n')
}

export default function NoteEditor({
  note, allTags, colorOf, onCreateTag, onDeleteTag,
  onChange, onTogglePin, onToggleDone, onArchive, onDelete, onRestore, onHardDelete, onBack,
}) {
  const [title, setTitle] = useState(note?.title ?? '')
  const [content, setContent] = useState(note?.content ?? '')
  const [preview, setPreview] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState(null)
  const [aiUndo, setAiUndo] = useState(null)
  const contentRef = useRef(content)
  const noteIdRef = useRef(note?.id)
  contentRef.current = content
  noteIdRef.current = note?.id

  useEffect(() => {
    setTitle(note?.title ?? '')
    setContent(note?.content ?? '')
    setPreview(false)
    setAiLoading(false)
    setAiError(null)
    setAiUndo(null)
  }, [note?.id])

  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => {
      if (title !== note.title || content !== note.content) onChange(note.id, { title, content })
    }, 400)
    return () => clearTimeout(t)
  }, [title, content]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!note) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <div className="dot-pattern flex h-20 w-20 items-center justify-center rounded-[1.5rem] border" style={{ borderColor: 'var(--border)', background: 'var(--panel-2)' }}>
          <Edit3 size={24} style={{ color: 'var(--muted)' }} />
        </div>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>Pilih catatan untuk melihat atau mengedit.</p>
      </div>
    )
  }

  async function handleAiRun(mode) {
    if (aiLoading) return
    const startedFor = note.id
    const startContent = contentRef.current
    setAiLoading(true); setAiError(null); setAiUndo(null)
    try {
      const { text, truncated } = await completeNote({ title, content: startContent, tags: note.tags || [], mode })
      if (noteIdRef.current !== startedFor) return
      const latest = contentRef.current
      let result
      if (mode === 'rewrite') {
        if (latest !== startContent) throw new Error('Catatan berubah saat AI bekerja. Coba lagi.')
        result = text
      } else {
        const sep = latest.trim() ? (latest.endsWith('\n') ? '\n' : '\n\n') : ''
        result = latest + sep + text
      }
      setContent(result); setAiUndo({ previous: latest, result, mode, truncated }); setPreview(false)
    } catch (err) {
      if (noteIdRef.current === startedFor) setAiError(err.message || 'AI gagal.')
    } finally {
      if (noteIdRef.current === startedFor) setAiLoading(false)
    }
  }

  function handleAiUndo() {
    if (!aiUndo) return
    setContent(aiUndo.previous)
    setAiUndo(null)
    setAiError(null)
    onChange(note.id, { content: aiUndo.previous })
  }

  function handleToggleTag(name, shouldAdd) {
    const current = note.tags || []
    const next = shouldAdd ? [...new Set([...current, name])] : current.filter((t) => t !== name)
    onChange(note.id, { tags: next })
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5 md:px-5" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-1.5">
          {onBack && (
            <button onClick={onBack} className="ctrl md:hidden" aria-label="Kembali">
              <ArrowLeft size={15} />
            </button>
          )}
          <button
            onClick={() => setPreview(false)}
            className={`ctrl ${!preview ? 'ctrl-active' : ''}`}
            aria-label="Mode edit"
            aria-pressed={!preview}
          >
            <Edit3 size={15} />
          </button>
          <button
            onClick={() => setPreview(true)}
            className={`ctrl ${preview ? 'ctrl-active' : ''}`}
            aria-label="Mode preview"
            aria-pressed={preview}
          >
            <Eye size={15} />
          </button>
        </div>

        {note.trashed ? (
          <div className="flex items-center gap-1.5">
            <button onClick={() => onRestore(note.id)} className="pill px-3 py-2 text-xs">
              <RotateCcw size={14} /> Restore
            </button>
            <button
              onClick={() => { if (confirm('Hapus permanen?')) onHardDelete(note.id) }}
              className="pill-accent px-3 py-2 text-xs"
            >
              Delete Forever
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <AiMenu key={note.id} loading={aiLoading} onPick={handleAiRun} />
            <button
              onClick={() => onToggleDone(note.id)}
              className={`ctrl ${note.done ? 'ctrl-active' : ''}`}
              aria-label="Tandai selesai"
              aria-pressed={note.done}
            >
              {note.done ? <CheckCircle2 size={15} /> : <Circle size={15} />}
            </button>
            <button
              onClick={() => onTogglePin(note.id)}
              className={`ctrl ${note.pinned ? 'ctrl-active' : ''}`}
              aria-label="Pin catatan"
              aria-pressed={note.pinned}
            >
              <Pin size={15} />
            </button>
            <button onClick={() => onArchive(note.id, !note.archived)} className="ctrl" aria-label="Arsipkan">
              {note.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
            </button>
            <button onClick={() => onDelete(note.id)} className="ctrl ctrl-accent" aria-label="Hapus">
              <Trash2 size={15} />
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-8 md:py-7">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Untitled"
          className={`w-full bg-transparent text-3xl font-semibold tracking-tight outline-none placeholder:opacity-30 md:text-[2.75rem] ${note.done ? 'line-through' : ''}`}
          style={{ color: 'var(--fg)' }}
        />

        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--muted)', fontFamily: "'JetBrains Mono', monospace" }}>
          <span>Created {formatFullTimestamp(note.created_at)}</span>
          <span>Updated {formatFullTimestamp(note.updated_at)}</span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {(note.tags || []).map((t) => (
            <TagBadge key={t} tag={t} color={colorOf(t)} onRemove={(name) => handleToggleTag(name, false)} />
          ))}
          <TagPicker allTags={allTags} selectedTags={note.tags || []} onToggle={handleToggleTag} onCreateTag={onCreateTag} onDeleteTag={onDeleteTag} />
          {note.deadline && !note.trashed && (
            <button onClick={() => onChange(note.id, { deadline: null })} className="p-1" style={{ color: 'var(--muted)' }} aria-label="Hapus deadline">
              <X size={14} />
            </button>
          )}
          <DeadlinePicker deadline={note.deadline} done={note.done} onSet={(iso) => onChange(note.id, { deadline: iso })} onClear={() => onChange(note.id, { deadline: null })} />
        </div>

        {/* AI status */}
        {aiLoading && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border px-4 py-3" style={{ borderColor: 'var(--border)', background: 'var(--panel-2)' }}>
            <Loader2 size={16} className="animate-spin" style={{ color: 'var(--accent)' }} />
            <span className="text-sm" style={{ color: 'var(--muted)' }}>AI sedang menulis… jangan tutup catatan ini.</span>
          </div>
        )}

        {aiError && (
          <div className="mt-4 rounded-2xl border px-4 py-3" style={{ borderColor: 'var(--accent)', background: 'rgba(215, 25, 33, 0.08)' }}>
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" style={{ color: 'var(--accent)' }} />
              <div className="min-w-0">
                <p className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>AI gagal</p>
                <p className="mt-0.5 text-sm leading-relaxed" style={{ color: 'var(--fg)' }}>{aiError}</p>
              </div>
            </div>
          </div>
        )}

        {aiUndo && content === aiUndo.result && !aiError && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3" style={{ borderColor: 'var(--border)', background: 'var(--panel-2)' }}>
            <span className="text-sm" style={{ color: 'var(--muted)' }}>
              AI selesai menulis{aiUndo.truncated ? ' (jawaban terpotong)' : ''}.
            </span>
            <button onClick={handleAiUndo} className="pill px-3 py-1.5 text-xs">
              <Undo2 size={14} /> Undo
            </button>
          </div>
        )}

        <div className="mt-7">
          {preview ? (
            <div className="md-preview">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  li: ({ node, children, ...props }) => {
                    const checked = node.checked
                    if (checked === null || checked === undefined) return <li {...props}>{children}</li>
                    const rest = Array.isArray(children) ? children.filter((c) => c?.type !== 'input') : children
                    return (
                      <li {...props} className="flex items-start gap-2 list-none -ml-5">
                        <input type="checkbox" checked={checked} onChange={() => setContent((c) => toggleChecklistLine(c, node.position?.start?.line))} className="mt-1.5 accent-[var(--accent)]" />
                        <span className={checked ? 'line-through' : ''} style={checked ? { color: 'var(--muted)' } : {}}>{rest}</span>
                      </li>
                    )
                  },
                }}
              >
                {content || '*Belum ada isi untuk di-preview.*'}
              </ReactMarkdown>
            </div>
          ) : (
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Mulai menulis dalam Markdown…"
              className="w-full min-h-[50vh] resize-none bg-transparent text-base leading-relaxed outline-none"
              style={{ color: 'var(--fg)' }}
            />
          )}
        </div>
      </div>
    </div>
  )
}
