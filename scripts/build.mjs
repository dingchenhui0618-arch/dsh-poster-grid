#!/usr/bin/env node
// Dependency-free build.
//
// The host half is plain ESM whose only imports are node: builtins and its own
// sibling modules, so copying the sources into lib/ is a complete build — no
// bundler, no devDependency that can fail to install.
//
// The client half is CommonJS loaded through window.__ModuleLoader__ with a
// harness-provided require(), so it must not carry a relative require of its
// own. Its two local requires (the stylesheet and the ZIP writer) are inlined
// below, and the build fails loudly if either require disappears or changes
// shape.

import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { wrapClient } from './wrap-client.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'lib')
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))

await rm(out, { recursive: true, force: true })
await mkdir(out, { recursive: true })

// host.js becomes index.js; its sibling imports keep their names.
await copyFile(join(root, 'src', 'host.js'), join(out, 'index.js'))
for (const file of ['layout.js']) {
  await copyFile(join(root, 'src', file), join(out, file))
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function inlineRequire(source, spec, replacement, label) {
  const pattern = new RegExp("require\\((['\"])" + escapeRegExp(spec) + '\\1\\)')
  if (!pattern.test(source)) {
    throw new Error('src/client.cjs no longer requires ' + label + ' — update scripts/build.mjs')
  }
  return source.replace(pattern, function () { return replacement })
}

const cssModule = await import(pathToFileURL(join(root, 'src', 'client-css.cjs')).href)
const css = cssModule.default
if (typeof css !== 'string' || css.length === 0) {
  throw new Error('src/client-css.cjs did not export a non-empty CSS string')
}

const zipSource = await readFile(join(root, 'src', 'zip.cjs'), 'utf8')
const require = createRequire(import.meta.url)
const zip = require('../src/zip.cjs')
if (typeof zip.zipStore !== 'function' || typeof zip.crc32 !== 'function') {
  throw new Error('src/zip.cjs must export crc32() and zipStore()')
}

let clientSource = await readFile(join(root, 'src', 'client.cjs'), 'utf8')
clientSource = inlineRequire(clientSource, './client-css.cjs', JSON.stringify(css), './client-css.cjs')
clientSource = inlineRequire(
  clientSource,
  './zip.cjs',
  '(function () {\nvar module = { exports: {} };\nvar exports = module.exports;\n' + zipSource + '\nreturn module.exports;\n})()',
  './zip.cjs',
)
if (/require\((['"])\.\//.test(clientSource)) {
  throw new Error('src/client.cjs still contains a relative require after inlining')
}

const bundle = wrapClient(clientSource, pkg.name)
await writeFile(join(out, 'client.js'), bundle)

// Compile the client bundle and import the host module: a broken build fails
// here rather than in the browser, where the error is much harder to read.
new Function(bundle)
const host = await import(pathToFileURL(join(out, 'index.js')).href)
if (host.name !== pkg.name || typeof host.apply !== 'function') {
  throw new Error('invalid host plugin export: expected name "' + pkg.name + '" and an apply() function')
}

console.log('Built ' + pkg.name + ' ' + pkg.version + ': lib/index.js and lib/client.js')
