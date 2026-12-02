import { useEffect, useRef, useState } from 'react'
import { REASON_LABELS, versionStamp, type VersionMeta } from '../versionHistory'

export type VersionsApi = {
  list: (docId: string) => Promise<VersionMeta[]>
  openAsCopy: (version: VersionMeta) => Promise<{ error: string } | { lossy: boolean }>
}

type Props = { api: VersionsApi; docId: string | null; onClose: () => void }

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`
export const formatVersionSize = (bytes: number) => (bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`)

/** The versions of the open diagram kept on this device, newest first. "Open as a copy" never changes the original. */
export function VersionsDialog({ api, docId, onClose }: Props) {
  const [versions, setVersions] = useState<VersionMeta[] | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const latest = useRef(onClose)
  latest.current = onClose

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') latest.current() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    let stale = false
    if (!docId) { setVersions([]); return }
    api.list(docId).then((list) => { if (!stale) setVersions(list) }, () => { if (!stale) setVersions([]) })
    return () => { stale = true }
  }, [api, docId])

  const open = async (version: VersionMeta) => {
    if (busyId) return
    setBusyId(version.id)
    setMessage(null)
    const result = await api.openAsCopy(version)
    setBusyId(null)
    if ('error' in result) { setMessage(result.error); return }
    if (result.lossy) { setDone(true); setMessage('The copy is open. Some items in this version could not be read and are missing from it.'); return }
    onClose()
  }

  return (
    <div className="file-panel-backdrop export-dialog-backdrop" onPointerDown={(event) => { if (event.target === event.currentTarget && !busyId) onClose() }}>
      <section className="file-panel export-dialog versions-dialog" role="dialog" aria-modal="true" aria-label="Versions" aria-busy={busyId !== null}>
        <header className="file-panel-header">
          <strong className="export-dialog-title">Versions</strong>
          <button type="button" className="file-panel-close" aria-label="Close" onClick={onClose}>×</button>
        </header>
        {versions === null && <p className="file-panel-hint">Loading…</p>}
        {versions !== null && versions.length === 0 && <p className="file-panel-hint versions-empty">No versions yet on this device. Versions are kept in this browser only.</p>}
        {versions !== null && versions.length > 0 && (
          <>
            <ul className="versions-list">
              {versions.map((version) => (
                <li key={version.id} className="versions-row">
                  <span className="versions-text">
                    <strong>{versionStamp(version.savedAt)}</strong>
                    <span className="versions-detail">{REASON_LABELS[version.reason]} · {plural(version.pageCount, 'page')} · {plural(version.itemCount, 'item')} · {formatVersionSize(version.bytes)}</span>
                  </span>
                  <button type="button" className="versions-open" disabled={busyId !== null || done} onClick={() => void open(version)}>{busyId === version.id ? 'Opening…' : 'Open as a copy'}</button>
                </li>
              ))}
            </ul>
            <p className="file-panel-hint">Opening a version makes a new diagram next to this one. This diagram is not changed. Versions are kept in this browser only.</p>
          </>
        )}
        {message && <p className="file-panel-hint versions-message" role="status">{message}</p>}
      </section>
    </div>
  )
}
