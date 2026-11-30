#!/usr/bin/env node
// Local preview server for the 拼版 panel.
//
// Why this exists: the desktop app mints its browser-session cookie inside its
// own process, so a screenshot from outside that process cannot hold a real
// login cookie. This server renders the *real* client bundle against the *real*
// host route:
//
//   GET /            -> a page that mounts lib/client.js with a small React
//                       stand-in, so the production component tree and the
//                       production stylesheet are what get painted
//   GET /lib/client.js -> the built bundle, untouched
//   /dsh-poster-grid/* -> dispatched to the host handler, in-process
//
// Nothing here ships in the plugin's runtime; it is a verification tool.
//
// Usage: node scripts/preview.mjs [port]   (default 4173)

import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const port = Number(process.argv[2] || process.env.PG_PREVIEW_PORT || 4173)

const SHIM = String.raw`
(function () {
  var hooks = []
  var cursor = 0
  var pending = []
  var scheduled = false
  var mount = null
  var SVG = 'http://www.w3.org/2000/svg'
  var SVG_ATTR = {
    viewBox: 'viewBox',
    strokeWidth: 'stroke-width',
    strokeLinecap: 'stroke-linecap',
    strokeLinejoin: 'stroke-linejoin',
    fillRule: 'fill-rule',
    clipRule: 'clip-rule',
  }

  function flatten(list, out) {
    for (var i = 0; i < list.length; i += 1) {
      var item = list[i]
      if (Array.isArray(item)) flatten(item, out)
      else if (item !== null && item !== undefined && item !== false && item !== true) out.push(item)
    }
    return out
  }

  function createElement(type, props) {
    var children = []
    for (var i = 2; i < arguments.length; i += 1) children.push(arguments[i])
    var merged = Object.assign({}, props || {})
    merged.children = flatten(children, [])
    return { type: type, props: merged }
  }

  function useState(initial) {
    var index = cursor
    cursor += 1
    if (hooks[index] === undefined) {
      hooks[index] = { value: typeof initial === 'function' ? initial() : initial }
    }
    var slot = hooks[index]
    return [slot.value, function (next) {
      var value = typeof next === 'function' ? next(slot.value) : next
      if (Object.is(value, slot.value)) return
      slot.value = value
      schedule()
    }]
  }

  function useRef(initial) {
    var index = cursor
    cursor += 1
    if (hooks[index] === undefined) hooks[index] = { current: initial }
    return hooks[index]
  }

  function useEffect(effect, deps) {
    var index = cursor
    cursor += 1
    var previous = hooks[index]
    var changed = previous === undefined || !deps || !previous.deps
      || deps.length !== previous.deps.length
      || deps.some(function (value, i) { return !Object.is(value, previous.deps[i]) })
    if (!changed) return
    if (previous && typeof previous.cleanup === 'function') previous.cleanup()
    var slot = { deps: deps, effect: effect, cleanup: undefined }
    hooks[index] = slot
    pending.push(slot)
  }

  function schedule() {
    if (scheduled) return
    scheduled = true
    Promise.resolve().then(function () {
      scheduled = false
      paint()
    })
  }

  function setProps(node, props, isSvg) {
    Object.keys(props).forEach(function (key) {
      if (key === 'children' || key === 'key') return
      var value = props[key]
      if (value === undefined || value === null || value === false) return
      if (key === 'ref') {
        if (typeof value === 'function') value(node)
        else if (value && typeof value === 'object') value.current = node
        return
      }
      if (key === 'style' && typeof value === 'object') {
        Object.keys(value).forEach(function (name) {
          var cssName = name.replace(/[A-Z]/g, function (letter) { return '-' + letter.toLowerCase() })
          node.style.setProperty(cssName, String(value[name]))
        })
        return
      }
      if (key === 'className') {
        node.setAttribute('class', value)
        return
      }
      if (key === 'htmlFor') {
        node.setAttribute('for', value)
        return
      }
      if (key.slice(0, 2) === 'on' && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value)
        return
      }
      if (isSvg && SVG_ATTR[key]) key = SVG_ATTR[key]
      if (key === 'value' && (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA' || node.tagName === 'SELECT')) {
        node.value = String(value)
        return
      }
      if (key === 'checked' && node.tagName === 'INPUT') {
        node.checked = Boolean(value)
        return
      }
      if (value === true) {
        node.setAttribute(key, '')
        return
      }
      node.setAttribute(key, String(value))
    })
  }

  function build(item, isSvg) {
    if (item === null || item === undefined || item === false) return null
    if (typeof item === 'string' || typeof item === 'number') {
      return document.createTextNode(String(item))
    }
    var props = item.props || {}
    var children = flatten(props.children || [], [])
    if (typeof item.type === 'function') {
      return build(item.type(Object.assign({}, props, { children: children })), isSvg)
    }
    var tag = item.type
    var svg = isSvg || tag === 'svg'
    var node = svg ? document.createElementNS(SVG, tag) : document.createElement(tag)
    setProps(node, props, svg)
    children.forEach(function (child) {
      var built = build(child, svg)
      if (built !== null) node.appendChild(built)
    })
    if (tag === 'select' && props.value !== undefined) node.value = String(props.value)
    return node
  }

  function paint() {
    cursor = 0
    pending = []
    var tree = build(mount.component(mount.props), false)
    mount.host.replaceChildren(tree)
    var effects = pending
    pending = []
    effects.forEach(function (slot) {
      try {
        var cleanup = slot.effect()
        slot.cleanup = typeof cleanup === 'function' ? cleanup : undefined
      } catch (error) {
        console.error('[preview] effect failed', error)
      }
    })
  }

  window.__mountPoster = function (host, component) {
    mount = { host: host, component: component, props: {} }
    paint()
  }
  window.__React = {
    createElement: createElement,
    useState: useState,
    useEffect: useEffect,
    useRef: useRef,
  }
})()
`

const BOOT = String.raw`
(function () {
  var registered = []
  var ctx = {
    effect: function (fn) {
      var dispose = fn()
      return typeof dispose === 'function' ? dispose : function () {}
    },
    slots: {
      inject: function (name, fn) { fn() },
      register: function (def, component) {
        registered.push({ def: def, component: component })
        return function () {}
      },
    },
  }
  var mod = window.__pg.factory(function (name) {
    if (name === 'react') return window.__React
    throw new Error('unexpected require: ' + name)
  })
  mod.apply(ctx)
  var view = registered.filter(function (entry) { return entry.def.name === 'conversation.view' })[0]
  if (!view) {
    document.body.innerHTML = '<pre>no conversation.view registered</pre>'
    return
  }
  window.__mountPoster(document.getElementById('panel'), view.component)
})()
`

const PAGE = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>dsh-poster-grid 面板</title>
<style>
  :root { color-scheme: dark; }
  html, body { margin: 0; padding: 0; background: #08080A; color: #F2F2F4; }
  body { min-height: 100vh; }
  #panel { min-height: 100vh; }
  .pg-preview { position: static !important; }
  pre { color: #F2F2F4; font: 13px/1.5 Consolas, monospace; padding: 16px; }
</style>
</head>
<body>
<div id="panel"></div>
<script>window.__ModuleLoader__ = { load: function (definition) { window.__pg = definition } };</script>
<script>${SHIM}</script>
<script src="/lib/client.js"></script>
<script>${BOOT}</script>
</body>
</html>
`

const clientFile = join(root, 'lib', 'client.js')
let route

const host = await import(pathToFileURL(join(root, 'lib', 'index.js')).href)
host.apply({
  effect: function (fn) { return fn() },
  webServer: {
    register: function (definition) {
      route = definition
      return function () { route = undefined }
    },
  },
}, {})

if (!route) throw new Error('host did not register /dsh-poster-grid')

const server = createServer(async function (req, res) {
  const path = String(req.url || '/').split('?')[0]
  if (path === '/' || path === '/index.html') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
    res.end(PAGE)
    return
  }
  if (path === '/lib/client.js') {
    try {
      const body = await readFile(clientFile)
      res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' })
      res.end(body)
    } catch (error) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('lib/client.js missing - run node scripts/build.mjs')
    }
    return
  }
  if (path === '/favicon.ico') {
    res.writeHead(204)
    res.end()
    return
  }
  if (path.indexOf('/dsh-poster-grid') === 0) {
    await route.handler(req, res)
    return
  }
  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
  res.end('not found')
})

server.listen(port, '127.0.0.1', function () {
  const address = server.address()
  console.log('poster-grid preview: http://127.0.0.1:' + address.port + '/')
})
