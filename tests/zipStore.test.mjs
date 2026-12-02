import test from 'node:test'
import assert from 'node:assert/strict'
import { deflateRawSync } from 'node:zlib'
import { loadModule } from './helpers/loadModule.mjs'

const { writeZip, openZip, crc32, isSafeZipName, ZipError } = await loadModule('zipStore.ts')
const enc = new TextEncoder()
const dec = new TextDecoder()

test('crc32 matches the known value', () => {
  assert.equal(crc32(enc.encode('123456789')), 0xcbf43926)
})

test('round trip with nested and unicode names', async () => {
  const files = [
    { name: 'manifest.json', data: enc.encode('{"a":1}') },
    { name: 'diagrams/Système/日本語 ✏️.inkpad', data: enc.encode('héllo ✓') },
    { name: 'diagrams/empty.inkpad', data: new Uint8Array(0) },
  ]
  const zip = openZip(writeZip(files))
  assert.deepEqual(zip.entries.map((e) => e.name), files.map((f) => f.name))
  for (const file of files) assert.deepEqual([...(await zip.read(file.name))], [...file.data])
  assert.equal(await zip.readText('diagrams/Système/日本語 ✏️.inkpad'), 'héllo ✓')
  assert.equal(zip.has('nope'), false)
  await assert.rejects(() => zip.read('nope'), ZipError)
})

test('a flipped byte is caught by the CRC', async () => {
  const bytes = writeZip([{ name: 'a.txt', data: enc.encode('hello world') }])
  bytes[30 + 'a.txt'.length + 2] ^= 0xff
  await assert.rejects(() => openZip(bytes).read('a.txt'), /checksum/)
})

test('truncated and non-zip bytes are rejected', () => {
  const bytes = writeZip([{ name: 'a.txt', data: enc.encode('hello world') }])
  assert.throws(() => openZip(bytes.subarray(0, bytes.length - 10)), ZipError)
  assert.throws(() => openZip(bytes.subarray(0, 10)), ZipError)
  assert.throws(() => openZip(enc.encode('this is plainly not a zip file at all')), ZipError)
})

test('unsafe names are refused by writer and reader', () => {
  for (const name of ['../x', 'a/../../x', '/abs', 'C:/x', 'a\\b', 'a//b', './a']) {
    assert.equal(isSafeZipName(name), false, name)
    assert.throws(() => writeZip([{ name, data: new Uint8Array(1) }]), ZipError)
  }
  // build a hostile zip by patching a safe name in place (same length: "xx/a.txt" -> "../a.txt")
  const patched = new Uint8Array(writeZip([{ name: 'xx/a.txt', data: enc.encode('1') }]))
  const text = Buffer.from(patched).toString('latin1')
  for (let i = text.indexOf('xx/a.txt'); i !== -1; i = text.indexOf('xx/a.txt', i + 1)) { patched[i] = 46; patched[i + 1] = 46 }
  assert.throws(() => openZip(patched), /unsafe/)
})

test('repeated names are refused', () => {
  assert.throws(() => writeZip([{ name: 'a', data: new Uint8Array(1) }, { name: 'A', data: new Uint8Array(1) }]), ZipError)
})

// builds a zip with one DEFLATE entry (as other tools write them)
function deflateZip(name, text) {
  const data = enc.encode(text)
  const packed = deflateRawSync(data)
  const nameBytes = Buffer.from(enc.encode(name))
  const crc = crc32(data)
  const local = Buffer.alloc(30)
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8)
  local.writeUInt32LE(crc, 14); local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBytes.length, 26)
  const central = Buffer.alloc(46)
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x0800, 8); central.writeUInt16LE(8, 10)
  central.writeUInt32LE(crc, 16); central.writeUInt32LE(packed.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(nameBytes.length, 28)
  const body = Buffer.concat([local, nameBytes, packed])
  const dir = Buffer.concat([central, nameBytes])
  const endRec = Buffer.alloc(22)
  endRec.writeUInt32LE(0x06054b50, 0); endRec.writeUInt16LE(1, 8); endRec.writeUInt16LE(1, 10); endRec.writeUInt32LE(dir.length, 12); endRec.writeUInt32LE(body.length, 16)
  return new Uint8Array(Buffer.concat([body, dir, endRec]))
}

test('a DEFLATE entry is read and checked', async () => {
  const text = 'inkpad '.repeat(500)
  const zip = openZip(deflateZip('d/e.txt', text))
  assert.equal(await zip.readText('d/e.txt'), text)
})

test('a damaged DEFLATE entry fails clearly', async () => {
  const bytes = deflateZip('e.txt', 'inkpad '.repeat(500))
  bytes[40] ^= 0xff
  await assert.rejects(() => openZip(bytes).read('e.txt'), ZipError)
})
