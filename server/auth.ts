import { createHmac, timingSafeEqual } from 'node:crypto'

export const ADMIN_COOKIE = 'weapply_admin'
export const MASTER_COOKIE = 'weapply_master'
const SESSION_SECONDS = 60 * 60 * 12
const UPLOAD_SECONDS = 30 * 60

export function adminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim()
}

export function masterPassword(): string {
  return (process.env.MASTER_PASSWORD || '').trim()
}

function sessionKey(password: string): string {
  return createHmac('sha256', 'weapply-admin-session').update(password).digest('hex')
}

export function passwordsMatch(input: string, expected: string): boolean {
  const left = createHmac('sha256', 'weapply-admin-login').update(input).digest()
  const right = createHmac('sha256', 'weapply-admin-login').update(expected).digest()
  return timingSafeEqual(left, right)
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export function signSession(password: string, expiresAt: number): string {
  const payload = String(expiresAt)
  const signature = createHmac('sha256', sessionKey(password)).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export function readCookie(header: string | null, name: string): string | null {
  if (!header) return null
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return null
}

export function hasValidSession(request: Request, password: string, cookieName = ADMIN_COOKIE): boolean {
  if (!password) return false
  const token = readCookie(request.headers.get('cookie'), cookieName)
  if (!token) return false
  const [expiresRaw, signature] = token.split('.')
  const expiresAt = Number(expiresRaw)
  if (!expiresRaw || !signature || !Number.isFinite(expiresAt) || expiresAt < Date.now()) return false
  const expected = createHmac('sha256', sessionKey(password)).update(expiresRaw).digest('base64url')
  return safeEqual(signature, expected)
}

export function signUploadToken(password: string, id: string): string {
  const expiresAt = Date.now() + UPLOAD_SECONDS * 1000
  const payload = `${id}.${expiresAt}`
  const signature = createHmac('sha256', sessionKey(password)).update(`upload.${payload}`).digest('base64url')
  return `${payload}.${signature}`
}

export function verifyUploadToken(password: string, id: string, token: string): boolean {
  if (!password || !token) return false
  const parts = token.split('.')
  if (parts.length !== 3) return false
  const [tokenId, expiresRaw, signature] = parts
  const expiresAt = Number(expiresRaw)
  if (tokenId !== id || !expiresRaw || !signature || !Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    return false
  }
  const expected = createHmac('sha256', sessionKey(password)).update(`upload.${tokenId}.${expiresRaw}`).digest('base64url')
  return safeEqual(signature, expected)
}

export function sessionCookie(name: string, token: string, maxAge: number, secure: boolean): string {
  const parts = [
    `${name}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAge}`,
  ]
  if (secure) parts.push('Secure')
  return parts.join('; ')
}

export function requestIsSecure(request: Request): boolean {
  const forwarded = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()
  if (forwarded) return forwarded === 'https'
  return new URL(request.url).protocol === 'https:'
}

export const sessionMaxAge = SESSION_SECONDS
