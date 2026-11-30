/* dsh-poster-grid client bundle — generated from src/client.cjs */
window.__ModuleLoader__.load({
  id: "dsh-poster-grid",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
// Client half of dsh-poster-grid: the 拼版 Tab in the conversation view.
//
// Must stay CommonJS — the build wraps this in window.__ModuleLoader__.load()
// and React is supplied by the harness (esbuild marks it external).
//
// The host computes every rectangle; this file paints them and builds the ZIP.
// Image pixels never leave the browser: the plan request carries width/height
// only, and the export path never calls the host again.

const React = require('react')
const h = React.createElement
const { useState, useEffect, useRef } = React
const CSS = ".pg-root{--pg-space-1:4px;--pg-space-2:8px;--pg-space-3:12px;--pg-space-4:16px;--pg-space-6:24px;--pg-space-8:32px;--pg-surface:color-mix(in srgb,currentColor 3%,transparent);--pg-surface-strong:color-mix(in srgb,currentColor 6%,transparent);--pg-border:color-mix(in srgb,currentColor 12%,transparent);--pg-border-strong:color-mix(in srgb,currentColor 20%,transparent);--pg-muted:color-mix(in srgb,currentColor 55%,transparent);--pg-accent:#D8FF4A;--pg-accent-ink:#10130C;--pg-danger:#FF6B6B;--pg-radius:12px;--pg-radius-sm:8px;--pg-radius-xs:4px;display:flex;flex-direction:column;gap:var(--pg-space-6);padding:var(--pg-space-6);min-height:100%;color:inherit;font-family:\"Geist\",\"Inter\",\"Noto Sans SC\",\"PingFang SC\",\"Microsoft YaHei\",sans-serif;font-size:14px;line-height:1.5}.pg-root *{box-sizing:border-box}.pg-root :focus-visible{outline:2px solid var(--pg-accent);outline-offset:2px}.pg-head{display:flex;align-items:flex-start;justify-content:space-between;gap:var(--pg-space-4);flex-wrap:wrap}.pg-head-main{min-width:0}.pg-eyebrow{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--pg-muted)}.pg-title{margin:var(--pg-space-1) 0 0;font-size:24px;font-weight:500;letter-spacing:-.015em;line-height:1.15}.pg-sub{margin:var(--pg-space-2) 0 0;max-width:64ch;color:var(--pg-muted);font-size:13px}.pg-head-meta{display:flex;align-items:center;gap:var(--pg-space-2);flex-wrap:wrap}.pg-local{display:inline-flex;align-items:center;gap:var(--pg-space-1);border:1px solid var(--pg-border);border-radius:999px;padding:var(--pg-space-1) var(--pg-space-3);font-size:11px;color:var(--pg-muted)}.pg-count{font-family:\"Geist Mono\",\"JetBrains Mono\",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:var(--pg-muted);font-variant-numeric:tabular-nums}.pg-workspace{display:grid;grid-template-columns:minmax(0,1fr) 460px;gap:var(--pg-space-6);align-items:start}.pg-main{display:flex;flex-direction:column;gap:var(--pg-space-6);min-width:0}.pg-drop{position:relative;display:flex;align-items:center;gap:var(--pg-space-4);padding:var(--pg-space-4);border:1px dashed var(--pg-border-strong);border-radius:var(--pg-radius);background:var(--pg-surface);cursor:pointer;transition:border-color .15s ease,background .15s ease}.pg-drop:hover,.pg-drop-active{border-color:var(--pg-accent);background:color-mix(in srgb,var(--pg-accent) 7%,transparent)}.pg-drop-icon{flex:none;width:40px;height:40px;display:grid;place-items:center;border-radius:var(--pg-radius-sm);background:var(--pg-surface-strong);color:color-mix(in srgb,var(--pg-accent) 65%,currentColor)}.pg-drop-copy{display:flex;flex-direction:column;gap:var(--pg-space-1);min-width:0}.pg-drop-copy b{font-size:14px;font-weight:500}.pg-drop-copy span{font-size:12px;color:var(--pg-muted)}.pg-drop-cta{margin-left:auto;font-size:12px;color:color-mix(in srgb,var(--pg-accent) 55%,currentColor);white-space:nowrap}.pg-file{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}.pg-thumbs-wrap{display:flex;flex-direction:column;gap:var(--pg-space-3)}.pg-thumbs-head{display:flex;align-items:flex-end;justify-content:space-between;gap:var(--pg-space-4)}.pg-thumbs-head h3{margin:0;font-size:12px;font-weight:500}.pg-thumbs-head span{display:block;margin-top:var(--pg-space-1);font-size:11px;color:var(--pg-muted)}.pg-text-btn{border:0;background:transparent;color:var(--pg-muted);font:inherit;font-size:12px;cursor:pointer;padding:var(--pg-space-1) 0;border-bottom:1px solid transparent}.pg-text-btn:hover{color:inherit;border-bottom-color:var(--pg-border-strong)}.pg-thumbs{display:flex;flex-wrap:wrap;gap:var(--pg-space-2);padding-bottom:var(--pg-space-1)}.pg-thumb{flex:none;width:132px;border:1px solid var(--pg-border);border-radius:var(--pg-radius-sm);overflow:hidden;background:var(--pg-surface)}.pg-thumb-frame{position:relative;aspect-ratio:4/5;background:#0A0A0B}.pg-thumb-frame img{display:block;width:100%;height:100%;object-fit:cover}.pg-thumb-index{position:absolute;left:var(--pg-space-2);top:var(--pg-space-2);padding:var(--pg-space-1) var(--pg-space-2);border-radius:999px;background:var(--pg-accent);color:var(--pg-accent-ink);font-family:\"Geist Mono\",\"JetBrains Mono\",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;line-height:1}.pg-thumb-meta{display:flex;flex-direction:column;gap:var(--pg-space-1);padding:var(--pg-space-2)}.pg-thumb-name{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pg-thumb-dims{font-size:11px;color:var(--pg-muted);font-variant-numeric:tabular-nums}.pg-thumb-actions{display:flex;border-top:1px solid var(--pg-border)}.pg-icon-btn{flex:1;height:32px;border:0;border-right:1px solid var(--pg-border);background:transparent;color:inherit;display:grid;place-items:center;cursor:pointer}.pg-icon-btn:last-child{border-right:0}.pg-icon-btn:hover:not(:disabled){background:var(--pg-surface-strong)}.pg-icon-btn:disabled{opacity:.3;cursor:default}.pg-icon-danger:hover:not(:disabled){color:var(--pg-danger)}.pg-controls{display:flex;flex-direction:column;gap:var(--pg-space-4)}.pg-section{border:1px solid var(--pg-border);border-radius:var(--pg-radius);padding:var(--pg-space-4);background:var(--pg-surface)}.pg-section-head{display:flex;align-items:baseline;justify-content:space-between;gap:var(--pg-space-4)}.pg-section-head h3{margin:0;font-size:12px;font-weight:500}.pg-section-head span{font-size:11px;color:var(--pg-muted);text-align:right}.pg-section-body{display:flex;flex-direction:column;gap:var(--pg-space-3);margin-top:var(--pg-space-3)}.pg-seg{display:grid;grid-template-columns:1fr 1fr;gap:var(--pg-space-1);padding:var(--pg-space-1);border:1px solid var(--pg-border);border-radius:var(--pg-radius-sm);background:color-mix(in srgb,currentColor 2%,transparent)}.pg-seg-btn{display:flex;align-items:center;gap:var(--pg-space-2);padding:var(--pg-space-2) var(--pg-space-3);border:0;border-radius:var(--pg-radius-xs);background:transparent;color:inherit;font:inherit;font-size:12px;text-align:left;cursor:pointer}.pg-seg-btn b{display:block;font-weight:500}.pg-seg-btn small{display:block;margin-top:var(--pg-space-1);font-size:11px;color:var(--pg-muted)}.pg-seg-btn.is-active{background:var(--pg-surface-strong);box-shadow:inset 0 0 0 1px var(--pg-border-strong)}.pg-chips{display:flex;flex-wrap:wrap;gap:var(--pg-space-2)}.pg-chip{border:1px solid var(--pg-border);background:transparent;color:inherit;font:inherit;font-size:12px;padding:var(--pg-space-1) var(--pg-space-3);border-radius:999px;cursor:pointer;transition:background .15s ease,color .15s ease,border-color .15s ease}.pg-chip:hover{border-color:var(--pg-border-strong)}.pg-chip.is-active{background:var(--pg-accent);color:var(--pg-accent-ink);border-color:var(--pg-accent)}.pg-positions{display:grid;grid-template-columns:1fr 1fr;gap:var(--pg-space-2)}.pg-positions .pg-chip{text-align:center}.pg-range{display:flex;flex-direction:column;gap:var(--pg-space-2)}.pg-range-head{display:flex;align-items:baseline;justify-content:space-between;gap:var(--pg-space-4);font-size:12px}.pg-range-head b{font-weight:500;font-variant-numeric:tabular-nums;color:var(--pg-muted)}.pg-range input[type=range]{width:100%;accent-color:var(--pg-accent)}.pg-inline-fields{display:grid;grid-template-columns:1fr 1fr;gap:var(--pg-space-2)}.pg-field{display:flex;flex-direction:column;gap:var(--pg-space-1)}.pg-field span{font-size:11px;color:var(--pg-muted)}.pg-field input,.pg-field select{width:100%;background:transparent;color:inherit;border:1px solid var(--pg-border);border-radius:var(--pg-radius-xs);padding:var(--pg-space-1) var(--pg-space-2);font:inherit;font-size:12px}.pg-toggle{display:flex;align-items:center;gap:var(--pg-space-3);border:0;background:transparent;color:inherit;font:inherit;font-size:12px;padding:0;cursor:pointer}.pg-toggle-track{position:relative;flex:none;width:32px;height:18px;border-radius:999px;border:1px solid var(--pg-border-strong);background:transparent;transition:background .15s ease,border-color .15s ease}.pg-toggle-thumb{position:absolute;left:2px;top:2px;width:12px;height:12px;border-radius:50%;background:currentColor;opacity:.45;transition:transform .15s ease,background .15s ease,opacity .15s ease}.pg-toggle.is-on .pg-toggle-track{background:var(--pg-accent);border-color:var(--pg-accent)}.pg-toggle.is-on .pg-toggle-thumb{transform:translateX(14px);background:var(--pg-accent-ink);opacity:1}.pg-swatches{display:flex;align-items:center;flex-wrap:wrap;gap:var(--pg-space-2)}.pg-swatch{width:32px;height:32px;border-radius:var(--pg-radius-sm);border:2px solid transparent;box-shadow:inset 0 0 0 1px var(--pg-border-strong);cursor:pointer;padding:0}.pg-swatch.is-round{width:24px;height:24px;border-radius:50%}.pg-swatch.is-active{border-color:currentColor}.pg-color-field{display:inline-flex;align-items:center;gap:var(--pg-space-2);margin-left:var(--pg-space-2);font-size:11px;color:var(--pg-muted)}.pg-color-field input[type=color]{width:32px;height:32px;padding:0;border:1px solid var(--pg-border);border-radius:var(--pg-radius-sm);background:transparent;cursor:pointer}.pg-sizes{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--pg-space-2)}.pg-size{display:flex;align-items:center;gap:var(--pg-space-2);padding:var(--pg-space-2);border:1px solid var(--pg-border);border-radius:var(--pg-radius-sm);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}.pg-size b{display:block;font-size:12px;font-weight:500}.pg-size small{display:block;margin-top:var(--pg-space-1);font-size:11px;color:var(--pg-muted);font-variant-numeric:tabular-nums}.pg-size-box{flex:none;width:16px;height:16px;display:grid;place-items:center;border:1px solid var(--pg-border-strong);border-radius:var(--pg-radius-xs);color:var(--pg-accent-ink)}.pg-size.is-active{border-color:var(--pg-accent);background:color-mix(in srgb,var(--pg-accent) 8%,transparent)}.pg-size.is-active .pg-size-box{background:var(--pg-accent);border-color:var(--pg-accent)}.pg-preview{position:sticky;top:var(--pg-space-4);display:flex;flex-direction:column;gap:var(--pg-space-3);border:1px solid var(--pg-border);border-radius:var(--pg-radius);background:var(--pg-surface);padding:var(--pg-space-4)}.pg-preview-head{display:flex;align-items:flex-start;justify-content:space-between;gap:var(--pg-space-4)}.pg-preview-head h2{margin:0;font-size:12px;font-weight:500}.pg-preview-head p{margin:var(--pg-space-1) 0 0;font-size:11px;color:var(--pg-muted);max-width:34ch}.pg-preview-tag{flex:none;font-family:\"Geist Mono\",\"JetBrains Mono\",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:var(--pg-muted);border:1px solid var(--pg-border);border-radius:999px;padding:var(--pg-space-1) var(--pg-space-2)}.pg-preview-stage{display:grid;place-items:center;min-height:240px;padding:var(--pg-space-4);border-radius:var(--pg-radius-sm);background:color-mix(in srgb,currentColor 4%,transparent)}.pg-canvas{display:block;max-width:100%;max-height:62vh;width:auto;height:auto;border-radius:var(--pg-radius-xs);box-shadow:0 8px 32px color-mix(in srgb,#000 35%,transparent)}.pg-empty{display:flex;flex-direction:column;align-items:center;gap:var(--pg-space-2);width:100%;padding:var(--pg-space-8) var(--pg-space-4);border:1px dashed var(--pg-border-strong);border-radius:var(--pg-radius-sm);color:var(--pg-muted);text-align:center}.pg-empty b{font-size:13px;font-weight:500;color:inherit}.pg-empty span{font-size:11px}.pg-alert,.pg-notice{display:flex;align-items:flex-start;gap:var(--pg-space-2);padding:var(--pg-space-2) var(--pg-space-3);border-radius:var(--pg-radius-sm);font-size:12px}.pg-alert{border:1px solid color-mix(in srgb,var(--pg-danger) 50%,transparent);background:color-mix(in srgb,var(--pg-danger) 8%,transparent);color:color-mix(in srgb,var(--pg-danger) 70%,currentColor)}.pg-notice{border:1px solid color-mix(in srgb,#5FD48A 45%,transparent);background:color-mix(in srgb,#5FD48A 8%,transparent);color:color-mix(in srgb,#5FD48A 65%,currentColor)}.pg-preview-foot{display:flex;flex-direction:column;gap:var(--pg-space-3)}.pg-dimensions{display:flex;flex-wrap:wrap;gap:var(--pg-space-2);font-family:\"Geist Mono\",\"JetBrains Mono\",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:var(--pg-muted);font-variant-numeric:tabular-nums}.pg-actions{display:flex;flex-direction:column;gap:var(--pg-space-2)}.pg-btn{display:inline-flex;align-items:center;justify-content:center;gap:var(--pg-space-2);border:1px solid var(--pg-border-strong);border-radius:var(--pg-radius-sm);background:transparent;color:inherit;font:inherit;font-size:12px;padding:var(--pg-space-2) var(--pg-space-4);cursor:pointer;transition:opacity .15s ease,background .15s ease}.pg-btn:hover:not(:disabled){background:var(--pg-surface-strong)}.pg-btn-primary{background:var(--pg-accent);color:var(--pg-accent-ink);border-color:var(--pg-accent);font-weight:500}.pg-btn-primary:hover:not(:disabled){background:color-mix(in srgb,var(--pg-accent) 88%,#000);opacity:1}.pg-btn:disabled{opacity:.4;cursor:default}.pg-foot{display:flex;justify-content:space-between;gap:var(--pg-space-4);flex-wrap:wrap;padding-top:var(--pg-space-4);border-top:1px solid var(--pg-border);font-size:11px;color:var(--pg-muted)}.pg-foot-mono{font-family:\"Geist Mono\",\"JetBrains Mono\",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}@media (max-width:1000px){.pg-workspace{grid-template-columns:1fr}.pg-preview{position:static}}@media (max-width:640px){.pg-root{padding:var(--pg-space-4)}.pg-title{font-size:20px}.pg-drop{flex-wrap:wrap}.pg-drop-cta{margin-left:0}.pg-head-meta{flex-direction:row}.pg-sizes{grid-template-columns:1fr 1fr}}@media (prefers-reduced-motion:reduce){.pg-root *{transition:none!important}}"
const { zipStore } = (function () {
var module = { exports: {} };
var exports = module.exports;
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

return module.exports;
})()

const API = '/dsh-poster-grid'
const MIN_IMAGES = 3
const MAX_IMAGES = 9
const MAX_FILE_BYTES = 30 * 1024 * 1024
const EXPORT_WIDTHS = [1080, 1440, 2048]
const FONT = '"Geist", "Inter", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif'

const LAYOUTS = [
  { id: 'grid', label: '九宫格', hint: '3 列 · 末行居中', icon: 'grid' },
  { id: 'strip', label: '长图', hint: '单列 · 从上到下', icon: 'strip' },
]

const RATIOS = [
  { id: '1:1', label: '1:1' },
  { id: '4:5', label: '4:5' },
  { id: '3:4', label: '3:4' },
  { id: '16:9', label: '16:9' },
]

const POSITIONS = [
  { id: 'top-left', label: '左上' },
  { id: 'top-right', label: '右上' },
  { id: 'bottom-left', label: '左下' },
  { id: 'bottom-right', label: '右下' },
]

const ACCENTS = ['#D8FF4A', '#FF8A4C', '#7DD3FC', '#F5F3EE']
const BACKGROUNDS = [
  { color: '#0A0A0B', label: '墨黑' },
  { color: '#F2EFE9', label: '纸白' },
  { color: '#1B2026', label: '石板' },
  { color: '#2A1D18', label: '陶土' },
]

let imageSeq = 0

const ICONS = {
  grid: [
    'M4 4h6v6H4z',
    'M14 4h6v6h-6z',
    'M4 14h6v6H4z',
    'M14 14h6v6h-6z',
  ],
  strip: ['M4 5h16v4H4z', 'M4 11h16v4H4z', 'M4 17h16v3H4z'],
  upload: ['M12 16V4', 'M7 9l5-5 5 5', 'M5 20h14'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  left: ['M15 18l-6-6 6-6'],
  right: ['M9 6l6 6-6 6'],
  download: ['M12 3v12', 'M7 10l5 5 5-5', 'M5 21h14'],
  zip: ['M6 3h12v18H6z', 'M10 3v4', 'M14 7v4', 'M10 11v4', 'M14 15v4'],
  check: ['M5 12l4 4L19 6'],
  shield: ['M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z'],
  image: ['M4 5h16v14H4z', 'M8 11l3 3 3-4 4 5H6z', 'M9 8h.01'],
  layers: ['M12 3l9 5-9 5-9-5z', 'M3 13l9 5 9-5', 'M3 17l9 5 9-5'],
  spark: ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z'],
}

function Icon(props) {
  const paths = ICONS[props.name] || []
  return h('svg', {
    viewBox: '0 0 24 24',
    width: props.size || 16,
    height: props.size || 16,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  }, paths.map(function (path, index) {
    return h('path', { key: index, d: path })
  }))
}

function defaultOptions() {
  return {
    layout: 'grid',
    ratio: '4:5',
    margin: 48,
    gap: 16,
    fit: 'cover',
    background: '#0A0A0B',
    widths: EXPORT_WIDTHS.slice(),
    numbering: {
      enabled: true,
      style: 'badge',
      position: 'top-left',
      start: 1,
      pad: 2,
      accent: '#D8FF4A',
      ink: '#0A0A0B',
    },
  }
}

function formatBytes(size) {
  if (size < 1024) return size + ' B'
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB'
  return (size / 1024 / 1024).toFixed(1) + ' MB'
}

function readImageFile(file) {
  return new Promise(function (resolve, reject) {
    const looksLikeImage = (file.type && file.type.indexOf('image/') === 0)
      || /\.(png|jpe?g|webp)$/i.test(file.name || '')
    if (!looksLikeImage) {
      reject(new Error('只支持 PNG / JPG / WebP：' + (file.name || '未知文件')))
      return
    }
    if (file.size > MAX_FILE_BYTES) {
      reject(new Error('单张图片不能超过 ' + formatBytes(MAX_FILE_BYTES) + '：' + (file.name || '未知文件')))
      return
    }
    const url = URL.createObjectURL(file)
    const element = new Image()
    element.decoding = 'async'
    element.onload = function () {
      if (!element.naturalWidth || !element.naturalHeight) {
        URL.revokeObjectURL(url)
        reject(new Error('无法读取图片尺寸：' + (file.name || '未知文件')))
        return
      }
      imageSeq += 1
      resolve({
        id: 'img-' + Date.now() + '-' + imageSeq,
        name: file.name || '未命名',
        width: element.naturalWidth,
        height: element.naturalHeight,
        url: url,
        el: element,
      })
    }
    element.onerror = function () {
      URL.revokeObjectURL(url)
      reject(new Error('无法解码图片：' + (file.name || '未知文件')))
    }
    element.src = url
  })
}

function drawPlan(canvas, plan, images, output) {
  if (!plan || !output) return
  const width = output.width
  const height = output.height
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return
  context.clearRect(0, 0, width, height)
  context.fillStyle = plan.options.background
  context.fillRect(0, 0, width, height)

  const byId = new Map()
  for (const image of images) byId.set(image.id, image)

  for (const cell of plan.cells) {
    const image = byId.get(cell.imageId)
    if (!image) continue
    const sx = cell.source.x * image.width
    const sy = cell.source.y * image.height
    const sw = cell.source.w * image.width
    const sh = cell.source.h * image.height
    const dx = cell.dest.x * width
    const dy = cell.dest.y * height
    const dw = cell.dest.w * width
    const dh = cell.dest.h * height
    context.drawImage(image.el, sx, sy, sw, sh, dx, dy, dw, dh)
  }

  if (!plan.options.numbering.enabled) return
  for (const entry of plan.numbers) {
    const x = entry.x * width
    const y = entry.y * height
    const fontSize = Math.max(1, entry.fontSize * width)
    if (entry.kind === 'badge') {
      const radius = entry.radius * width
      context.beginPath()
      context.arc(x, y, radius, 0, Math.PI * 2)
      context.fillStyle = entry.fill
      context.fill()
      context.fillStyle = entry.color
      context.font = '500 ' + fontSize + 'px ' + FONT
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      context.fillText(entry.text, x, y + fontSize * 0.04)
    } else {
      context.save()
      context.globalAlpha = entry.alpha
      context.fillStyle = entry.color
      context.font = '500 ' + fontSize + 'px ' + FONT
      context.textAlign = entry.align
      context.textBaseline = 'alphabetic'
      context.fillText(entry.text, x, y)
      context.restore()
    }
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(function () { URL.revokeObjectURL(url) }, 1500)
}

function Section(props) {
  return h('section', { className: 'pg-section' },
    h('div', { className: 'pg-section-head' },
      h('h3', null, props.title),
      props.hint ? h('span', null, props.hint) : null,
    ),
    h('div', { className: 'pg-section-body' }, props.children),
  )
}

function Segmented(props) {
  return h('div', { className: 'pg-seg', role: 'group', 'aria-label': props.label },
    props.options.map(function (option) {
      const active = props.value === option.id
      return h('button', {
        key: option.id,
        type: 'button',
        className: 'pg-seg-btn' + (active ? ' is-active' : ''),
        'aria-pressed': active,
        onClick: function () { props.onChange(option.id) },
      },
      option.icon ? h(Icon, { name: option.icon, size: 16 }) : null,
      h('span', null,
        h('b', null, option.label),
        option.hint ? h('small', null, option.hint) : null,
      ))
    }),
  )
}

function Chip(props) {
  return h('button', {
    type: 'button',
    className: 'pg-chip' + (props.active ? ' is-active' : ''),
    'aria-pressed': props.active,
    title: props.title,
    onClick: props.onClick,
  }, props.children)
}

function Range(props) {
  return h('label', { className: 'pg-range' },
    h('span', { className: 'pg-range-head' },
      h('span', null, props.label),
      h('b', null, props.value + props.unit),
    ),
    h('input', {
      type: 'range',
      min: props.min,
      max: props.max,
      step: props.step || 1,
      value: props.value,
      onChange: function (event) { props.onChange(Number(event.target.value)) },
    }),
  )
}

function Toggle(props) {
  return h('button', {
    type: 'button',
    className: 'pg-toggle' + (props.checked ? ' is-on' : ''),
    role: 'switch',
    'aria-checked': props.checked,
    onClick: function () { props.onChange(!props.checked) },
  },
  h('span', { className: 'pg-toggle-track' }, h('span', { className: 'pg-toggle-thumb' })),
  h('span', null, props.label),
  )
}

function Swatch(props) {
  return h('button', {
    type: 'button',
    className: 'pg-swatch' + (props.active ? ' is-active' : '') + (props.round ? ' is-round' : ''),
    style: { backgroundColor: props.color },
    title: props.label,
    'aria-label': props.label,
    'aria-pressed': props.active,
    onClick: props.onClick,
  })
}

function Thumb(props) {
  return h('div', { className: 'pg-thumb' },
    h('div', { className: 'pg-thumb-frame' },
      h('img', { src: props.image.url, alt: '' }),
      h('span', { className: 'pg-thumb-index' }, String(props.index + 1).padStart(2, '0')),
    ),
    h('div', { className: 'pg-thumb-meta' },
      h('span', { className: 'pg-thumb-name', title: props.image.name }, props.image.name),
      h('span', { className: 'pg-thumb-dims' }, props.image.width + '×' + props.image.height),
    ),
    h('div', { className: 'pg-thumb-actions' },
      h('button', {
        type: 'button',
        className: 'pg-icon-btn',
        disabled: props.index === 0,
        title: '左移',
        'aria-label': '第 ' + (props.index + 1) + ' 张左移',
        onClick: function () { props.onMove(props.index, -1) },
      }, h(Icon, { name: 'left', size: 14 })),
      h('button', {
        type: 'button',
        className: 'pg-icon-btn',
        disabled: props.index === props.count - 1,
        title: '右移',
        'aria-label': '第 ' + (props.index + 1) + ' 张右移',
        onClick: function () { props.onMove(props.index, 1) },
      }, h(Icon, { name: 'right', size: 14 })),
      h('button', {
        type: 'button',
        className: 'pg-icon-btn pg-icon-danger',
        title: '移除',
        'aria-label': '移除第 ' + (props.index + 1) + ' 张',
        onClick: function () { props.onRemove(props.image.id) },
      }, h(Icon, { name: 'x', size: 14 })),
    ),
  )
}

function PosterGridView() {
  const [images, setImages] = useState([])
  const [options, setOptions] = useState(defaultOptions)
  const [plan, setPlan] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [drag, setDrag] = useState(false)
  const [exporting, setExporting] = useState('')
  const fileRef = useRef(null)
  const canvasRef = useRef(null)
  const planSeq = useRef(0)
  const imagesRef = useRef(images)
  imagesRef.current = images

  useEffect(function () {
    return function () {
      imagesRef.current.forEach(function (image) {
        URL.revokeObjectURL(image.url)
      })
    }
  }, [])

  useEffect(function () {
    if (!notice) return undefined
    const timer = setTimeout(function () { setNotice('') }, 5000)
    return function () { clearTimeout(timer) }
  }, [notice])

  useEffect(function () {
    if (images.length < MIN_IMAGES) {
      planSeq.current += 1
      setPlan(null)
      return undefined
    }
    planSeq.current += 1
    const seq = planSeq.current
    const timer = setTimeout(function () {
      fetch(API + '/plan', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          count: images.length,
          images: images.map(function (image) {
            return { id: image.id, width: image.width, height: image.height }
          }),
          options: options,
        }),
      })
        .then(function (response) {
          return response.json().then(function (body) { return { response: response, body: body } })
        })
        .then(function (result) {
          if (seq !== planSeq.current) return
          if (!result.response.ok || !result.body.ok) {
            throw new Error((result.body && result.body.error) || '无法生成拼版方案')
          }
          setPlan(result.body.plan)
          setError('')
        })
        .catch(function (reason) {
          if (seq !== planSeq.current) return
          setPlan(null)
          setError(String((reason && reason.message) || reason))
        })
    }, 120)
    return function () { clearTimeout(timer) }
  }, [images, options])

  useEffect(function () {
    if (!plan || !canvasRef.current) return
    drawPlan(canvasRef.current, plan, imagesRef.current, plan.outputs[0])
  }, [plan, images])

  function updateOptions(patch) {
    setOptions(function (previous) { return Object.assign({}, previous, patch) })
  }

  function updateNumbering(patch) {
    setOptions(function (previous) {
      return Object.assign({}, previous, { numbering: Object.assign({}, previous.numbering, patch) })
    })
  }

  function addFiles(fileList) {
    const incoming = Array.from(fileList || [])
    if (incoming.length === 0) return
    const room = MAX_IMAGES - imagesRef.current.length
    if (room <= 0) {
      setNotice('上限 ' + MAX_IMAGES + ' 张。先移除一张再添加。')
      return
    }
    setError('')
    const accepted = incoming.slice(0, room)
    Promise.all(accepted.map(function (file) {
      return readImageFile(file).then(function (image) {
        return { ok: true, image: image }
      }).catch(function (reason) {
        return { ok: false, error: String((reason && reason.message) || reason) }
      })
    })).then(function (results) {
      const loaded = results.filter(function (entry) { return entry.ok }).map(function (entry) { return entry.image })
      const failed = results.filter(function (entry) { return !entry.ok })
      if (loaded.length > 0) {
        setImages(function (previous) { return previous.concat(loaded).slice(0, MAX_IMAGES) })
      }
      if (failed.length > 0) setError(failed[0].error)
      if (incoming.length > room) {
        setNotice('只加入前 ' + room + ' 张；上限 ' + MAX_IMAGES + ' 张。')
      }
    })
  }

  function removeImage(id) {
    const target = imagesRef.current.filter(function (image) { return image.id === id })[0]
    if (target) URL.revokeObjectURL(target.url)
    setImages(function (previous) { return previous.filter(function (image) { return image.id !== id }) })
  }

  function clearAll() {
    imagesRef.current.forEach(function (image) { URL.revokeObjectURL(image.url) })
    setImages([])
    setPlan(null)
    setNotice('')
  }

  function moveImage(index, delta) {
    setImages(function (previous) {
      const target = index + delta
      if (target < 0 || target >= previous.length) return previous
      const next = previous.slice()
      const swap = next[index]
      next[index] = next[target]
      next[target] = swap
      return next
    })
  }

  function toggleWidth(width) {
    const has = options.widths.indexOf(width) >= 0
    if (has && options.widths.length === 1) {
      setNotice('至少保留一档导出尺寸。')
      return
    }
    const widths = has
      ? options.widths.filter(function (entry) { return entry !== width })
      : options.widths.concat(width).sort(function (a, b) { return a - b })
    updateOptions({ widths: widths })
  }

  function renderOutput(output) {
    return new Promise(function (resolve, reject) {
      const canvas = document.createElement('canvas')
      drawPlan(canvas, plan, imagesRef.current, output)
      canvas.toBlob(function (blob) {
        if (blob) resolve(blob)
        else reject(new Error('PNG 编码失败'))
      }, 'image/png')
    })
  }

  async function exportOne(output) {
    if (!plan || !output || exporting) return
    setExporting(output.width + 'px')
    try {
      const blob = await renderOutput(output)
      downloadBlob(blob, output.filename)
      setNotice('已导出 ' + output.filename)
    } catch (reason) {
      setError(String((reason && reason.message) || reason))
    } finally {
      setExporting('')
    }
  }

  async function exportZip() {
    if (!plan || exporting) return
    setExporting('准备 ZIP')
    try {
      const files = []
      for (const output of plan.outputs) {
        setExporting('渲染 ' + output.width + 'px')
        const blob = await renderOutput(output)
        files.push({ name: output.filename, data: new Uint8Array(await blob.arrayBuffer()) })
      }
      setExporting('打包')
      const archive = zipStore(files)
      const name = 'poster-grid-' + plan.layout.mode + '-' + String(plan.layout.count).padStart(2, '0') + '.zip'
      downloadBlob(new Blob([archive], { type: 'application/zip' }), name)
      setNotice('已导出 ' + files.length + ' 个尺寸 · ' + formatBytes(archive.length))
    } catch (reason) {
      setError(String((reason && reason.message) || reason))
    } finally {
      setExporting('')
    }
  }

  function onDrop(event) {
    event.preventDefault()
    setDrag(false)
    addFiles(event.dataTransfer && event.dataTransfer.files)
  }

  function onDragOver(event) {
    event.preventDefault()
    setDrag(true)
  }

  function onDragLeave(event) {
    event.preventDefault()
    setDrag(false)
  }

  function chooseFiles() {
    if (fileRef.current) fileRef.current.click()
  }

  const drop = h('div', {
    className: 'pg-drop' + (drag ? ' pg-drop-active' : ''),
    role: 'button',
    tabIndex: 0,
    'aria-label': '添加图片',
    onClick: chooseFiles,
    onDrop: onDrop,
    onDragOver: onDragOver,
    onDragLeave: onDragLeave,
    onKeyDown: function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        chooseFiles()
      }
    },
  },
  h('div', { className: 'pg-drop-icon' }, h(Icon, { name: 'upload', size: 24 })),
  h('div', { className: 'pg-drop-copy' },
    h('b', null, images.length ? '继续添加成品图' : '拖入 3–9 张成品图'),
    h('span', null, images.length
      ? '当前 ' + images.length + ' 张，还可以加 ' + (MAX_IMAGES - images.length) + ' 张'
      : 'PNG / JPG / WebP · 只在浏览器内合成，不上传'),
  ),
  h('span', { className: 'pg-drop-cta' }, images.length ? '选择文件' : '选择图片'),
  h('input', {
    ref: fileRef,
    type: 'file',
    accept: 'image/png,image/jpeg,image/webp',
    multiple: true,
    className: 'pg-file',
    onChange: function (event) {
      addFiles(event.target.files)
      event.target.value = ''
    },
  }),
  )

  const thumbs = images.length > 0
    ? h('div', { className: 'pg-thumbs-wrap' },
      h('div', { className: 'pg-thumbs-head' },
        h('div', null,
          h('h3', null, '顺序 / 序号'),
          h('span', null, '左右移动决定 01–' + String(images.length).padStart(2, '0')),
        ),
        h('button', { type: 'button', className: 'pg-text-btn', onClick: clearAll }, '清空'),
      ),
      h('div', { className: 'pg-thumbs' }, images.map(function (image, index) {
        return h(Thumb, {
          key: image.id,
          image: image,
          index: index,
          count: images.length,
          onMove: moveImage,
          onRemove: removeImage,
        })
      })),
    )
    : null

  const controls = h('div', { className: 'pg-controls' },
    h(Section, { title: '版式', hint: '格线固定，末行居中' },
      h(Segmented, {
        label: '版式',
        value: options.layout,
        options: LAYOUTS,
        onChange: function (value) { updateOptions({ layout: value }) },
      }),
    ),
    h(Section, { title: '格比', hint: '所有格子共用同一比例' },
      h('div', { className: 'pg-chips' }, RATIOS.map(function (ratio) {
        return h(Chip, {
          key: ratio.id,
          active: options.ratio === ratio.id,
          onClick: function () { updateOptions({ ratio: ratio.id }) },
        }, ratio.label)
      })),
    ),
    h(Section, { title: '裁切', hint: 'cover 裁边，contain 留白' },
      h('div', { className: 'pg-chips' },
        h(Chip, {
          active: options.fit === 'cover',
          title: '裁掉多余边缘，格子填满',
          onClick: function () { updateOptions({ fit: 'cover' }) },
        }, '填满格子'),
        h(Chip, {
          active: options.fit === 'contain',
          title: '保留整张图，用底色补空',
          onClick: function () { updateOptions({ fit: 'contain' }) },
        }, '完整留白'),
      ),
    ),
    h(Section, { title: '边距 / 间距', hint: '按 1080 px 基准' },
      h(Range, {
        label: '外边距',
        value: options.margin,
        min: 0,
        max: 120,
        unit: ' px',
        onChange: function (value) { updateOptions({ margin: value }) },
      }),
      h(Range, {
        label: '格间距',
        value: options.gap,
        min: 0,
        max: 64,
        unit: ' px',
        onChange: function (value) { updateOptions({ gap: value }) },
      }),
    ),
    h(Section, { title: '序号', hint: '自动编号，按顺序对齐' },
      h(Toggle, {
        checked: options.numbering.enabled,
        label: options.numbering.enabled ? '显示序号' : '序号已关闭',
        onChange: function (value) { updateNumbering({ enabled: value }) },
      }),
      options.numbering.enabled ? h('div', { className: 'pg-section-body' },
        h('div', { className: 'pg-chips' },
          h(Chip, {
            active: options.numbering.style === 'badge',
            onClick: function () { updateNumbering({ style: 'badge' }) },
          }, '圆形徽标'),
          h(Chip, {
            active: options.numbering.style === 'index',
            onClick: function () { updateNumbering({ style: 'index' }) },
          }, '角落数字'),
        ),
        h('div', { className: 'pg-positions' }, POSITIONS.map(function (position) {
          return h(Chip, {
            key: position.id,
            active: options.numbering.position === position.id,
            onClick: function () { updateNumbering({ position: position.id }) },
          }, position.label)
        })),
        h('div', { className: 'pg-inline-fields' },
          h('label', { className: 'pg-field' },
            h('span', null, '起始'),
            h('input', {
              type: 'number',
              min: 1,
              max: 99,
              value: options.numbering.start,
              onChange: function (event) {
                const value = Number(event.target.value)
                if (Number.isInteger(value) && value >= 1 && value <= 99) updateNumbering({ start: value })
              },
            }),
          ),
          h('label', { className: 'pg-field' },
            h('span', null, '位数'),
            h('select', {
              value: String(options.numbering.pad),
              onChange: function (event) { updateNumbering({ pad: Number(event.target.value) }) },
            },
            h('option', { value: '1' }, '1 位'),
            h('option', { value: '2' }, '2 位'),
            h('option', { value: '3' }, '3 位'),
            ),
          ),
        ),
        h('div', { className: 'pg-swatches' }, ACCENTS.map(function (color) {
          return h(Swatch, {
            key: color,
            color: color,
            label: '序号色 ' + color,
            round: true,
            active: options.numbering.accent.toUpperCase() === color,
            onClick: function () { updateNumbering({ accent: color }) },
          })
        })),
      ) : null,
    ),
    h(Section, { title: '底色', hint: '留白与画布颜色' },
      h('div', { className: 'pg-swatches' }, BACKGROUNDS.map(function (entry) {
        return h(Swatch, {
          key: entry.color,
          color: entry.color,
          label: entry.label,
          active: options.background.toUpperCase() === entry.color,
          onClick: function () { updateOptions({ background: entry.color }) },
        })
      }),
      h('label', { className: 'pg-color-field' },
        h('span', null, '自定义'),
        h('input', {
          type: 'color',
          value: options.background,
          onChange: function (event) { updateOptions({ background: event.target.value }) },
        }),
      )),
    ),
    h(Section, { title: '导出尺寸', hint: '一次导出所有勾选档' },
      h('div', { className: 'pg-sizes' }, EXPORT_WIDTHS.map(function (width) {
        const active = options.widths.indexOf(width) >= 0
        const height = plan ? Math.round(plan.canvas.height * width / plan.canvas.width) : null
        return h('button', {
          key: width,
          type: 'button',
          className: 'pg-size' + (active ? ' is-active' : ''),
          'aria-pressed': active,
          onClick: function () { toggleWidth(width) },
        },
        h('span', { className: 'pg-size-box' }, active ? h(Icon, { name: 'check', size: 12 }) : null),
        h('span', null,
          h('b', null, width + ' px'),
          h('small', null, height ? height + ' px 高' : '—'),
        ))
      })),
    ),
  )

  const preview = h('aside', { className: 'pg-preview' },
    h('div', { className: 'pg-preview-head' },
      h('div', null,
        h('h2', null, '预览'),
        h('p', null, plan ? plan.summary : (images.length < MIN_IMAGES
          ? '至少 ' + MIN_IMAGES + ' 张图才能开始'
          : '正在计算格线…')),
      ),
      h('span', { className: 'pg-preview-tag' }, 'PNG'),
    ),
    h('div', { className: 'pg-preview-stage' },
      plan
        ? h('canvas', {
          ref: canvasRef,
          className: 'pg-canvas',
          role: 'img',
          'aria-label': '拼版预览',
        })
        : h('div', { className: 'pg-empty' },
          h(Icon, { name: 'image', size: 28 }),
          h('b', null, images.length < MIN_IMAGES
            ? '还差 ' + (MIN_IMAGES - images.length) + ' 张'
            : '正在计算格线…'),
          h('span', null, '添加图片后，这里显示真实拼版结果'),
        ),
    ),
    error ? h('div', { className: 'pg-alert' }, h(Icon, { name: 'x', size: 14 }), h('span', null, error)) : null,
    notice ? h('div', { className: 'pg-notice' }, h(Icon, { name: 'check', size: 14 }), h('span', null, notice)) : null,
    plan ? h('div', { className: 'pg-preview-foot' },
      h('div', { className: 'pg-dimensions' }, plan.outputs.map(function (output) {
        return h('span', { key: output.width }, output.width + '×' + output.height)
      })),
      h('div', { className: 'pg-actions' },
        h('button', {
          type: 'button',
          className: 'pg-btn pg-btn-primary',
          disabled: Boolean(exporting),
          onClick: exportZip,
        }, h(Icon, { name: 'zip', size: 16 }), exporting || '全部导出 ZIP'),
        h('button', {
          type: 'button',
          className: 'pg-btn',
          disabled: Boolean(exporting),
          onClick: function () { exportOne(plan.outputs[0]) },
        }, h(Icon, { name: 'download', size: 16 }), plan.outputs[0] ? plan.outputs[0].width + 'px PNG' : 'PNG'),
      ),
    ) : null,
  )

  return h('div', { className: 'pg-root' },
    h('header', { className: 'pg-head' },
      h('div', { className: 'pg-head-main' },
        h('div', { className: 'pg-eyebrow' }, 'POSTER GRID'),
        h('h1', { className: 'pg-title' }, '拼版台'),
        h('p', { className: 'pg-sub' }, '3–9 张成品图，排成一条可发布的图片序列。统一边距与格线，自动编号，一次导出多档 PNG。'),
      ),
      h('div', { className: 'pg-head-meta' },
        h('span', { className: 'pg-local' }, h(Icon, { name: 'shield', size: 14 }), '本地合成'),
        h('span', { className: 'pg-count' }, images.length + ' / ' + MAX_IMAGES),
      ),
    ),
    h('div', { className: 'pg-workspace' },
      h('main', { className: 'pg-main' }, drop, thumbs, controls),
      preview,
    ),
    h('footer', { className: 'pg-foot' },
      h('span', null, '图片像素不离开浏览器 · host 只接收宽高与排版参数'),
      h('span', { className: 'pg-foot-mono' }, 'dsh-poster-grid 0.1.0'),
    ),
  )
}

function apply(ctx) {
  // dsh 0.1.6 can unload a plugin at runtime, so every registration here has a
  // matching teardown. The shared generated URL list lives in the component;
  // the stylesheet is module-scoped, so it needs an explicit disposer.
  ctx.effect(function () {
    const style = document.createElement('style')
    style.dataset.plugin = 'dsh-poster-grid'
    style.textContent = CSS
    document.head.appendChild(style)
    return function () { style.remove() }
  })

  // Guarded, and normalised to always hand Cordis a disposer: a changed slot
  // contract must degrade this one panel and say so, not abort the client boot
  // for every other plugin in the graph.
  ctx.slots.inject('conversation.view', function () {
    let disposeView
    try {
      disposeView = ctx.slots.register(
        { name: 'conversation.view', id: 'poster-grid', order: 40, label: '拼版' },
        PosterGridView,
      )
    } catch (error) {
      disposeView = undefined
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('[dsh-poster-grid] could not register the 拼版 view', error)
      }
    }
    return typeof disposeView === 'function' ? disposeView : function () {}
  })
}

module.exports = {
  name: 'dsh-poster-grid',
  inject: ['slots'],
  apply: apply,
}
    return module.exports;
  },
});
