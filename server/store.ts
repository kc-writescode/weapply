import { del, get, list, put } from '@vercel/blob'
import fs from 'node:fs/promises'
import path from 'node:path'

const DATA_DIR = path.resolve('data/applications')
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export interface ApplicationSummary {
  id: string
  submittedAt: string
  name: string
  email: string
  phone: string
  targetTitles: string
  location: string
  resumeFileName: string
  hiddenAt?: string
}

export interface ApplicationRecord {
  id: string
  submittedAt: string
  resumeFileName: string
  hiddenAt?: string
  personal?: {
    firstName?: string
    lastName?: string
    email?: string
    phone?: string
    city?: string
    state?: string
  }
  preferences?: { targetTitles?: string }
}

export function usesBlob(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN)
}

export function storageUnavailable(): boolean {
  return Boolean(process.env.VERCEL) && !process.env.BLOB_READ_WRITE_TOKEN
}

export function isApplicationId(id: string): boolean {
  return ID_RE.test(id)
}

export function resumeExtension(fileName: string): '.pdf' | '.doc' | '.docx' | null {
  const ext = path.extname(fileName).toLowerCase()
  if (ext === '.pdf' || ext === '.doc' || ext === '.docx') return ext
  return null
}

export function resumeContentType(ext: '.pdf' | '.doc' | '.docx'): string {
  const types = {
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  }
  return types[ext]
}

function summaryFrom(record: ApplicationRecord): ApplicationSummary {
  const personal = record.personal ?? {}
  return {
    id: record.id,
    submittedAt: record.submittedAt ?? '',
    name: [personal.firstName, personal.lastName].filter(Boolean).join(' '),
    email: personal.email ?? '',
    phone: personal.phone ?? '',
    targetTitles: record.preferences?.targetTitles ?? '',
    location: [personal.city, personal.state].filter(Boolean).join(', '),
    resumeFileName: record.resumeFileName ?? '',
    hiddenAt: record.hiddenAt,
  }
}

function applicationDir(id: string): string | null {
  if (!isApplicationId(id)) return null
  const dir = path.resolve(DATA_DIR, id)
  if (!dir.startsWith(DATA_DIR + path.sep)) return null
  return dir
}

function jsonPath(id: string): string {
  return `applications/${id}/application.json`
}

function resumePath(id: string, ext: string): string {
  return `applications/${id}/resume${ext}`
}

async function readBlobText(pathname: string): Promise<string | null> {
  try {
    const result = await get(pathname, { access: 'private', useCache: false })
    if (!result || result.statusCode !== 200) return null
    return await new Response(result.stream).text()
  } catch (error) {
    console.error(error)
    return null
  }
}

const store = {
  async saveApplication(record: ApplicationRecord & Record<string, unknown>): Promise<void> {
    const body = JSON.stringify(record, null, 2)
    if (usesBlob()) {
      await put(jsonPath(record.id), body, {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
        cacheControlMaxAge: 60,
      })
      return
    }
    const dir = applicationDir(record.id)
    if (!dir) throw new Error('Invalid application id')
    await fs.mkdir(dir, { recursive: true })
    await fs.writeFile(path.join(dir, 'application.json'), body)
  },

  async saveResume(id: string, ext: '.pdf' | '.doc' | '.docx', bytes: Uint8Array): Promise<void> {
    if (usesBlob()) {
      await put(resumePath(id, ext), Buffer.from(bytes), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: resumeContentType(ext),
        cacheControlMaxAge: 60,
      })
      return
    }
    const dir = applicationDir(id)
    if (!dir) throw new Error('Invalid application id')
    await fs.mkdir(dir, { recursive: true })
    await fs.writeFile(path.join(dir, `resume${ext}`), bytes)
  },

  async list(scope: 'active' | 'hidden' = 'active'): Promise<ApplicationSummary[]> {
    const include = (record: ApplicationRecord) => (scope === 'hidden') === Boolean(record.hiddenAt)
    if (usesBlob()) {
      const records: ApplicationSummary[] = []
      let cursor: string | undefined
      do {
        const page = await list({ prefix: 'applications/', cursor, limit: 1000 })
        const jsonBlobs = page.blobs.filter((blob) => blob.pathname.endsWith('/application.json'))
        const parsed = await Promise.all(jsonBlobs.map(async (blob) => {
          const text = await readBlobText(blob.pathname)
          if (!text) return null
          try {
            const record = JSON.parse(text) as ApplicationRecord
            if (!include(record)) return null
            return summaryFrom(record)
          } catch (error) {
            console.error(error)
            return null
          }
        }))
        for (const entry of parsed) {
          if (entry) records.push(entry)
        }
        cursor = page.hasMore ? page.cursor : undefined
      } while (cursor)
      return records.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    }

    let entries: string[] = []
    try {
      entries = await fs.readdir(DATA_DIR)
    } catch {
      return []
    }
    const records = await Promise.all(entries.filter(isApplicationId).map(async (id) => {
      const record = await store.readApplication(id)
      if (!record || !include(record)) return null
      return summaryFrom(record)
    }))
    return records.filter((entry) => entry !== null).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
  },

  async readApplication(id: string): Promise<(ApplicationRecord & Record<string, unknown>) | null> {
    if (!isApplicationId(id)) return null
    if (usesBlob()) {
      const text = await readBlobText(jsonPath(id))
      if (!text) return null
      try {
        return JSON.parse(text) as ApplicationRecord & Record<string, unknown>
      } catch (error) {
        console.error(error)
        return null
      }
    }
    const dir = applicationDir(id)
    if (!dir) return null
    try {
      const text = await fs.readFile(path.join(dir, 'application.json'), 'utf8')
      return JSON.parse(text) as ApplicationRecord & Record<string, unknown>
    } catch {
      return null
    }
  },

  async readResume(id: string, fileName: string): Promise<{ body: Uint8Array | ReadableStream<Uint8Array>; contentType: string; downloadName: string } | null> {
    const ext = resumeExtension(fileName)
    if (!ext || !isApplicationId(id)) return null
    const downloadName = path.basename(fileName).replace(/[\r\n"]/g, '') || `resume${ext}`
    if (usesBlob()) {
      try {
        const result = await get(resumePath(id, ext), { access: 'private', useCache: false })
        if (!result || result.statusCode !== 200) return null
        return { body: result.stream, contentType: result.blob.contentType || resumeContentType(ext), downloadName }
      } catch (error) {
        console.error(error)
        return null
      }
    }
    const dir = applicationDir(id)
    if (!dir) return null
    try {
      const body = await fs.readFile(path.join(dir, `resume${ext}`))
      return { body, contentType: resumeContentType(ext), downloadName }
    } catch {
      return null
    }
  },

  async deleteApplication(id: string, fileName = ''): Promise<void> {
    if (!isApplicationId(id)) return
    if (usesBlob()) {
      const ext = resumeExtension(fileName)
      const targets = [jsonPath(id)]
      if (ext) targets.push(resumePath(id, ext))
      try {
        const page = await list({ prefix: `applications/${id}/`, limit: 1000 })
        const extra = page.blobs.map((blob) => blob.pathname)
        await del([...new Set([...targets, ...extra])])
      } catch (error) {
        console.error(error)
      }
      return
    }
    const dir = applicationDir(id)
    if (!dir) return
    await fs.rm(dir, { recursive: true, force: true })
  },
}

export function applicationStore() {
  return store
}
