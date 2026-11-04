import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  ADMIN_COOKIE,
  adminPassword,
  hasValidSession,
  MASTER_COOKIE,
  masterPassword,
  passwordsMatch,
  requestIsSecure,
  sessionCookie,
  sessionMaxAge,
  signSession,
  signUploadToken,
  verifyUploadToken,
} from './auth.ts'
import {
  applicationStore,
  isApplicationId,
  resumeExtension,
  storageUnavailable,
  usesBlob,
  type ApplicationRecord,
} from './store.ts'

const MAX_RESUME = 5 * 1024 * 1024

function json(body: unknown, status = 200, extra?: Record<string, string>): Response {
  const response = Response.json(body, { status, headers: extra })
  response.headers.set('Cache-Control', 'no-store')
  return response
}

function filled(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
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
  portal?: { email?: string; password?: string }
  authorization?: { workAuthorized?: string; status?: string }
  preferences?: { targetTitles?: string }
  consent?: boolean
  resume?: { fileName?: string; dataUrl?: string }
}

function validateSubmission(body: SubmissionBody): string | null {
  const personal = body.personal
  const authorization = body.authorization
  const preferences = body.preferences
  if (!personal || !filled(personal.firstName) || !filled(personal.lastName)) return 'Name is required'
  if (!filled(personal.email) || !filled(personal.phone)) return 'Contact details are required'
  if (!filled(personal.city) || !filled(personal.state)) return 'Location is required'
  if (!filled(personal.dateOfBirth)) return 'Date of birth is required'
  if (!body.portal || !filled(body.portal.email) || !filled(body.portal.password)) return 'Application portal login is required'
  if (body.portal.password.trim().length < 8) return 'Application password is too short'
  if (!authorization || !filled(authorization.workAuthorized) || !filled(authorization.status)) {
    return 'Work authorization is required'
  }
  if (!preferences || !filled(preferences.targetTitles)) return 'Target roles are required'
  if (body.consent !== true) return 'Consent is required'
  if (!body.resume || !filled(body.resume.fileName)) return 'Resume is required'
  if (!resumeExtension(body.resume.fileName)) return 'Resume must be a PDF or Word file'
  return null
}

function uploadToken(request: Request): string {
  return request.headers.get('x-upload-token') ?? ''
}

function canManageUpload(request: Request, id: string): boolean {
  const password = adminPassword()
  if (!password) return false
  if (hasValidSession(request, password)) return true
  return verifyUploadToken(password, id, uploadToken(request))
}

async function readJson(request: Request): Promise<unknown> {
  const text = await request.text()
  if (!text) return {}
  return JSON.parse(text) as unknown
}

export async function handleApi(request: Request): Promise<Response> {
  try {
    return await route(request)
  } catch (error) {
    console.error(error)
    return json({ error: 'Server error' }, 500)
  }
}

async function route(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const pathname = url.pathname
  const method = request.method
  const password = adminPassword()

  if (method === 'GET' && pathname === '/api/admin/session') {
    return json({ ok: hasValidSession(request, password), configured: password.length > 0 })
  }

  if (method === 'POST' && pathname === '/api/admin/login') {
    if (!password) return json({ error: 'Admin sign-in is not configured.' }, 503)
    let submitted = ''
    try {
      const body = await readJson(request) as { password?: unknown }
      submitted = typeof body.password === 'string' ? body.password : ''
    } catch {
      return json({ error: 'Invalid JSON' }, 400)
    }
    if (!passwordsMatch(submitted, password)) return json({ error: 'Incorrect password' }, 401)
    const expiresAt = Date.now() + sessionMaxAge * 1000
    return json({ ok: true }, 200, {
      'Set-Cookie': sessionCookie(ADMIN_COOKIE, signSession(password, expiresAt), sessionMaxAge, requestIsSecure(request)),
    })
  }

  if (method === 'POST' && pathname === '/api/admin/logout') {
    return json({ ok: true }, 200, {
      'Set-Cookie': sessionCookie(ADMIN_COOKIE, '', 0, requestIsSecure(request)),
    })
  }

  const masterResponse = await routeMaster(request, pathname, method)
  if (masterResponse) return masterResponse

  if (method === 'POST' && pathname === '/api/blob-upload') {
    if (!usesBlob()) return json({ error: 'Resume upload is not available.' }, 404)
    let body: HandleUploadBody
    try {
      body = await readJson(request) as HandleUploadBody
    } catch {
      return json({ error: 'Invalid JSON' }, 400)
    }
    try {
      const result = await handleUpload({
        request,
        body,
        onBeforeGenerateToken: async (blobPath, clientPayload) => {
          let payload: { id?: string; uploadToken?: string } = {}
          try {
            payload = JSON.parse(clientPayload || '{}') as { id?: string; uploadToken?: string }
          } catch {
            throw new Error('Upload is not authorized')
          }
          const id = payload.id ?? ''
          if (!isApplicationId(id) || !verifyUploadToken(password, id, payload.uploadToken ?? '')) {
            throw new Error('Upload is not authorized')
          }
          const record = await applicationStore().readApplication(id)
          const ext = resumeExtension(record?.resumeFileName ?? '')
          if (!record || !ext || blobPath !== `applications/${id}/resume${ext}`) {
            throw new Error('Unexpected resume path')
          }
          return {
            allowedContentTypes: [
              'application/pdf',
              'application/msword',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
              'application/octet-stream',
            ],
            maximumSizeInBytes: MAX_RESUME,
            addRandomSuffix: false,
            allowOverwrite: true,
            tokenPayload: id,
          }
        },
      })
      return json(result)
    } catch (error) {
      console.error(error)
      const message = error instanceof Error ? error.message : 'Could not start the resume upload'
      const rejected = /not authorized|Unexpected resume path/i.test(message)
      return json({ error: rejected ? message : 'Could not start the resume upload' }, rejected ? 400 : 500)
    }
  }

  if (method === 'GET' && pathname.startsWith('/api/applications')) {
    if (!password || !hasValidSession(request, password)) return json({ error: 'Sign in required' }, 401)
  }

  if (method === 'GET' && pathname === '/api/applications') {
    const applications = await applicationStore().list()
    return json({ applications })
  }

  const hideMatch = pathname.match(/^\/api\/applications\/([^/]+)\/hide$/)
  if (hideMatch && method === 'POST') {
    if (!password || !hasValidSession(request, password)) return json({ error: 'Sign in required' }, 401)
    const id = decodeURIComponent(hideMatch[1] ?? '')
    if (!isApplicationId(id)) return json({ error: 'Application not found' }, 404)
    const record = await applicationStore().readApplication(id)
    if (!record) return json({ error: 'Application not found' }, 404)
    if (!record.hiddenAt) {
      await applicationStore().saveApplication({ ...record, hiddenAt: new Date().toISOString() })
    }
    return json({ ok: true })
  }

  const resumeMatch = pathname.match(/^\/api\/applications\/([^/]+)\/resume$/)
  if (resumeMatch) {
    const id = decodeURIComponent(resumeMatch[1] ?? '')
    if (!isApplicationId(id)) return json({ error: 'Application not found' }, 404)
    if (method === 'GET') {
      const record = await applicationStore().readApplication(id)
      if (!record || record.hiddenAt) return json({ error: 'Application not found' }, 404)
      const resume = await applicationStore().readResume(id, record.resumeFileName)
      if (!resume) return json({ error: 'Resume not found' }, 404)
      const headers = new Headers({
        'Content-Type': resume.contentType,
        'Content-Disposition': `attachment; filename="${resume.downloadName}"`,
        'Cache-Control': 'no-store',
      })
      return new Response(resume.body, { status: 200, headers })
    }
    if (method === 'PUT') {
      if (storageUnavailable()) return json({ error: 'Application storage is not configured yet.' }, 503)
      if (!canManageUpload(request, id)) return json({ error: 'Upload is not authorized' }, 401)
      const record = await applicationStore().readApplication(id)
      const ext = resumeExtension(record?.resumeFileName ?? '')
      if (!record || !ext) return json({ error: 'Application not found' }, 404)
      const bytes = new Uint8Array(await request.arrayBuffer())
      if (bytes.byteLength === 0 || bytes.byteLength > MAX_RESUME) {
        return json({ error: 'Resume must be a PDF or Word file under 5MB' }, 400)
      }
      await applicationStore().saveResume(id, ext, bytes)
      return json({ ok: true })
    }
  }

  const detailMatch = pathname.match(/^\/api\/applications\/([^/]+)$/)
  if (detailMatch) {
    const id = decodeURIComponent(detailMatch[1] ?? '')
    if (!isApplicationId(id)) return json({ error: 'Application not found' }, 404)
    if (method === 'GET') {
      const record = await applicationStore().readApplication(id)
      if (!record || record.hiddenAt) return json({ error: 'Application not found' }, 404)
      return json(record)
    }
    if (method === 'DELETE') {
      if (!canManageUpload(request, id)) return json({ error: 'Upload is not authorized' }, 401)
      const record = await applicationStore().readApplication(id)
      await applicationStore().deleteApplication(id, record?.resumeFileName ?? '')
      return json({ ok: true })
    }
  }

  if (method === 'POST' && pathname === '/api/applications') {
    if (!password) return json({ error: 'Admin sign-in is not configured.' }, 503)
    if (storageUnavailable()) return json({ error: 'Application storage is not configured yet.' }, 503)
    let body: SubmissionBody
    try {
      body = await readJson(request) as SubmissionBody
    } catch {
      return json({ error: 'Invalid JSON' }, 400)
    }
    const error = validateSubmission(body)
    const fileName = body.resume?.fileName
    if (error || !fileName) return json({ error: error ?? 'Resume is required' }, 400)
    const ext = resumeExtension(fileName)
    if (!ext) return json({ error: 'Resume must be a PDF or Word file' }, 400)

    const id = randomUUID()
    const { resume: _resume, ...rest } = body
    const record: ApplicationRecord & Record<string, unknown> = {
      ...rest,
      id,
      submittedAt: new Date().toISOString(),
      resumeFileName: path.basename(fileName).replace(/[\r\n"]/g, ''),
    }
    await applicationStore().saveApplication(record)
    return json({
      id,
      submittedAt: record.submittedAt,
      uploadToken: signUploadToken(password, id),
      resumeUpload: usesBlob() ? 'blob' : 'direct',
    }, 201)
  }

  return json({ error: 'Not found' }, 404)
}

function masterAllowed(request: Request): boolean {
  const password = masterPassword()
  return Boolean(password) && hasValidSession(request, password, MASTER_COOKIE)
}

async function resumeDownload(id: string, fileName: string): Promise<Response> {
  const resume = await applicationStore().readResume(id, fileName)
  if (!resume) return json({ error: 'Resume not found' }, 404)
  return new Response(resume.body, {
    status: 200,
    headers: {
      'Content-Type': resume.contentType,
      'Content-Disposition': `attachment; filename="${resume.downloadName}"`,
      'Cache-Control': 'no-store',
    },
  })
}

async function routeMaster(request: Request, pathname: string, method: string): Promise<Response | null> {
  if (!pathname.startsWith('/api/master')) return null
  const password = masterPassword()

  if (method === 'GET' && pathname === '/api/master/session') {
    return json({ ok: masterAllowed(request), configured: password.length > 0 })
  }

  if (method === 'POST' && pathname === '/api/master/login') {
    if (!password) return json({ error: 'Master sign-in is not configured.' }, 503)
    let submitted = ''
    try {
      const body = await readJson(request) as { password?: unknown }
      submitted = typeof body.password === 'string' ? body.password : ''
    } catch {
      return json({ error: 'Invalid JSON' }, 400)
    }
    if (!passwordsMatch(submitted, password)) return json({ error: 'Incorrect password' }, 401)
    const expiresAt = Date.now() + sessionMaxAge * 1000
    return json({ ok: true }, 200, {
      'Set-Cookie': sessionCookie(MASTER_COOKIE, signSession(password, expiresAt), sessionMaxAge, requestIsSecure(request)),
    })
  }

  if (method === 'POST' && pathname === '/api/master/logout') {
    return json({ ok: true }, 200, {
      'Set-Cookie': sessionCookie(MASTER_COOKIE, '', 0, requestIsSecure(request)),
    })
  }

  if (!masterAllowed(request)) return json({ error: 'Sign in required' }, 401)

  if (method === 'GET' && pathname === '/api/master/backups') {
    const backups = await applicationStore().list('hidden')
    return json({ backups })
  }

  const resumeMatch = pathname.match(/^\/api\/master\/backups\/([^/]+)\/resume$/)
  if (resumeMatch && method === 'GET') {
    const id = decodeURIComponent(resumeMatch[1] ?? '')
    const record = isApplicationId(id) ? await applicationStore().readApplication(id) : null
    if (!record?.hiddenAt) return json({ error: 'Backup not found' }, 404)
    return resumeDownload(id, record.resumeFileName)
  }

  const detailMatch = pathname.match(/^\/api\/master\/backups\/([^/]+)$/)
  if (detailMatch) {
    const id = decodeURIComponent(detailMatch[1] ?? '')
    if (!isApplicationId(id)) return json({ error: 'Backup not found' }, 404)
    const record = await applicationStore().readApplication(id)
    if (!record?.hiddenAt) return json({ error: 'Backup not found' }, 404)
    if (method === 'GET') return json(record)
    if (method === 'DELETE') {
      await applicationStore().deleteApplication(id, record.resumeFileName)
      return json({ ok: true })
    }
  }

  return json({ error: 'Not found' }, 404)
}
