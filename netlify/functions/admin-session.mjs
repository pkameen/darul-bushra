import {
  SESSION_COOKIE_NAME,
  getServerAuthConfig,
  jsonResponse,
  parseCookies,
  verifySessionToken,
} from './lib/auth.mjs'

export default async (request) => {
  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  const { signingKey } = getServerAuthConfig()
  const cookies = parseCookies(request.headers.get('cookie') || '')
  const token = cookies[SESSION_COOKIE_NAME]
  const session = verifySessionToken(token, signingKey)

  if (!session) {
    return jsonResponse({ authenticated: false }, 401)
  }

  return jsonResponse({
    authenticated: true,
    token,
    userId: session.userId || '',
    email: session.email || '',
  })
}
