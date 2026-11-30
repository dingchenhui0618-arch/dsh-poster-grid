import { strict as assert } from 'node:assert'
import { createRequire } from 'node:module'
import test from 'node:test'

const require = createRequire(import.meta.url)
const { crc32, zipStore } = require('../src/zip.cjs')

function text(value) {
  return new TextEncoder().encode(value)
}

function parseZip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let eocd = -1
  for (let index = bytes.length - 22; index >= 0; index -= 1) {
    if (view.getUint32(index, true) === 0x06054B50) {
      eocd = index
      break
    }
  }
  assert.notEqual(eocd, -1, 'end of central directory not found')
  const count = view.getUint16(eocd + 10, true)
  const centralSize = view.getUint32(eocd + 12, true)
  const centralOffset = view.getUint32(eocd + 16, true)
  assert.equal(centralOffset + centralSize, eocd)

  const decoder = new TextDecoder('utf-8')
  const entries = []
  let cursor = centralOffset
  for (let index = 0; index < count; index += 1) {
    assert.equal(view.getUint32(cursor, true), 0x02014B50, 'central signature')
    const flags = view.getUint16(cursor + 8, true)
    const method = view.getUint16(cursor + 10, true)
    const time = view.getUint16(cursor + 12, true)
    const date = view.getUint16(cursor + 14, true)
    const crc = view.getUint32(cursor + 16, true)
    const compressedSize = view.getUint32(cursor + 20, true)
    const uncompressedSize = view.getUint32(cursor + 24, true)
    const nameLength = view.getUint16(cursor + 28, true)
    const extraLength = view.getUint16(cursor + 30, true)
    const commentLength = view.getUint16(cursor + 32, true)
    const localOffset = view.getUint32(cursor + 42, true)
    const name = decoder.decode(bytes.slice(cursor + 46, cursor + 46 + nameLength))

    assert.equal(view.getUint32(localOffset, true), 0x04034B50, 'local signature')
    const localNameLength = view.getUint16(localOffset + 26, true)
    const localExtraLength = view.getUint16(localOffset + 28, true)
    const localName = decoder.decode(bytes.slice(localOffset + 30, localOffset + 30 + localNameLength))
    assert.equal(localName, name)
    const dataStart = localOffset + 30 + localNameLength + localExtraLength
    const data = bytes.slice(dataStart, dataStart + uncompressedSize)

    entries.push({
      name: name,
      flags: flags,
      method: method,
      time: time,
      date: date,
      crc: crc,
      compressedSize: compressedSize,
      uncompressedSize: uncompressedSize,
      data: data,
    })
    cursor += 46 + nameLength + extraLength + commentLength
  }
  return { count: count, entries: entries, centralSize: centralSize }
}

test('crc32 matches the canonical vector', () => {
  assert.equal(crc32(text('123456789')), 0xCBF43926)
  assert.equal(crc32(text('')), 0)
  assert.equal(crc32(new Uint8Array([0, 1, 2, 3])), crc32(new Uint8Array([0, 1, 2, 3]).buffer))
})

test('an empty archive is a valid 22-byte end record', () => {
  const bytes = zipStore([])
  assert.equal(bytes.length, 22)
  const parsed = parseZip(bytes)
  assert.equal(parsed.count, 0)
  assert.equal(parsed.entries.length, 0)
})

test('store-only entries carry names, sizes, CRC and payload', () => {
  const date = new Date(2026, 10, 30, 12, 34, 56)
  const first = text('first png payload')
  const second = text('second png payload, a little longer')
  const bytes = zipStore([
    { name: 'poster-grid-1080.png', data: first, date: date },
    { name: 'poster-grid-2048.png', data: second, date: date },
  ], { date: date })
  const parsed = parseZip(bytes)
  assert.equal(parsed.count, 2)
  assert.deepEqual(parsed.entries.map((entry) => entry.name), ['poster-grid-1080.png', 'poster-grid-2048.png'])
  assert.equal(parsed.entries[0].flags, 0x0800)
  assert.equal(parsed.entries[0].method, 0)
  assert.equal(parsed.entries[0].crc, crc32(first))
  assert.equal(parsed.entries[0].uncompressedSize, first.length)
  assert.equal(parsed.entries[0].compressedSize, first.length)
  assert.deepEqual(parsed.entries[0].data, first)
  assert.deepEqual(parsed.entries[1].data, second)
  assert.notEqual(parsed.entries[0].date, 0)
  assert.notEqual(parsed.entries[0].time, 0)
})

test('entry data accepts ArrayBuffer and typed-array views', () => {
  const raw = new Uint8Array([9, 8, 7, 6])
  const bytes = zipStore([
    { name: 'a.bin', data: raw.buffer },
    { name: 'b.bin', data: raw.subarray(1, 3) },
  ], { date: new Date(2026, 0, 2) })
  const parsed = parseZip(bytes)
  assert.deepEqual(parsed.entries[0].data, raw)
  assert.deepEqual(parsed.entries[1].data, new Uint8Array([8, 7]))
})

test('non-ASCII names are UTF-8 and flagged as such', () => {
  const bytes = zipStore([
    { name: '拼版/第 01 张.png', data: text('png'), date: new Date(2026, 0, 2) },
  ], { date: new Date(2026, 0, 2) })
  const parsed = parseZip(bytes)
  assert.equal(parsed.entries[0].name, '拼版/第 01 张.png')
  assert.equal(parsed.entries[0].flags, 0x0800)
})

test('duplicate names are rejected instead of producing an ambiguous archive', () => {
  assert.throws(() => zipStore([
    { name: 'same.png', data: text('a') },
    { name: 'same.png', data: text('b') },
  ]), /duplicate/)
})

test('malformed file entries are rejected', () => {
  assert.throws(() => zipStore([{ name: '', data: text('x') }]), /non-empty name/)
  assert.throws(() => zipStore([{ name: 'x.png', data: 'not bytes' }]), /Uint8Array/)
  assert.throws(() => zipStore([{ name: 'x.png', data: text('x'), date: new Date('nope') }]), /invalid/)
  assert.throws(() => zipStore('nope'), /array/)
})

test('fixed dates make the archive deterministic', () => {
  const date = new Date(2026, 10, 30, 12, 34, 56)
  const files = [
    { name: 'one.png', data: text('one'), date: date },
    { name: 'two.png', data: text('two'), date: date },
  ]
  assert.deepEqual(zipStore(files, { date: date }), zipStore(files, { date: date }))
})

test('empty files and nested paths are preserved', () => {
  const bytes = zipStore([
    { name: 'nested/empty.txt', data: new Uint8Array(0) },
    { name: 'nested/payload.bin', data: new Uint8Array(1024).fill(7) },
  ], { date: new Date(2026, 5, 1) })
  const parsed = parseZip(bytes)
  assert.equal(parsed.entries[0].uncompressedSize, 0)
  assert.equal(parsed.entries[1].data.length, 1024)
  assert.equal(parsed.entries[1].data[1023], 7)
})
