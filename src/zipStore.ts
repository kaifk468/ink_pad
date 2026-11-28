/**
 * A small, dependency-free zip writer and reader for library backups.
 *
 * Writer: STORE only (no compression, so a backup is easy to check and cannot be damaged by a compressor), UTF-8 names,
 * CRC32 per entry, no zip64 (refuses anything over 4 GB or 65535 entries).
 * Reader: parses the central directory; reads STORE entries, and DEFLATE entries through DecompressionStream('deflate-raw')
 * when the browser has it. Refuses names that could escape a folder (`..`, absolute paths, drive letters, backslashes) and
 * verifies the CRC32 of every entry it hands out.
 */

export class ZipError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ZipError'
  }
}

const MAX_ZIP_BYTES = 0xffffffff
export const ZIP_MAX_ENTRIES = 0xffff
const MAX_ENTRIES = ZIP_MAX_ENTRIES
/** Largest single entry the reader will inflate or copy (guards against a hostile file that claims a huge size). */
const MAX_ENTRY_BYTES = 512 * 1024 * 1024

let crcTable: Uint32Array | null = null
function table(): Uint32Array {
  if (crcTable) return crcTable
  const result = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    result[n] = c >>> 0
  }
  crcTable = result
  return result
}

export function crc32(data: Uint8Array): number {
  const t = table()
  let crc = 0xffffffff
  for (let i = 0; i < data.length; i += 1) crc = t[(crc ^ data[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: false })

/** A zip path is safe when it is relative, uses `/`, and has no empty, `.` or `..` parts. */
export function isSafeZipName(name: string): boolean {
  if (!name || name.includes('\\') || name.includes('\u0000') || name.startsWith('/') || /^[A-Za-z]:/.test(name)) return false
  const parts = name.endsWith('/') ? name.slice(0, -1).split('/') : name.split('/')
  return parts.every((part) => part !== '' && part !== '.' && part !== '..')
}

function dosDateTime(date: Date): { time: number; day: number } {
  const year = Math.min(2107, Math.max(1980, date.getFullYear()))
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    day: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  }
}

export type ZipFile = { name: string; data: Uint8Array }

/** Builds a zip (STORE). Throws ZipError for an unsafe or repeated name, too many entries or more than 4 GB. */
export function writeZip(files: ReadonlyArray<ZipFile>, date: Date = new Date()): Uint8Array {
  if (files.length > MAX_ENTRIES) throw new ZipError('Too many files for a zip.')
  const { time, day } = dosDateTime(date)
  const seen = new Set<string>()
  const prepared = files.map((file) => {
    if (!isSafeZipName(file.name)) throw new ZipError(`Unsafe file name: ${file.name}`)
    const key = file.name.toLowerCase()
    if (seen.has(key)) throw new ZipError(`Repeated file name: ${file.name}`)
    seen.add(key)
    return { name: encoder.encode(file.name), data: file.data, crc: crc32(file.data) }
  })
  let total = 22
  for (const entry of prepared) total += 30 + entry.name.length + entry.data.length + 46 + entry.name.length
  if (total > MAX_ZIP_BYTES) throw new ZipError('The backup is larger than 4 GB, which this format cannot hold.')

  const out = new Uint8Array(total)
  const view = new DataView(out.buffer)
  let pos = 0
  const offsets: number[] = []
  for (const entry of prepared) {
    offsets.push(pos)
    view.setUint32(pos, 0x04034b50, true)
    view.setUint16(pos + 4, 20, true)
    view.setUint16(pos + 6, 0x0800, true) // UTF-8 names
    view.setUint16(pos + 8, 0, true) // STORE
    view.setUint16(pos + 10, time, true)
    view.setUint16(pos + 12, day, true)
    view.setUint32(pos + 14, entry.crc, true)
    view.setUint32(pos + 18, entry.data.length, true)
    view.setUint32(pos + 22, entry.data.length, true)
    view.setUint16(pos + 26, entry.name.length, true)
    view.setUint16(pos + 28, 0, true)
    out.set(entry.name, pos + 30)
    pos += 30 + entry.name.length
    out.set(entry.data, pos)
    pos += entry.data.length
  }
  const centralStart = pos
  prepared.forEach((entry, index) => {
    view.setUint32(pos, 0x02014b50, true)
    view.setUint16(pos + 4, 20, true)
    view.setUint16(pos + 6, 20, true)
    view.setUint16(pos + 8, 0x0800, true)
    view.setUint16(pos + 10, 0, true)
    view.setUint16(pos + 12, time, true)
    view.setUint16(pos + 14, day, true)
    view.setUint32(pos + 16, entry.crc, true)
    view.setUint32(pos + 20, entry.data.length, true)
    view.setUint32(pos + 24, entry.data.length, true)
    view.setUint16(pos + 28, entry.name.length, true)
    view.setUint16(pos + 30, 0, true)
    view.setUint16(pos + 32, 0, true)
    view.setUint16(pos + 34, 0, true)
    view.setUint16(pos + 36, 0, true)
    view.setUint32(pos + 38, 0, true)
    view.setUint32(pos + 42, offsets[index], true)
    out.set(entry.name, pos + 46)
    pos += 46 + entry.name.length
  })
  const centralSize = pos - centralStart
  view.setUint32(pos, 0x06054b50, true)
  view.setUint16(pos + 4, 0, true)
  view.setUint16(pos + 6, 0, true)
  view.setUint16(pos + 8, prepared.length, true)
  view.setUint16(pos + 10, prepared.length, true)
  view.setUint32(pos + 12, centralSize, true)
  view.setUint32(pos + 16, centralStart, true)
  view.setUint16(pos + 20, 0, true)
  return out
}

export type ZipEntryInfo = { name: string; size: number; compressedSize: number; method: number; crc: number; offset: number }
export type OpenedZip = {
  entries: ZipEntryInfo[]
  has(name: string): boolean
  /** The entry's bytes, with its CRC32 checked. Throws ZipError when it is missing, damaged or cannot be unpacked. */
  read(name: string): Promise<Uint8Array>
  readText(name: string): Promise<string>
}

/** Parses a zip's directory. Throws ZipError when the bytes are not a readable zip or hold an unsafe name. */
export function openZip(bytes: Uint8Array): OpenedZip {
  if (bytes.length < 22) throw new ZipError('This is not a zip file (too short).')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let end = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 0xffff); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) { end = i; break }
  }
  if (end < 0) throw new ZipError('This is not a zip file, or it is cut off (no end record).')
  const count = view.getUint16(end + 10, true)
  const centralSize = view.getUint32(end + 12, true)
  const centralStart = view.getUint32(end + 16, true)
  if (count === 0xffff || centralSize === 0xffffffff || centralStart === 0xffffffff) throw new ZipError('Zip64 files are not supported.')
  if (centralStart + centralSize > end) throw new ZipError('The zip directory is damaged (it is cut off).')

  const entries: ZipEntryInfo[] = []
  const names = new Set<string>()
  let pos = centralStart
  for (let n = 0; n < count; n += 1) {
    if (pos + 46 > end || view.getUint32(pos, true) !== 0x02014b50) throw new ZipError('The zip directory is damaged.')
    const flags = view.getUint16(pos + 8, true)
    const method = view.getUint16(pos + 10, true)
    const crc = view.getUint32(pos + 16, true)
    const compressedSize = view.getUint32(pos + 20, true)
    const size = view.getUint32(pos + 24, true)
    const nameLength = view.getUint16(pos + 28, true)
    const extraLength = view.getUint16(pos + 30, true)
    const commentLength = view.getUint16(pos + 32, true)
    const offset = view.getUint32(pos + 42, true)
    if (pos + 46 + nameLength + extraLength + commentLength > end) throw new ZipError('The zip directory is damaged.')
    if (flags & 1) throw new ZipError('Encrypted zip files are not supported.')
    const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLength))
    if (!isSafeZipName(name)) throw new ZipError(`The zip holds an unsafe file name (${name}); it was not opened.`)
    const key = name.toLowerCase()
    if (names.has(key)) throw new ZipError(`The zip holds the same file name twice (${name}).`)
    names.add(key)
    if (compressedSize === 0xffffffff || size === 0xffffffff || offset === 0xffffffff) throw new ZipError('Zip64 files are not supported.')
    entries.push({ name, size, compressedSize, method, crc, offset })
    pos += 46 + nameLength + extraLength + commentLength
  }

  const byName = new Map(entries.map((entry) => [entry.name, entry]))
  const read = async (name: string): Promise<Uint8Array> => {
    const entry = byName.get(name)
    if (!entry) throw new ZipError(`${name} is not in the zip.`)
    if (entry.name.endsWith('/')) return new Uint8Array(0)
    if (entry.size > MAX_ENTRY_BYTES) throw new ZipError(`${name} is too large to read.`)
    const at = entry.offset
    if (at + 30 > bytes.length || view.getUint32(at, true) !== 0x04034b50) throw new ZipError(`${name} is damaged (bad header).`)
    const start = at + 30 + view.getUint16(at + 26, true) + view.getUint16(at + 28, true)
    if (start + entry.compressedSize > centralStart) throw new ZipError(`${name} is damaged (cut off).`)
    const raw = bytes.subarray(start, start + entry.compressedSize)
    let data: Uint8Array
    if (entry.method === 0) {
      if (entry.compressedSize !== entry.size) throw new ZipError(`${name} is damaged (size mismatch).`)
      data = raw
    } else if (entry.method === 8) {
      data = await inflateRaw(raw, entry.size, name)
    } else {
      throw new ZipError(`${name} uses a compression method (${entry.method}) this reader does not support.`)
    }
    if (data.length !== entry.size) throw new ZipError(`${name} is damaged (size mismatch).`)
    if (crc32(data) !== entry.crc) throw new ZipError(`${name} is damaged (checksum mismatch).`)
    return data
  }
  return {
    entries,
    has: (name) => byName.has(name),
    read,
    readText: async (name) => decoder.decode(await read(name)),
  }
}

async function inflateRaw(raw: Uint8Array, expectedSize: number, name: string): Promise<Uint8Array> {
  const Stream = (globalThis as unknown as { DecompressionStream?: new (format: string) => { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> } }).DecompressionStream
  if (!Stream) throw new ZipError(`${name} is compressed and this browser cannot unpack it (no DecompressionStream). Use a newer browser.`)
  try {
    const stream = new Stream('deflate-raw')
    const writer = stream.writable.getWriter()
    void writer.write(raw).then(() => writer.close()).catch(() => undefined)
    const reader = stream.readable.getReader()
    const chunks: Uint8Array[] = []
    let total = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.length
      if (total > Math.max(expectedSize, 0) || total > MAX_ENTRY_BYTES) throw new ZipError(`${name} is damaged (larger than it says).`)
      chunks.push(value)
    }
    const out = new Uint8Array(total)
    let at = 0
    for (const chunk of chunks) { out.set(chunk, at); at += chunk.length }
    return out
  } catch (error) {
    if (error instanceof ZipError) throw error
    throw new ZipError(`${name} could not be unpacked (damaged).`)
  }
}
