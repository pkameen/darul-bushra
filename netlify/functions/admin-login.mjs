import {
  SESSION_TTL_SECONDS,
  buildCookieHeader,
  getServerAuthConfig,
  jsonResponse,
  signSessionToken,
  timingSafeCompare,
} from './lib/auth.mjs'

export default async (request) => {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  const { configuredPassword, configuredUserId, configuredEmail, signingKey } =
    getServerAuthConfig()

  if (!configuredPassword || !signingKey) {
    return jsonResponse(
      {
        error:
          'Server admin password is not configured. Add ADMIN_PASSWORD (and optional ADMIN_USER_ID) in Netlify Environment variables and redeploy.',
      },
      500
    )
  }

  let parsed = {}
  try {
    parsed = await request.json()
  } catch {
    return jsonResponse({ error: 'Invalid request body.' }, 400)
  }

  const rawIdentifier =
    typeof parsed?.userId === 'string'
      ? parsed.userId.trim()
      : typeof parsed?.email === 'string'
        ? parsed.email.trim()
        : ''
  const candidateIdentifier = rawIdentifier.toLowerCase()
  const candidatePassword = typeof parsed?.password === 'string' ? parsed.password : ''

  const identifierMatches = configuredUserId
    ? timingSafeCompare(candidateIdentifier, configuredUserId.toLowerCase())
    : !configuredEmail || timingSafeCompare(candidateIdentifier, configuredEmail.toLowerCase())

  if (!rawIdentifier || !identifierMatches) {
    return jsonResponse({ error: 'Incorrect User ID or password.' }, 401)
  }

  if (!candidatePassword || !timingSafeCompare(candidatePassword, configuredPassword)) {
    return jsonResponse({ error: 'Incorrect User ID or password.' }, 401)
  }

  const issuedAt = Date.now()
  const expiresAt = issuedAt + SESSION_TTL_SECONDS * 1000
  const token = signSessionToken(
    {
      role: 'admin',
      userId: rawIdentifier,
      email: configuredEmail || '',
      iat: issuedAt,
      exp: expiresAt,
    },
    signingKey
  )

  return jsonResponse(
    { token, userId: rawIdentifier, expiresAt },
    200,
    { 'Set-Cookie': buildCookieHeader(request, token, SESSION_TTL_SECONDS) }
  )
}
