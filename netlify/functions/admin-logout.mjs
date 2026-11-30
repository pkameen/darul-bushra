import { buildCookieHeader, jsonResponse } from './lib/auth.mjs'

export default async (request) => {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': buildCookieHeader(request, '', 0) }
  )
}
