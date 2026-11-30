// Minimal store-only ZIP writer.
//
// The browser already has the PNG bytes; re-compressing them would spend CPU
// for a few percent at most, and a deflate implementation would be the largest
// file in the plugin. Store-only ZIP is a documented PKZIP subset, opens in
// every mainstream extractor, and keeps the export path dependency-free.
//
// This module is inlined into lib/client.js by scripts/build.mjs and is also
// imported directly by test/zip.test.mjs.

'use strict'

const CRC_TABLE = (function () {
  const table = new Uint32Array(256)
  for (let index = 0; index < 256; index += 1) {
    let value = index
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) ? (0xEDB88320 ^ (value >>> 1)) : (value >>> 1)
    }
    table[index] = value >>> 0
  }
  return table
})()

function toBytes(value) {
  if (value instanceof Uint8Array) return value
  if (value instanceof ArrayBuffer) return new Uint8Array(value)
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
  throw new TypeError('data must be a Uint8Array, ArrayBuffer or typed array')
}

function crc32(value) {
  const bytes = toBytes(value)
  let crc = 0xFFFFFFFF
  for (let index = 0; index < bytes.length; index += 1) {
    crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[index]) & 0xFF]
  }
  return (crc ^ 0xFFFFFFFF) >>> 0
}

function dosDateTime(value) {
  const date = value instanceof Date ? value : new Date(value === undefined ? Date.now() : value)
  if (Number.isNaN(date.getTime())) throw new TypeError('date is invalid')
  const year = Math.max(1980, date.getFullYear())
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2)
  return { date: dosDate & 0xFFFF, time: dosTime & 0xFFFF }
}

function zipStore(files, options) {
  if (!Array.isArray(files)) throw new TypeError('files must be an array')
  if (files.length > 0xFFFF) throw new RangeError('ZIP64 is not supported; at most 65535 files')
  const settings = options || {}
  const fallbackDate = settings.date === undefined ? new Date() : settings.date
  const encoder = new TextEncoder()
  const seen = new Set()
  const entries = []
  let localSize = 0

  for (const file of files) {
    if (file === null || typeof file !== 'object') throw new TypeError('each file must be an object')
    if (typeof file.name !== 'string' || file.name.length === 0) {
      throw new TypeError('each file needs a non-empty name')
    }
    if (seen.has(file.name)) throw new Error('duplicate ZIP entry: ' + file.name)
    seen.add(file.name)
    const name = encoder.encode(file.name)
    if (name.length > 0xFFFF) throw new RangeError('ZIP entry name is too long')
    const data = toBytes(file.data)
    const stamp = dosDateTime(file.date === undefined ? fallbackDate : file.date)
    const entry = {
      name: name,
      data: data,
      crc: crc32(data),
      date: stamp.date,
      time: stamp.time,
      offset: localSize,
    }
    localSize += 30 + name.length + data.length
    if (localSize > 0xFFFFFFFF) throw new RangeError('ZIP64 is not supported; archive exceeds 4 GiB')
    entries.push(entry)
  }

  let centralSize = 0
  for (const entry of entries) {
    centralSize += 46 + entry.name.length
    if (centralSize > 0xFFFFFFFF) throw new RangeError('ZIP64 is not supported; central directory exceeds 4 GiB')
  }

  const total = localSize + centralSize + 22
  const output = new Uint8Array(total)
  const view = new DataView(output.buffer)
  let cursor = 0

  for (const entry of entries) {
    view.setUint32(cursor, 0x04034B50, true)
    view.setUint16(cursor + 4, 20, true)
    view.setUint16(cursor + 6, 0x0800, true)
    view.setUint16(cursor + 8, 0, true)
    view.setUint16(cursor + 10, entry.time, true)
    view.setUint16(cursor + 12, entry.date, true)
    view.setUint32(cursor + 14, entry.crc, true)
    view.setUint32(cursor + 18, entry.data.length, true)
    view.setUint32(cursor + 22, entry.data.length, true)
    view.setUint16(cursor + 26, entry.name.length, true)
    view.setUint16(cursor + 28, 0, true)
    output.set(entry.name, cursor + 30)
    output.set(entry.data, cursor + 30 + entry.name.length)
    cursor += 30 + entry.name.length + entry.data.length
  }

  const centralOffset = cursor
  for (const entry of entries) {
    view.setUint32(cursor, 0x02014B50, true)
    view.setUint16(cursor + 4, 20, true)
    view.setUint16(cursor + 6, 20, true)
    view.setUint16(cursor + 8, 0x0800, true)
    view.setUint16(cursor + 10, 0, true)
    view.setUint16(cursor + 12, entry.time, true)
    view.setUint16(cursor + 14, entry.date, true)
    view.setUint32(cursor + 16, entry.crc, true)
    view.setUint32(cursor + 20, entry.data.length, true)
    view.setUint32(cursor + 24, entry.data.length, true)
    view.setUint16(cursor + 28, entry.name.length, true)
    view.setUint16(cursor + 30, 0, true)
    view.setUint16(cursor + 32, 0, true)
    view.setUint16(cursor + 34, 0, true)
    view.setUint16(cursor + 36, 0, true)
    view.setUint32(cursor + 38, 0, true)
    view.setUint32(cursor + 42, entry.offset, true)
    output.set(entry.name, cursor + 46)
    cursor += 46 + entry.name.length
  }

  view.setUint32(cursor, 0x06054B50, true)
  view.setUint16(cursor + 4, 0, true)
  view.setUint16(cursor + 6, 0, true)
  view.setUint16(cursor + 8, entries.length, true)
  view.setUint16(cursor + 10, entries.length, true)
  view.setUint32(cursor + 12, centralSize, true)
  view.setUint32(cursor + 16, centralOffset, true)
  view.setUint16(cursor + 20, 0, true)

  return output
}

module.exports = {
  crc32: crc32,
  zipStore: zipStore,
}
