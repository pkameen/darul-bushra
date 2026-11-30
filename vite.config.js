import crypto from 'node:crypto'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const SESSION_COOKIE_NAME = 'db_admin_session'
const SESSION_TTL_MS = 3600_000

function timingSafeCompare(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest()
  const hashB = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(hashA, hashB)
}

  function parseCookies(cookieHeader) {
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

  function signSessionToken(payloadObj, sessionSecret) {
    const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url')
    const sig = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url')
    return `${payload}.${sig}`
  }

  function verifySessionToken(token, sessionSecret) {
    if (!token || typeof token !== 'string') return null
    const dotIdx = token.indexOf('.')
    if (dotIdx <= 0) return null
    const payload = token.slice(0, dotIdx)
    const sig = token.slice(dotIdx + 1)
    const expectedSig = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url')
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

  function createAdminLoginMiddleware(configuredPassword, configuredEmail, configuredUserId) {
    const sessionSecret = crypto.randomBytes(32)

    return (req, res, next) => {
        const pathname = (req.url || '').split('?')[0]

        if (pathname === '/api/admin-session') {
          if (req.method !== 'GET') {
            res.statusCode = 405
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Method not allowed' }))
            return
          }
          const cookies = parseCookies(req.headers.cookie)
          const token = cookies[SESSION_COOKIE_NAME]
          const session = verifySessionToken(token, sessionSecret)
          res.setHeader('Content-Type', 'application/json')
          if (!session) {
            res.statusCode = 401
            res.end(JSON.stringify({ authenticated: false }))
            return
          }
          res.statusCode = 200
          res.end(
            JSON.stringify({
              authenticated: true,
              token,
              userId: session.userId || '',
              email: session.email || '',
            })
          )
          return
        }

        if (pathname === '/api/admin-logout') {
          res.setHeader('Content-Type', 'application/json')
          res.setHeader(
            'Set-Cookie',
            `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
          )
          res.statusCode = 200
          res.end(JSON.stringify({ ok: true }))
          return
        }

        if (pathname !== '/api/admin-login') {
          return next()
        }

        if (req.method !== 'POST') {
          res.statusCode = 405
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }

        let body = ''
        req.on('data', (chunk) => {
          body += chunk
          if (body.length > 8192) {
            req.destroy()
          }
        })

        req.on('end', () => {
          res.setHeader('Content-Type', 'application/json')

          if (!configuredPassword) {
            res.statusCode = 500
            res.end(JSON.stringify({ error: 'Server admin password is not configured.' }))
            return
          }

          let parsed = {}
          try {
            parsed = JSON.parse(body || '{}')
          } catch {
            res.statusCode = 400
            res.end(JSON.stringify({ error: 'Invalid request body.' }))
            return
          }

            const rawIdentifier =
              typeof parsed.userId === 'string'
                ? parsed.userId.trim()
                : typeof parsed.email === 'string'
                  ? parsed.email.trim()
                  : ''
            const candidateIdentifier = rawIdentifier.toLowerCase()
            const candidatePassword = typeof parsed.password === 'string' ? parsed.password : ''

            const identifierMatches = configuredUserId
              ? timingSafeCompare(candidateIdentifier, configuredUserId.toLowerCase())
              : !configuredEmail ||
                timingSafeCompare(candidateIdentifier, configuredEmail.toLowerCase())

            if (!rawIdentifier || !identifierMatches) {
              res.statusCode = 401
              res.end(JSON.stringify({ error: 'Incorrect User ID or password.' }))
              return
            }

            if (!candidatePassword || !timingSafeCompare(candidatePassword, configuredPassword)) {
              res.statusCode = 401
              res.end(JSON.stringify({ error: 'Incorrect User ID or password.' }))
              return
            }

            const issuedAt = Date.now()
            const expiresAt = issuedAt + SESSION_TTL_MS
            const token = signSessionToken(
              {
                role: 'admin',
                userId: rawIdentifier,
                email: configuredEmail || '',
                iat: issuedAt,
                exp: expiresAt,
              },
              sessionSecret
            )

            res.setHeader(
              'Set-Cookie',
              `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
            )
            res.statusCode = 200
            res.end(JSON.stringify({ token, userId: rawIdentifier, expiresAt }))
          })
      }
    }

    function adminAuthPlugin(mode) {
      const env = loadEnv(mode, process.cwd(), '')
      const configuredPassword = (env.ADMIN_PASSWORD || '').trim()
      const configuredEmail = (env.ADMIN_EMAIL || '').trim()
      const configuredUserId = (env.ADMIN_USER_ID || 'darulbushra admin').trim()
      const middleware = createAdminLoginMiddleware(
        configuredPassword,
        configuredEmail,
        configuredUserId
      )

      return {
        name: 'darul-bushra-admin-auth',
        configureServer(server) {
          server.middlewares.use(middleware)
        },
        configurePreviewServer(server) {
          server.middlewares.use(middleware)
        },
      }
    }

    // https://vite.dev/config/
    export default defineConfig(({ mode }) => ({
      plugins: [react(), adminAuthPlugin(mode)],
    }))
