import crypto from 'node:crypto'

export const SESSION_COOKIE_NAME = 'db_admin_session'
export const SESSION_TTL_SECONDS = 3600

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  })
}

export function timingSafeCompare(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest()
  const hashB = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(hashA, hashB)
}

function readServerEnv(name) {
  const netlifyEnv = typeof globalThis !== 'undefined' ? globalThis.Netlify?.env : undefined
  const netlifyVal =
    netlifyEnv && typeof netlifyEnv.get === 'function' ? netlifyEnv.get(name) : undefined
  return String(netlifyVal ?? process.env[name] ?? '').trim()
}

export function getServerAuthConfig() {
  const configuredPassword = readServerEnv('ADMIN_PASSWORD')
  const configuredUserId = readServerEnv('ADMIN_USER_ID') || 'darulbushra admin'
  const configuredEmail = readServerEnv('ADMIN_EMAIL')
  const explicitSecret = readServerEnv('ADMIN_SESSION_SECRET')

  const signingKey = explicitSecret
    ? crypto.createHash('sha256').update(explicitSecret).digest()
    : configuredPassword
      ? crypto
          .createHmac('sha256', 'darul-bushra-admin-session-v1')
          .update(`${configuredUserId}:${configuredPassword}`)
          .digest()
      : null

  return {
    configuredPassword,
    configuredUserId,
    configuredEmail,
    signingKey,
  }
}

export function parseCookies(cookieHeader) {
  const result = {}
  if (!cookieHeader || typeof cookieHeader !== 'string') return result
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const val = part.slice(idx + 1).trim()
    if (key) result[key] = decodeURIComponent(val)
  }
  return result
}

export function signSessionToken(payloadObj, signingKey) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url')
  const sig = crypto.createHmac('sha256', signingKey).update(payload).digest('base64url')
  return `${payload}.${sig}`
}

export function verifySessionToken(token, signingKey) {
  if (!token || !signingKey || typeof token !== 'string') return null
  const dotIdx = token.indexOf('.')
  if (dotIdx <= 0) return null
  const payload = token.slice(0, dotIdx)
  const sig = token.slice(dotIdx + 1)
  const expectedSig = crypto.createHmac('sha256', signingKey).update(payload).digest('base64url')
  const bufA = Buffer.from(sig)
  const bufB = Buffer.from(expectedSig)
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (parsed?.role !== 'admin' || !parsed?.exp || Date.now() > parsed.exp) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function buildCookieHeader(request, value, maxAgeSeconds) {
  const proto = request.headers.get('x-forwarded-proto') || ''
  const isHttps = request.url.startsWith('https://') || proto === 'https'
  const secureFlag = isHttps ? '; Secure' : ''
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(value)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}${secureFlag}`
}
