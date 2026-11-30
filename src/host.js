// Host half of dsh-poster-grid.
//
// The browser owns the pixels; this half owns the arithmetic and the route.
// It exposes one prefix:
//
//   GET  /dsh-poster-grid/state  -> presets and hard limits
//   POST /dsh-poster-grid/plan   -> a deterministic layout plan
//
// No image ever crosses this boundary. The plan request carries dimensions,
// order and options; the response carries cell rectangles, normalised crop
// sources, number anchors and output filenames. The client paints them with
// Canvas and builds the ZIP locally.
//
// Every registration is unwound on unload. The panel is the disposable half:
// if the route cannot be registered (a changed webServer contract, a host with
// no web server) the plugin must not take the rest of the client boot with it.

import { readFileSync } from 'node:fs'
import { buildPlan, getState, MAX_BODY_BYTES, PlanError } from './layout.js'

export const name = 'dsh-poster-grid'
export const inject = ['webServer']

const packageInfo = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(body))
}

function methodFromUrl(url) {
  const path = String(url || '').split('?')[0]
  const rest = path.replace(/^\/dsh-poster-grid\/?/, '')
  return rest || 'state'
}

function readJsonBody(req, limit) {
  return new Promise(function (resolve) {
    let settled = false
    let size = 0
    const chunks = []

    function done(result) {
      if (settled) return
      settled = true
      resolve(result)
    }

    req.on('data', function (chunk) {
      if (settled) return
      size += chunk.length
      if (size > limit) {
        done({ tooLarge: true })
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', function () {
      if (settled) return
      const raw = Buffer.concat(chunks).toString('utf8')
      if (raw.trim().length === 0) {
        done({ value: {} })
        return
      }
      try {
        done({ value: JSON.parse(raw) })
      } catch (error) {
        done({ error: '请求体不是合法 JSON' })
      }
    })
    req.on('error', function () {
      done({ error: '读取请求体失败' })
    })
  })
}

export function apply(ctx, config) {
  const settings = config && typeof config === 'object' ? config : {}
  const bodyLimit = Number.isInteger(settings.maxBodyBytes) && settings.maxBodyBytes > 0
    ? Math.min(settings.maxBodyBytes, MAX_BODY_BYTES)
    : MAX_BODY_BYTES

  ctx.effect(function () {
    let disposeRoute
    try {
      disposeRoute = ctx.webServer.register({
        kind: 'prefix',
        path: '/dsh-poster-grid',
        handler: async function (req, res) {
          try {
            const method = methodFromUrl(req.url)
            if (req.method === 'GET') {
              if (method !== 'state') {
                sendJson(res, 404, { ok: false, error: '未知接口：' + method })
                return
              }
              sendJson(res, 200, { ok: true, state: getState({ version: packageInfo.version }) })
              return
            }
            if (req.method !== 'POST') {
              sendJson(res, 405, { ok: false, error: 'method not allowed' })
              return
            }
            if (method !== 'plan') {
              sendJson(res, 404, { ok: false, error: '未知接口：' + method })
              return
            }

            const parsed = await readJsonBody(req, bodyLimit)
            if (parsed.tooLarge) {
              sendJson(res, 413, { ok: false, error: '请求体超过 ' + bodyLimit + ' 字节' })
              return
            }
            if (parsed.error) {
              sendJson(res, 400, { ok: false, error: parsed.error })
              return
            }

            try {
              const plan = buildPlan(parsed.value)
              sendJson(res, 200, { ok: true, plan: plan })
            } catch (error) {
              if (error instanceof PlanError) {
                sendJson(res, 400, { ok: false, error: error.message, field: error.field })
                return
              }
              sendJson(res, 500, { ok: false, error: String((error && error.message) || error) })
            }
          } catch (error) {
            try {
              sendJson(res, 500, { ok: false, error: String((error && error.message) || error) })
            } catch (inner) {
              // The response may already be gone; nothing useful left to do.
            }
          }
        },
      })
    } catch (error) {
      disposeRoute = undefined
    }
    return function () {
      if (typeof disposeRoute === 'function') disposeRoute()
    }
  })
}
