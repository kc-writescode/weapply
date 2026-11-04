import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import fs from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import { loadEnv, type Connect, type Plugin } from 'vite'

const DATA_DIR = path.resolve('data/applications')
const MAX_BODY = 12 * 1024 * 1024
const MAX_RESUME = 5 * 1024 * 1024
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const ADMIN_COOKIE = 'weapply_admin'
const SESSION_SECONDS = 60 * 60 * 12

function adminPassword(mode: string): string {
  const env = loadEnv(mode, process.cwd(), '')
  return (env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || '').trim()
}

function sessionKey(password: string): string {
  return createHmac('sha256', 'weapply-admin-session').update(password).digest('hex')
}

function passwordsMatch(input: string, expected: string): boolean {
  const left = createHmac('sha256', 'weapply-admin-login').update(input).digest()
  const right = createHmac('sha256', 'weapply-admin-login').update(expected).digest()
  return timingSafeEqual(left, right)
}

function signSession(password: string, expiresAt: number): string {
  const payload = String(expiresAt)
  const signature = createHmac('sha256', sessionKey(password)).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return null
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

function hasValidSession(req: IncomingMessage, password: string): boolean {
  if (!password) return false
  const token = readCookie(req.headers.cookie, ADMIN_COOKIE)
  if (!token) return false
  const [expiresRaw, signature] = token.split('.')
  const expiresAt = Number(expiresRaw)
  if (!expiresRaw || !signature || !Number.isFinite(expiresAt) || expiresAt < Date.now()) return false
  const expected = createHmac('sha256', sessionKey(password)).update(expiresRaw).digest('base64url')
  return safeEqual(signature, expected)
}

function setSessionCookie(res: ServerResponse, token: string, maxAge: number) {
  const value = token ? encodeURIComponent(token) : ''
  res.setHeader('Set-Cookie', `${ADMIN_COOKIE}=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}`)
}

interface ResumePayload {
  fileName?: string
  dataUrl?: string
}

interface SubmissionBody {
  personal?: {
    firstName?: string
    lastName?: string
    email?: string
    phone?: string
    city?: string
    state?: string
    dateOfBirth?: string
  }
  portal?: {
    email?: string
    password?: string
  }
  authorization?: {
    workAuthorized?: string
    sponsorshipRequired?: string
    status?: string
  }
  preferences?: {
    targetTitles?: string
  }
  consent?: boolean
  resume?: ResumePayload
}

function readBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > MAX_BODY) {
        reject(new Error('Payload too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

function filled(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function resumeExtension(fileName: string): '.pdf' | '.doc' | '.docx' | null {
  const ext = path.extname(fileName).toLowerCase()
  if (ext === '.pdf' || ext === '.doc' || ext === '.docx') return ext
  return null
}

function validateSubmission(body: SubmissionBody): string | null {
  const personal = body.personal
  const authorization = body.authorization
  const preferences = body.preferences
  if (!personal || !filled(personal.firstName) || !filled(personal.lastName)) return 'Name is required'
  if (!personal || !filled(personal.email) || !filled(personal.phone)) return 'Contact details are required'
  if (!personal || !filled(personal.city) || !filled(personal.state)) return 'Location is required'
  if (!filled(personal.dateOfBirth)) return 'Date of birth is required'
  if (!body.portal || !filled(body.portal.email) || !filled(body.portal.password)) return 'Application portal login is required'
  if (body.portal.password.trim().length < 8) return 'Application password is too short'
  if (!authorization || !filled(authorization.workAuthorized) || !filled(authorization.status)) {
    return 'Work authorization is required'
  }
  if (!preferences || !filled(preferences.targetTitles)) return 'Target roles are required'
  if (body.consent !== true) return 'Consent is required'
  if (!body.resume || !filled(body.resume.fileName) || !filled(body.resume.dataUrl)) return 'Resume is required'
  if (!resumeExtension(body.resume.fileName)) return 'Resume must be a PDF or Word file'
  return null
}

function listApplications() {
  if (!fs.existsSync(DATA_DIR)) return []
  return fs.readdirSync(DATA_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && ID_RE.test(entry.name))
    .map((entry) => {
      const file = path.join(DATA_DIR, entry.name, 'application.json')
      if (!fs.existsSync(file)) return null
      try {
        const data = JSON.parse(fs.readFileSync(file, 'utf8')) as {
          id?: string
          submittedAt?: string
          resumeFileName?: string
          personal?: { firstName?: string; lastName?: string; email?: string; phone?: string; city?: string; state?: string }
          preferences?: { targetTitles?: string }
        }
        const personal = data.personal ?? {}
        return {
          id: data.id ?? entry.name,
          submittedAt: data.submittedAt ?? '',
          name: [personal.firstName, personal.lastName].filter(Boolean).join(' '),
          email: personal.email ?? '',
          phone: personal.phone ?? '',
          targetTitles: data.preferences?.targetTitles ?? '',
          location: [personal.city, personal.state].filter(Boolean).join(', '),
          resumeFileName: data.resumeFileName ?? '',
        }
      } catch {
        return null
      }
    })
    .filter((entry) => entry !== null)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
}

function applicationDir(id: string): string | null {
  if (!ID_RE.test(id)) return null
  const dir = path.join(DATA_DIR, id)
  if (!dir.startsWith(DATA_DIR)) return null
  return dir
}

async function handle(req: IncomingMessage, res: ServerResponse, password: string) {
  const url = req.url?.split('?')[0] ?? ''
  fs.mkdirSync(DATA_DIR, { recursive: true })

  if (req.method === 'GET' && url === '/api/admin/session') {
    send(res, 200, { ok: hasValidSession(req, password), configured: password.length > 0 })
    return
  }

  if (req.method === 'POST' && url === '/api/admin/login') {
    if (!password) {
      send(res, 503, { error: 'Set ADMIN_PASSWORD in .env, then restart the dev server.' })
      return
    }
    const raw = await readBody(req)
    let submitted = ''
    try {
      const body = JSON.parse(raw.toString('utf8')) as { password?: unknown }
      submitted = typeof body.password === 'string' ? body.password : ''
    } catch {
      send(res, 400, { error: 'Invalid JSON' })
      return
    }
    if (!passwordsMatch(submitted, password)) {
      send(res, 401, { error: 'Incorrect password' })
      return
    }
    const expiresAt = Date.now() + SESSION_SECONDS * 1000
    setSessionCookie(res, signSession(password, expiresAt), SESSION_SECONDS)
    send(res, 200, { ok: true })
    return
  }

  if (req.method === 'POST' && url === '/api/admin/logout') {
    setSessionCookie(res, '', 0)
    send(res, 200, { ok: true })
    return
  }

  const isAdminRead = req.method === 'GET' && url.startsWith('/api/applications')
  if (isAdminRead && !hasValidSession(req, password)) {
    send(res, 401, { error: 'Sign in required' })
    return
  }

  if (req.method === 'GET' && url === '/api/applications') {
    send(res, 200, { applications: listApplications() })
    return
  }

  const detail = url.match(/^\/api\/applications\/([^/]+)$/)
  if (req.method === 'GET' && detail) {
    const dir = applicationDir(detail[1])
    const file = dir ? path.join(dir, 'application.json') : ''
    if (!dir || !fs.existsSync(file)) {
      send(res, 404, { error: 'Application not found' })
      return
    }
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    res.end(fs.readFileSync(file))
    return
  }

  const resumeMatch = url.match(/^\/api\/applications\/([^/]+)\/resume$/)
  if (req.method === 'GET' && resumeMatch) {
    const dir = applicationDir(resumeMatch[1])
    const metaPath = dir ? path.join(dir, 'application.json') : ''
    if (!dir || !fs.existsSync(metaPath)) {
      send(res, 404, { error: 'Application not found' })
      return
    }
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as { resumeFileName?: string }
    const ext = resumeExtension(meta.resumeFileName ?? '')
    const resumePath = ext ? path.join(dir, `resume${ext}`) : ''
    if (!ext || !fs.existsSync(resumePath)) {
      send(res, 404, { error: 'Resume not found' })
      return
    }
    const types = {
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }
    const downloadName = path.basename(meta.resumeFileName || `resume${ext}`).replace(/[\r\n"]/g, '')
    res.statusCode = 200
    res.setHeader('Content-Type', types[ext])
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`)
    fs.createReadStream(resumePath).pipe(res)
    return
  }

  if (req.method === 'POST' && url === '/api/applications') {
    const raw = await readBody(req)
    let body: SubmissionBody
    try {
      body = JSON.parse(raw.toString('utf8')) as SubmissionBody
    } catch {
      send(res, 400, { error: 'Invalid JSON' })
      return
    }
    const error = validateSubmission(body)
    if (error || !body.resume?.fileName || !body.resume.dataUrl) {
      send(res, 400, { error: error ?? 'Resume is required' })
      return
    }
    const ext = resumeExtension(body.resume.fileName)
    const base64 = body.resume.dataUrl.includes(',')
      ? body.resume.dataUrl.split(',').slice(1).join(',')
      : body.resume.dataUrl
    const buffer = Buffer.from(base64, 'base64')
    if (!ext || buffer.length === 0 || buffer.length > MAX_RESUME) {
      send(res, 400, { error: 'Resume must be a PDF or Word file under 5MB' })
      return
    }

    const id = randomUUID()
    const dir = path.join(DATA_DIR, id)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, `resume${ext}`), buffer)

    const { resume, ...rest } = body as SubmissionBody & Record<string, unknown>
    const record = {
      id,
      submittedAt: new Date().toISOString(),
      resumeFileName: path.basename(resume?.fileName || `resume${ext}`),
      ...rest,
    }
    fs.writeFileSync(path.join(dir, 'application.json'), JSON.stringify(record, null, 2))
    send(res, 201, { id, submittedAt: record.submittedAt })
    return
  }

  send(res, 404, { error: 'Not found' })
}

function attach(middlewares: Connect.Server, mode: string) {
  middlewares.use((req, res, next) => {
    const url = req.url?.split('?')[0] ?? ''
    if (!url.startsWith('/api/applications') && !url.startsWith('/api/admin')) {
      next()
      return
    }
    handle(req, res, adminPassword(mode)).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : 'Server error'
      if (!res.headersSent) send(res, message === 'Payload too large' ? 413 : 500, { error: message })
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
