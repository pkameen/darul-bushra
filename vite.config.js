import crypto from 'node:crypto'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

function timingSafeCompare(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest()
  const hashB = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(hashA, hashB)
}

function createAdminLoginMiddleware(configuredPassword) {
  const sessionSecret = crypto.randomBytes(32)

  return (req, res, next) => {
    if (req.url !== '/api/admin-login') {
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

      const candidate = typeof parsed.password === 'string' ? parsed.password : ''
      if (!candidate || !timingSafeCompare(candidate, configuredPassword)) {
        res.statusCode = 401
        res.end(JSON.stringify({ error: 'Incorrect admin password.' }))
        return
      }

      const issuedAt = Date.now()
      const payload = Buffer.from(JSON.stringify({ role: 'admin', iat: issuedAt })).toString('base64url')
      const sig = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url')

      res.statusCode = 200
      res.end(JSON.stringify({ token: `${payload}.${sig}`, expiresAt: issuedAt + 3600_000 }))
    })
  }
}

function adminAuthPlugin(mode) {
  const env = loadEnv(mode, process.cwd(), '')
  const configuredPassword = (env.ADMIN_PASSWORD || '').trim()
  const middleware = createAdminLoginMiddleware(configuredPassword)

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
