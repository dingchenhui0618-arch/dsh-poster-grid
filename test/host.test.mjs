import { strict as assert } from 'node:assert'
import { Readable } from 'node:stream'
import test from 'node:test'
import { apply, name } from '../src/host.js'

function makeContext(options) {
  const settings = options || {}
  const routes = []
  const disposers = []
  const ctx = {
    effect: function (fn) {
      const dispose = fn()
      if (typeof dispose === 'function') disposers.push(dispose)
      return dispose
    },
    webServer: {
      register: function (definition) {
        if (settings.registerThrows) throw new Error('webServer contract changed')
        routes.push(definition)
        return function () { definition.disposed = true }
      },
    },
  }
  return { ctx: ctx, routes: routes, disposers: disposers }
}

function invoke(handler, options) {
  return new Promise(function (resolve, reject) {
    const opts = options || {}
    const chunks = opts.body === undefined
      ? []
      : [Buffer.from(typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body))]
    const req = Readable.from(chunks)
    req.method = opts.method || 'GET'
    req.url = opts.url || '/dsh-poster-grid/state'
    const res = {
      statusCode: 200,
      headers: {},
      body: '',
      setHeader: function (key, value) { this.headers[key] = value },
      end: function (value) {
        this.body = value || ''
        resolve({
          status: this.statusCode,
          headers: this.headers,
          body: this.body,
          json: this.body ? JSON.parse(this.body) : undefined,
        })
      },
    }
    Promise.resolve(handler(req, res)).catch(reject)
  })
}

function sampleImages(count) {
  return Array.from({ length: count }, function (_, index) {
    return { id: 'img-' + (index + 1), width: 1200, height: 1500 }
  })
}

test('the plugin exports the package name and a single prefix route', () => {
  assert.equal(name, 'dsh-poster-grid')
  const made = makeContext()
  apply(made.ctx, {})
  assert.equal(made.routes.length, 1)
  assert.equal(made.routes[0].kind, 'prefix')
  assert.equal(made.routes[0].path, '/dsh-poster-grid')
  assert.equal(typeof made.routes[0].handler, 'function')
  assert.equal(made.disposers.length, 1)
})

test('GET state returns presets, version and limits', async () => {
  const made = makeContext()
  apply(made.ctx, {})
  const response = await invoke(made.routes[0].handler, { url: '/dsh-poster-grid/state?x=1' })
  assert.equal(response.status, 200)
  assert.equal(response.headers['content-type'], 'application/json; charset=utf-8')
  assert.equal(response.json.ok, true)
  assert.equal(response.json.state.name, 'dsh-poster-grid')
  assert.match(response.json.state.version, /^\d+\.\d+\.\d+/)
  assert.deepEqual(response.json.state.exportWidths, [1080, 1440, 2048])
})

test('GET /dsh-poster-grid is treated as state', async () => {
  const made = makeContext()
  apply(made.ctx, {})
  const response = await invoke(made.routes[0].handler, { url: '/dsh-poster-grid' })
  assert.equal(response.status, 200)
  assert.equal(response.json.ok, true)
})

test('POST plan returns a deterministic plan', async () => {
  const made = makeContext()
  apply(made.ctx, {})
  const body = { count: 6, images: sampleImages(6), options: { layout: 'grid', ratio: '4:5' } }
  const response = await invoke(made.routes[0].handler, {
    method: 'POST',
    url: '/dsh-poster-grid/plan',
    body: body,
  })
  assert.equal(response.status, 200)
  assert.equal(response.json.ok, true)
  assert.equal(response.json.plan.cells.length, 6)
  assert.equal(response.json.plan.layout.mode, 'grid')
  assert.equal(response.json.plan.outputs.length, 3)
})

test('POST plan without count derives it from images', async () => {
  const made = makeContext()
  apply(made.ctx, {})
  const response = await invoke(made.routes[0].handler, {
    method: 'POST',
    url: '/dsh-poster-grid/plan',
    body: { images: sampleImages(4) },
  })
  assert.equal(response.status, 200)
  assert.equal(response.json.plan.layout.count, 4)
  assert.deepEqual(response.json.plan.layout.columns, 2)
})

test('invalid plan input is a 400 with the offending field', async () => {
  const made = makeContext()
  apply(made.ctx, {})
  const response = await invoke(made.routes[0].handler, {
    method: 'POST',
    url: '/dsh-poster-grid/plan',
    body: { count: 2, images: sampleImages(2) },
  })
  assert.equal(response.status, 400)
  assert.equal(response.json.ok, false)
  assert.equal(response.json.field, 'count')
  assert.match(response.json.error, /count/)
})

test('malformed JSON is a 400, not a crash', async () => {
  const made = makeContext()
  apply(made.ctx, {})
  const response = await invoke(made.routes[0].handler, {
    method: 'POST',
    url: '/dsh-poster-grid/plan',
    body: '{"images":',
  })
  assert.equal(response.status, 400)
  assert.match(response.json.error, /JSON/)
})

test('an oversized body is rejected before planning', async () => {
  const made = makeContext()
  apply(made.ctx, { maxBodyBytes: 32 })
  const response = await invoke(made.routes[0].handler, {
    method: 'POST',
    url: '/dsh-poster-grid/plan',
    body: JSON.stringify({ images: sampleImages(9) }),
  })
  assert.equal(response.status, 413)
  assert.match(response.json.error, /32 字节/)
})

test('empty requests and unknown paths get useful errors', async () => {
  const made = makeContext()
  apply(made.ctx, {})
  const empty = await invoke(made.routes[0].handler, {
    method: 'POST',
    url: '/dsh-poster-grid/plan',
    body: '',
  })
  assert.equal(empty.status, 400)
  assert.equal(empty.json.field, 'images')

  const unknown = await invoke(made.routes[0].handler, { url: '/dsh-poster-grid/nope' })
  assert.equal(unknown.status, 404)

  const wrongMethod = await invoke(made.routes[0].handler, {
    method: 'PUT',
    url: '/dsh-poster-grid/plan',
  })
  assert.equal(wrongMethod.status, 405)

  const wrongPost = await invoke(made.routes[0].handler, {
    method: 'POST',
    url: '/dsh-poster-grid/state',
    body: {},
  })
  assert.equal(wrongPost.status, 404)
})

test('unloading disposes the route', () => {
  const made = makeContext()
  apply(made.ctx, {})
  assert.equal(made.routes[0].disposed, undefined)
  made.disposers[0]()
  assert.equal(made.routes[0].disposed, true)
})

test('a broken webServer contract does not abort apply', () => {
  const made = makeContext({ registerThrows: true })
  assert.doesNotThrow(() => apply(made.ctx, {}))
  assert.equal(made.routes.length, 0)
  assert.equal(made.disposers.length, 1)
})
