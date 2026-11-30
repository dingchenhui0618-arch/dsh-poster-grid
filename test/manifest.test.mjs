import { strict as assert } from 'node:assert'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

test('the manifest is a DSH bundle with a client half and no runtime dependencies', () => {
  assert.equal(pkg.name, 'dsh-poster-grid')
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.main, 'lib/index.js')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.ok(Array.isArray(pkg.dsh.client.inject))
  assert.equal(pkg.devDependencies, undefined)
  assert.ok(pkg.engines.dsh.indexOf('>=0.2.1-rc.2') === 0)
})

test('the patch inserts the plugin by its own id', () => {
  const patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, /id:\s*dsh-poster-grid/)
  assert.match(patch, /name:\s*dsh-poster-grid/)
})

test('the committed build contains both halves and the layout module', () => {
  for (const file of ['lib/index.js', 'lib/client.js', 'lib/layout.js']) {
    const path = join(root, file)
    assert.equal(existsSync(path), true, file + ' missing')
    assert.ok(statSync(path).size > 1000, file + ' looks empty')
  }
  const host = readFileSync(join(root, 'lib', 'index.js'), 'utf8')
  assert.match(host, /export const name = 'dsh-poster-grid'/)
  assert.match(host, /export function apply/)
  assert.match(host, /from '\.\/layout\.js'/)
})

test('the client bundle is wrapped for the harness and has no relative require left', () => {
  const client = readFileSync(join(root, 'lib', 'client.js'), 'utf8')
  assert.match(client, /window\.__ModuleLoader__\.load/)
  assert.match(client, /id: "dsh-poster-grid"/)
  assert.match(client, /pg-root/)
  assert.match(client, /zipStore/)
  assert.doesNotMatch(client, /require\(['"]\.\//)
  assert.match(client, /require\(['"]react['"]\)/)
})

test('CI builds before it tests and checks that lib/ matches src/', () => {
  const workflow = readFileSync(join(root, '.github', 'workflows', 'ci.yml'), 'utf8')
  assert.match(workflow, /node scripts\/build\.mjs/)
  assert.match(workflow, /git status --porcelain -- lib/)
  assert.match(workflow, /npm test/)
})

test('the screenshots referenced by the README exist and are indexed', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8')
  const index = JSON.parse(readFileSync(join(root, 'screenshots.json'), 'utf8'))
  assert.deepEqual(index.sort(), ['docs/screenshot-1.png', 'docs/screenshot-2.png'])
  for (const file of index) {
    assert.equal(existsSync(join(root, file)), true, file + ' missing')
    assert.ok(statSync(join(root, file)).size > 50 * 1024, file + ' is suspiciously small')
    assert.match(readme, new RegExp(file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  }
})
