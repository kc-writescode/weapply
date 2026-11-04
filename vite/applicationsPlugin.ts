import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, type Connect, type Plugin } from 'vite'
import { handleApi } from '../server/api.ts'

const JSON_LIMIT = 1024 * 1024
const RESUME_LIMIT = 5 * 1024 * 1024

function readRaw(req: IncomingMessage, limit: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('Payload too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(new Uint8Array(Buffer.concat(chunks))))
    req.on('error', reject)
  })
}

function applyLocalEnv(mode: string) {
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of ['ADMIN_PASSWORD', 'MASTER_PASSWORD', 'BLOB_READ_WRITE_TOKEN'] as const) {
    if (env[key]) process.env[key] = env[key]
  }
}

async function toWebRequest(req: IncomingMessage): Promise<Request> {
  const host = req.headers.host ?? 'localhost'
  const url = new URL(req.url ?? '/', `http://${host}`)
  const headers = new Headers()
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item)
    } else {
      headers.set(key, value)
    }
  }
  const method = req.method ?? 'GET'
  const hasBody = method !== 'GET' && method !== 'HEAD'
  if (!hasBody) return new Request(url, { method, headers })
  const limit = url.pathname.endsWith('/resume') ? RESUME_LIMIT : JSON_LIMIT
  const body = await readRaw(req, limit)
  return new Request(url, { method, headers, body })
}

async function writeResponse(res: ServerResponse, response: Response) {
  res.statusCode = response.status
  const cookies = response.headers.getSetCookie?.() ?? []
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() === 'set-cookie') return
    res.setHeader(key, value)
  })
  if (cookies.length > 0) res.setHeader('Set-Cookie', cookies)
  const bytes = new Uint8Array(await response.arrayBuffer())
  res.end(bytes)
}

function attach(middlewares: Connect.Server, mode: string) {
  middlewares.use((req, res, next) => {
    const url = req.url?.split('?')[0] ?? ''
    if (!url.startsWith('/api/applications') && !url.startsWith('/api/admin') && !url.startsWith('/api/master') && url !== '/api/blob-upload') {
      next()
      return
    }
    applyLocalEnv(mode)
    toWebRequest(req)
      .then((request) => handleApi(request))
      .then((response) => writeResponse(res, response))
      .catch((error: unknown) => {
        console.error(error)
        if (res.headersSent) return
        const tooLarge = error instanceof Error && error.message === 'Payload too large'
        res.statusCode = tooLarge ? 413 : 500
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(JSON.stringify({ error: tooLarge ? 'Payload too large' : 'Server error' }))
      })
  })
}

export function applicationsApi(): Plugin {
  return {
    name: 'applications-api',
    configureServer(server) {
      attach(server.middlewares, server.config.mode)
    },
    configurePreviewServer(server) {
      attach(server.middlewares, server.config.mode)
    },
  }
}
