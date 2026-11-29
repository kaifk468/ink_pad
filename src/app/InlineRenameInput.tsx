import { useEffect, useRef, useState } from 'react'

type InlineRenameInputProps = {
  /** Screen position (fixed) and width. */
  x: number
  y: number
  width: number
  value: string
  maxLength: number
  label: string
  onSave: (raw: string) => void
  onCancel: () => void
}

/** Desktop only: a small name field over a page label or lane header. Enter or leaving it saves, Esc cancels. Keys stay in the field (no canvas shortcuts). */
export function InlineRenameInput({ x, y, width, value, maxLength, label, onSave, onCancel }: InlineRenameInputProps) {
  const [draft, setDraft] = useState(value)
  const ref = useRef<HTMLInputElement | null>(null)
  const doneRef = useRef(false)
  useEffect(() => { ref.current?.focus(); ref.current?.select() }, [])
  const finish = (save: boolean) => {
    if (doneRef.current) return
    doneRef.current = true
    if (save) onSave(draft)
    else onCancel()
  }
  return (
    <input
      ref={ref}
      type="text"
      className="inline-rename"
      style={{ left: x, top: y, width }}
      value={draft}
      maxLength={maxLength}
      aria-label={label}
      spellCheck={false}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => finish(true)}
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === 'Enter') { event.preventDefault(); finish(true) }
        else if (event.key === 'Escape') { event.preventDefault(); finish(false) }
      }}
    />
  )
}
