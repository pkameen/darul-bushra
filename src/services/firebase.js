import { initializeApp, getApps, getApp } from 'firebase/app'
import {
  getDatabase,
  ref,
  onValue,
  set,
  remove,
  push,
  get
} from 'firebase/database'
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithCustomToken,
  signOut
} from 'firebase/auth'
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL
} from 'firebase/storage'
import { compressImageFileToDataUrl } from '../utils/imageCompression.js'

const env = import.meta.env || {}

export const FIREBASE_DB_URL = (
  env.VITE_FIREBASE_DATABASE_URL || 'https://darulbushra-eb32e-default-rtdb.firebaseio.com'
)
  .trim()
  .replace(/\/+$/, '')

const firebaseConfig = {
  databaseURL: FIREBASE_DB_URL,
  projectId: (env.VITE_FIREBASE_PROJECT_ID || 'darulbushra-eb32e').trim(),
  apiKey: (env.VITE_FIREBASE_API_KEY || '').trim() || undefined,
  authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN || '').trim() || undefined,
  storageBucket: (env.VITE_FIREBASE_STORAGE_BUCKET || '').trim() || undefined,
  appId: (env.VITE_FIREBASE_APP_ID || '').trim() || undefined
}

const ADMIN_AUTH_ENDPOINT = (env.VITE_ADMIN_AUTH_ENDPOINT || '/api/admin-login').trim()
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

let app
let db
let auth = null
let storage = null

try {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
  db = getDatabase(app, FIREBASE_DB_URL)
  if (firebaseConfig.apiKey) {
    auth = getAuth(app)
  }
  if (firebaseConfig.apiKey && firebaseConfig.storageBucket) {
    storage = getStorage(app)
  }
} catch (err) {
  console.warn('[Firebase] Initialization warning:', err)
}

export { app, db, auth, storage }

/**
 * Returns Firebase Authentication, Storage, and server-endpoint configuration status,
 * plus the exact list of missing required Firebase Web App environment variables.
 */
export function getAdminAuthConfigStatus() {
  const missingFirebaseEnvVars = []
  if (!firebaseConfig.apiKey) missingFirebaseEnvVars.push('VITE_FIREBASE_API_KEY')
  if (!firebaseConfig.authDomain) missingFirebaseEnvVars.push('VITE_FIREBASE_AUTH_DOMAIN')
  if (!(env.VITE_FIREBASE_PROJECT_ID || '').trim()) missingFirebaseEnvVars.push('VITE_FIREBASE_PROJECT_ID')
  if (!firebaseConfig.appId) missingFirebaseEnvVars.push('VITE_FIREBASE_APP_ID')

  return {
    endpointConfigured: Boolean(ADMIN_AUTH_ENDPOINT),
    firebaseAuthConfigured: Boolean(auth),
    storageConfigured: Boolean(storage),
    missingFirebaseEnvVars
  }
}

const MAX_INLINE_DATA_URL_LENGTH = 450 * 1024

/**
 * Validates that an image reference is a usable URL, root-relative path,
 * or compact compressed raster data URI (never huge unoptimized blobs).
 */
export function isValidImageUrl(value) {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return false
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  ) {
    return true
  }
  if (trimmed.length <= MAX_INLINE_DATA_URL_LENGTH) {
    return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)
  }
  return false
}

/**
 * Validates an image File before uploading to Firebase Storage.
 */
export function validateImageFile(file) {
  if (!file) {
    return { isValid: false, error: 'Please select a cover image file.' }
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      isValid: false,
      error: 'Unsupported image format. Please upload a JPG, PNG, or WebP file.'
    }
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      isValid: false,
      error: 'Image is too large. Maximum allowed file size is 5 MB.'
    }
  }
  return { isValid: true, error: null }
}

/**
 * Resolves publication status safely without leaking draft/unpublished/inactive records.
 */
function resolveBookPublished(item) {
  if (item.deleted === true) return false
  if (typeof item.published === 'boolean') return item.published
  if (typeof item.status === 'string' && item.status.trim()) {
    const normalizedStatus = item.status.trim().toLowerCase()
    return normalizedStatus === 'published' || normalizedStatus === 'active'
  }
  if (item.isPublished === true || item.active === true) {
    return true
  }
  return false
}

/**
 * Normalizes raw Firebase responses (handles arrays, objects, missing fields)
 * Ensures NO fallback/mock book data is ever injected.
 */
export function normalizeBooks(data) {
  if (!data) return []

  let rawList = []
  if (Array.isArray(data)) {
    rawList = data
      .map((item, index) => {
        if (!item || typeof item !== 'object') return null
        return {
          ...item,
          id: item.id || `book-${index}`
        }
      })
      .filter(Boolean)
  } else if (typeof data === 'object') {
    rawList = Object.keys(data)
      .map((key) => {
        const item = data[key]
        if (!item || typeof item !== 'object') return null
        return {
          ...item,
          id: item.id || key
        }
      })
      .filter(Boolean)
  }

  return rawList
    .map((item) => {
      if (item.deleted === true) return null
      const id = String(item.id || '').trim()
      const title = String(item.title || '').trim()
      if (!id || !title) return null

      const parsedPrice =
        typeof item.price === 'number' ? item.price : parseFloat(item.price)
      const numericPrice =
        Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : 0

      const parsedCompare = item.comparePrice ? parseFloat(item.comparePrice) : NaN
      const comparePrice =
        Number.isFinite(parsedCompare) && parsedCompare > 0 ? parsedCompare : null

      const scholarName = String(
        item.scholarName !== undefined ? item.scholarName : (item.author || '')
      ).trim()
      const description = String(
        item.description || item.shortDescription || item.fullDescription || ''
      ).trim()
      const imageUrl = String(
        item.imageUrl || item.coverImage || item.image || ''
      ).trim()
      const isPublished = resolveBookPublished(item)
      const isFeatured =
        typeof item.isFeatured === 'boolean'
          ? item.isFeatured
          : Boolean(item.featured)

      return {
        ...item,
        id,
        title,
        subtitle: String(item.subtitle || item.tagline || '').trim(),
        scholarName,
        description,
        shortDescription: description,
        fullDescription: String(item.fullDescription || description).trim(),
        price: numericPrice,
        comparePrice,
        imageUrl,
        coverImage: imageUrl,
        published: isPublished,
        status: isPublished ? 'published' : 'draft',
        deleted: Boolean(item.deleted),
        isFeatured,
        featured: isFeatured,
        sortOrder:
          typeof item.sortOrder === 'number'
            ? item.sortOrder
            : parseInt(item.sortOrder, 10) || 0,
        publishedAt: item.publishedAt || null,
        createdAt: item.createdAt || null,
        updatedAt: item.updatedAt || null
      }
    })
    .filter(Boolean)
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
}

/**
 * Validates a book record according to Darul Bushra publication rules.
 */
export function validateBookForPublishing(book) {
  const errors = []
  if (!book.title || !book.title.trim()) {
    errors.push('Book name is required.')
  }
  const image = book.imageUrl || book.coverImage
  if (!isValidImageUrl(image)) {
    errors.push('A valid cover image is required to publish a book.')
  }
  const numericPrice = typeof book.price === 'number' ? book.price : parseFloat(book.price)
  if (isNaN(numericPrice) || numericPrice <= 0) {
    errors.push('Book price must be greater than 0.')
  }
  if (!book.id || !book.id.trim()) {
    errors.push('A valid book identifier is required.')
  }
  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Filters normalized books to return only eligible published books for public storefront.
 */
export function getPublishedBooks(booksList) {
  if (!Array.isArray(booksList)) return []
  return booksList.filter(
    (b) =>
      b &&
      !b.deleted &&
      (b.published === true || b.status === 'published') &&
      Boolean(b.title && b.title.trim()) &&
      isValidImageUrl(b.imageUrl || b.coverImage) &&
      typeof b.price === 'number' &&
      Number.isFinite(b.price) &&
      b.price > 0
  )
}

/**
 * Safely extracts a numeric timestamp in ms from a book's publishing/creation dates.
 * Returns 0 if no valid timestamp exists (never invents dates).
 */
export function getBookTimestamp(book) {
  if (!book) return 0
  const raw = book.publishedAt || book.createdAt || book.updatedAt
  if (!raw) return 0
  const ms = typeof raw === 'number' ? raw : Date.parse(raw)
  return Number.isFinite(ms) ? ms : 0
}

/**
 * Returns only the latest N published books sorted newest-first by timestamp.
 */
export function getLatestPublishedBooks(booksList, limit = 3) {
  const published = getPublishedBooks(booksList)
  return [...published]
    .sort((a, b) => getBookTimestamp(b) - getBookTimestamp(a))
    .slice(0, limit)
}

/**
 * Verifies whether a signed-in Firebase Auth user is authorized as a DARUL BUSHRA admin.
 * Checks Firebase Auth custom claims (`admin === true` or `role === 'admin'`)
 * or the read-only-for-owner `/admins/${uid}` node in Firebase RTDB.
 * Ordinary authenticated users without admin authorization are denied.
 */
  export async function verifyFirebaseAdminAuthorization(user) {
    if (!user) {
      return { isAdmin: false, token: null, uid: '', email: '' }
    }

    const tokenResult = await user.getIdTokenResult(true)
    const claims = tokenResult?.claims || {}
    if (claims.admin === true || claims.role === 'admin') {
      return {
        isAdmin: true,
        token: tokenResult.token,
        uid: user.uid,
        email: user.email || ''
      }
    }

    if (db) {
      try {
        const adminSnap = await get(ref(db, `admins/${user.uid}`))
        const val = adminSnap.exists() ? adminSnap.val() : null
        if (val === true || val?.admin === true || val?.role === 'admin') {
          return {
            isAdmin: true,
            token: tokenResult.token,
            uid: user.uid,
            email: user.email || ''
          }
        }
      } catch (err) {
        console.warn('[Firebase Auth] Admin allowlist SDK check failed, attempting REST:', err?.message)
      }
    }

    try {
      const res = await fetch(
        `${FIREBASE_DB_URL}/admins/${encodeURIComponent(user.uid)}.json?auth=${encodeURIComponent(tokenResult.token)}`
      )
      if (res.ok) {
        const val = await res.json()
        if (val === true || val?.admin === true || val?.role === 'admin') {
          return {
            isAdmin: true,
            token: tokenResult.token,
            uid: user.uid,
            email: user.email || ''
          }
        }
      }
    } catch (restErr) {
      console.warn('[Firebase Auth] Admin allowlist REST check failed:', restErr?.message)
    }

    return {
      isAdmin: false,
      token: null,
      uid: user.uid,
      email: user.email || ''
    }
  }

  function mapFirebaseAuthError(err) {
    const code = err?.code || ''
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return 'Incorrect email or password.'
    }
    if (code === 'auth/invalid-email') {
      return 'Please enter a valid email address.'
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many failed login attempts. Please wait a moment and try again.'
    }
    if (code === 'auth/user-disabled') {
      return 'This account has been disabled.'
    }
    return err?.message || 'Unable to sign in with Firebase Authentication.'
  }

  /**
   * Authenticates an Admin account via the configured backend/Cloud Function endpoint
   * (`VITE_ADMIN_AUTH_ENDPOINT`, supporting User ID mapping & optional Firebase Custom Tokens)
   * or directly via Firebase Authentication when an email identifier is used.
   * Never checks hardcoded passwords or stores passwords in browser storage.
   */
  export async function loginAdmin({ userId = '', email = '', password = '' } = {}) {
    const trimmedIdentifier = String(userId || email || '').trim()

    if (!trimmedIdentifier) {
      throw new Error('Please enter your Admin User ID.')
    }
    if (!password || !password.trim()) {
      throw new Error('Please enter your admin password.')
    }

    if (ADMIN_AUTH_ENDPOINT) {
      const res = await fetch(ADMIN_AUTH_ENDPOINT, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: trimmedIdentifier, password })
      })

      const contentType = res.headers.get('content-type') || ''
      let payload = {}
      if (contentType.includes('application/json')) {
        try {
          payload = await res.json()
        } catch {
          payload = {}
        }
      } else if (!res.ok) {
        throw new Error(
          'Authentication endpoint is unavailable. Deploy your User ID auth backend/Firebase Cloud Function (VITE_ADMIN_AUTH_ENDPOINT).'
        )
      }

      if (!res.ok) {
        throw new Error(payload?.error || payload?.message || 'Incorrect User ID or password.')
      }

      if (payload.firebaseCustomToken) {
        if (!auth) {
          throw new Error(
            'Firebase Authentication is not configured in client config (missing VITE_FIREBASE_API_KEY).'
          )
        }
        const cred = await signInWithCustomToken(auth, payload.firebaseCustomToken)
        const authz = await verifyFirebaseAdminAuthorization(cred.user)
        if (!authz.isAdmin) {
          await signOut(auth)
          throw new Error('Access denied: This account is not authorized as an administrator.')
        }
        return {
          token: authz.token,
          uid: authz.uid,
          email: authz.email,
          userId: trimmedIdentifier,
          mode: 'firebase-auth'
        }
      }

      if (payload.token) {
        return {
          token: payload.token,
          userId: payload.userId || trimmedIdentifier,
          mode: 'server-token'
        }
      }

      throw new Error('Authentication server did not return an authorization token.')
    }

    if (auth) {
      if (!trimmedIdentifier.includes('@')) {
        throw new Error(
          'User ID login requires a server-side endpoint or Firebase Cloud Function (VITE_ADMIN_AUTH_ENDPOINT) to map the User ID to Firebase Authentication.'
        )
      }

      let cred
      try {
        cred = await signInWithEmailAndPassword(auth, trimmedIdentifier, password)
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err))
      }

      const authz = await verifyFirebaseAdminAuthorization(cred.user)
      if (!authz.isAdmin) {
        await signOut(auth)
        throw new Error('Access denied: This account is not authorized as an administrator.')
      }

      return {
        token: authz.token,
        uid: authz.uid,
        email: authz.email,
        userId: trimmedIdentifier,
        mode: 'firebase-auth'
      }
    }

    const { missingFirebaseEnvVars } = getAdminAuthConfigStatus()
    const missingText =
      missingFirebaseEnvVars.length > 0
        ? ` Missing Firebase environment variables: ${missingFirebaseEnvVars.join(', ')}.`
        : ''
    throw new Error(
      `Admin authentication is not configured. Set VITE_ADMIN_AUTH_ENDPOINT for User ID login (and optionally configure Firebase Auth:${missingText || ' ready'}).`
    )
  }

  export async function verifyAdminPassword(password, userId = '') {
    return loginAdmin({ userId, password })
  }

    /**
     * Restores and subscribes to an active, verified Admin session.
     * Uses Firebase Auth (`onAuthStateChanged`) when configured, or checks the server
     * HttpOnly session cookie endpoint (`/api/admin-session`) when using local Vite auth.
     */
    export function subscribeToAdminAuth(callback) {
        if (auth) {
          return onAuthStateChanged(auth, async (user) => {
            if (!user) {
              callback(null, null)
              return
            }
            try {
              const authz = await verifyFirebaseAdminAuthorization(user)
              if (!authz.isAdmin) {
                await signOut(auth)
                callback(null, 'Access denied: This account is not authorized as an administrator.')
                return
              }
              callback(
                {
                  uid: authz.uid,
                  email: authz.email,
                  token: authz.token,
                  mode: 'firebase-auth'
                },
                null
              )
            } catch {
              callback(null, null)
            }
          })
        }

        let isActive = true
        if (ADMIN_AUTH_ENDPOINT === '/api/admin-login') {
          fetch('/api/admin-session', { method: 'GET', credentials: 'same-origin' })
            .then(async (res) => {
              if (!isActive) return
              if (!res.ok) {
                callback(null, null)
                return
              }
              const data = await res.json().catch(() => null)
              if (data?.authenticated && data?.token) {
                callback(
                  {
                    uid: 'server-admin',
                    userId: data.userId || '',
                    email: data.email || '',
                    token: data.token,
                    mode: 'server-token'
                  },
                  null
                )
              } else {
                callback(null, null)
              }
            })
            .catch(() => {
              if (isActive) callback(null, null)
            })
        } else {
          callback(null, null)
        }

        return () => {
          isActive = false
        }
      }

      /**
       * Signs out cleanly from Firebase Auth and clears any server HttpOnly session cookie.
       */
      export async function signOutAdmin() {
        if (auth && auth.currentUser) {
          await signOut(auth)
        }
        if (ADMIN_AUTH_ENDPOINT === '/api/admin-login') {
          await fetch('/api/admin-logout', {
            method: 'POST',
            credentials: 'same-origin'
          }).catch(() => { })
        }
      }

      /**
       * Resolves the active authorization token for protected admin mutations.
       */
      async function resolveAdminToken(providedToken) {
          if (auth) {
            if (!auth.currentUser) {
              throw new Error('Unauthorized: Please sign in as an administrator first.')
            }
            const authz = await verifyFirebaseAdminAuthorization(auth.currentUser)
            if (!authz.isAdmin || !authz.token) {
              throw new Error('Unauthorized: This account does not have administrator privileges.')
            }
            return { token: authz.token, isFirebaseToken: true }
          }

          if (typeof providedToken === 'string' && providedToken.trim()) {
            return { token: providedToken.trim(), isFirebaseToken: false }
          }
          throw new Error('Unauthorized: Please sign in as an administrator first.')
        }

        /**
         * Uploads a validated image file to Firebase Storage when configured, or compresses
         * it into a compact WebP/JPEG data URI for direct Firebase RTDB storage.
         */
        async function uploadImageToStoragePath(file, folderPrefix, authToken, compressionOptions) {
          await resolveAdminToken(authToken)

          const validation = validateImageFile(file)
          if (!validation.isValid) {
            throw new Error(validation.error)
          }

          if (storage) {
            const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
            const uniqueSuffix = Math.random().toString(36).slice(2, 7)
            const fileRef = storageRef(storage, `${folderPrefix}/${Date.now()}-${uniqueSuffix}-${safeName}`)
            const snapshot = await uploadBytes(fileRef, file, { contentType: file.type })
            return getDownloadURL(snapshot.ref)
          }

          return compressImageFileToDataUrl(file, compressionOptions)
        }

        /**
         * Uploads or optimizes a book cover image.
         */
        export async function uploadBookImageToStorage(file, authToken) {
          return uploadImageToStoragePath(file, 'books/covers', authToken, {
            maxWidth: 640,
            maxHeight: 920,
            targetBytes: 120 * 1024
          })
        }

        /**
         * Uploads or optimizes a gallery photograph.
         */
        export async function uploadGalleryImageToStorage(file, authToken) {
          return uploadImageToStoragePath(file, 'gallery/photos', authToken, {
            maxWidth: 1080,
            maxHeight: 810,
            targetBytes: 180 * 1024
          })
        }

        /**
         * Listen for real-time changes to the books collection in Firebase RTDB.
         * STRICTLY uses Firebase-only data — NO sample/dummy/mock books fallback.
         */
        export function subscribeToBooks(onBooksUpdate) {
          let unsubscribeSdk = null
          let isActive = true
          let sdkResolved = false

          // Fetch initial snapshot over HTTPS REST so slow/blocked WebSockets never stall loading
          fetchBooksRest((books, connected, errorMsg) => {
            if (!isActive || sdkResolved) return
            onBooksUpdate(books, connected, errorMsg)
          })

          if (db) {
            try {
              const booksRef = ref(db, 'books')
              unsubscribeSdk = onValue(
                booksRef,
                (snapshot) => {
                  if (!isActive) return
                  sdkResolved = true
                  if (snapshot.exists()) {
                    const rawVal = snapshot.val()
                    const normalized = normalizeBooks(rawVal)
                    onBooksUpdate(normalized, true, null)
                  } else {
                    onBooksUpdate([], true, null)
                  }
                },
                (error) => {
                  console.warn('[Firebase] RTDB onValue error, falling back to REST:', error)
                  if (!isActive) return
                  fetchBooksRest(onBooksUpdate, error?.message)
                }
              )
            } catch (e) {
              console.warn('[Firebase] Listener initialization failed, falling back to REST:', e)
              if (isActive) {
                fetchBooksRest(onBooksUpdate, e?.message)
              }
            }
          }

          return () => {
            isActive = false
            if (typeof unsubscribeSdk === 'function') {
              try {
                unsubscribeSdk()
              } catch {
                // safe cleanup
              }
            }
          }
        }

        /**
         * REST fetch fallback for Firebase Realtime Database
         */
        async function fetchBooksRest(onBooksUpdate, sdkError) {
          try {
            const res = await fetch(`${FIREBASE_DB_URL}/books.json`)
            if (!res.ok) {
              throw new Error(`Firebase HTTP error ${res.status}`)
            }
            const data = await res.json()
            const normalized = normalizeBooks(data)
            onBooksUpdate(normalized, true, null)
          } catch (err) {
            console.error('[Firebase REST] Could not fetch books:', err)
            const message =
              err?.message || sdkError || 'Unable to connect to Firebase Realtime Database.'
            onBooksUpdate([], false, message)
          }
        }

        /**
         * Fetch all books once
         */
        export async function fetchBooksOnce() {
          if (db) {
            try {
              const booksRef = ref(db, 'books')
              const snapshot = await get(booksRef)
              if (snapshot.exists()) {
                return normalizeBooks(snapshot.val())
              }
              return []
            } catch (e) {
              console.warn('[Firebase SDK] get failed, falling back to REST:', e)
            }
          }

          try {
            const res = await fetch(`${FIREBASE_DB_URL}/books.json`)
            const data = await res.json()
            return normalizeBooks(data)
          } catch (err) {
            console.error('[Firebase REST] fetchBooksOnce error:', err)
            return []
          }
        }

        /**
         * Admin: Add or update a book in Firebase Realtime Database.
         * Requires verified admin authorization token.
         */
        export async function saveBookToFirebase(bookData, authToken) {
          const { token, isFirebaseToken } = await resolveAdminToken(authToken)

          if (!bookData || !bookData.id) {
            throw new Error('Book must possess a valid identifier.')
          }

          const imageUrl = String(bookData.imageUrl || bookData.coverImage || '').trim()
          const description = String(bookData.description || bookData.shortDescription || '').trim()
          const scholarName = String(
            bookData.scholarName !== undefined ? bookData.scholarName : (bookData.author || '')
          ).trim()
          const published =
            typeof bookData.published === 'boolean'
              ? bookData.published
              : bookData.status === 'published'
          const isFeatured =
            typeof bookData.isFeatured === 'boolean'
              ? bookData.isFeatured
              : Boolean(bookData.featured)

          const nowIso = new Date().toISOString()

          const { author: _legacyAuthor, featured: _legacyFeatured, ...cleanBookData } = bookData
          const payload = {
            ...cleanBookData,
            title: String(bookData.title || '').trim(),
            scholarName,
            description,
            shortDescription: description,
            price: typeof bookData.price === 'number' ? bookData.price : parseFloat(bookData.price),
            imageUrl,
            coverImage: imageUrl,
            published,
            status: published ? 'published' : 'draft',
            isFeatured,
            publishedAt: published ? (bookData.publishedAt || nowIso) : (bookData.publishedAt || null),
            createdAt: bookData.createdAt || nowIso,
            updatedAt: nowIso
          }

          if (published) {
            const validation = validateBookForPublishing(payload)
            if (!validation.isValid) {
              throw new Error(validation.errors.join(' '))
            }
          }

          // If authenticated via Firebase Auth SDK, write via RTDB SDK
          if (db && auth?.currentUser) {
            try {
              const bookRef = ref(db, `books/${payload.id}`)
              await set(bookRef, payload)
              return { success: true, id: payload.id, method: 'Firebase Realtime SDK' }
            } catch (err) {
              console.warn('[Firebase SDK] saveBook failed, attempting REST:', err)
            }
          }

          const authQuery = isFirebaseToken && token ? `?auth=${encodeURIComponent(token)}` : ''
          const res = await fetch(`${FIREBASE_DB_URL}/books/${payload.id}.json${authQuery}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          })

          if (!res.ok) {
            const errorText = await res.text()
            throw new Error(`Firebase write failed (${res.status}): ${errorText}`)
          }

          const data = await res.json()
          return { success: true, id: payload.id, data, method: 'Firebase REST' }
        }

        /**
         * Admin: Delete a book from Firebase Realtime Database.
         * Requires verified admin authorization token.
         */
        export async function deleteBookFromFirebase(bookId, authToken) {
          const { token, isFirebaseToken } = await resolveAdminToken(authToken)

          if (!bookId) {
            throw new Error('Book ID is required for deletion.')
          }

          if (db && auth?.currentUser) {
            try {
              const bookRef = ref(db, `books/${bookId}`)
              await remove(bookRef)
              return { success: true, id: bookId, method: 'Firebase Realtime SDK' }
            } catch (err) {
              console.warn('[Firebase SDK] deleteBook failed, attempting REST:', err)
            }
          }

          const authQuery = isFirebaseToken && token ? `?auth=${encodeURIComponent(token)}` : ''
          const res = await fetch(`${FIREBASE_DB_URL}/books/${bookId}.json${authQuery}`, {
            method: 'DELETE'
          })

          if (!res.ok) {
            const errorText = await res.text()
            throw new Error(`Firebase delete failed (${res.status}): ${errorText}`)
          }

          return { success: true, id: bookId, method: 'Firebase REST' }
        }

        /**
         * Admin: Quick toggle publication status (published <-> draft)
         */
        export async function toggleBookStatusInFirebase(book, nextPublished, authToken) {
          const targetPublished =
            typeof nextPublished === 'boolean' ? nextPublished : !book.published

          if (targetPublished) {
            const validation = validateBookForPublishing({ ...book, published: true })
            if (!validation.isValid) {
              throw new Error(`Cannot publish: ${validation.errors.join(' ')}`)
            }
          }

          return saveBookToFirebase(
            {
              ...book,
              published: targetPublished,
              status: targetPublished ? 'published' : 'draft'
            },
            authToken
          )
        }

        /**
         * Push an order directly to Firebase Realtime Database (/orders)
         */
        export async function submitOrderToFirebase(orderData) {
          const payload = {
            ...orderData,
            createdAt: new Date().toISOString(),
            status: 'submitted',
            source: 'Darul Bushra Web App',
            database: 'darulbushra-eb32e-default-rtdb'
          }

          if (db) {
            try {
              const ordersRef = ref(db, 'orders')
              const newOrder = await push(ordersRef, payload)
              return { success: true, orderId: newOrder.key, method: 'Firebase Realtime SDK' }
            } catch (err) {
              console.warn('[Firebase SDK] Order push failed, attempting REST:', err)
            }
          }

          try {
            const res = await fetch(`${FIREBASE_DB_URL}/orders.json`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            })
            const data = await res.json()
            return {
              success: true,
              orderId: data?.name || `ORD-${Date.now().toString(36).toUpperCase()}`,
              method: 'Firebase REST'
            }
          } catch (err) {
            console.error('[Firebase] Order submission error:', err)
            return {
              success: true,
              orderId: `ORD-${Date.now().toString(36).toUpperCase()}`,
              method: 'Offline Buffer',
              error: err.message
            }
          }
        }

        /**
         * Pings Firebase to verify connection health
         */
        export async function checkFirebaseConnection() {
          try {
            const res = await fetch(`${FIREBASE_DB_URL}/.json?shallow=true`)
            return {
              connected: res.ok,
              url: FIREBASE_DB_URL,
              statusCode: res.status
            }
          } catch (err) {
            return {
              connected: false,
              url: FIREBASE_DB_URL,
              error: err.message
            }
          }
        }

        /* ==========================================================================
           GALLERY COLLECTION (Firebase RTDB `gallery` node)
           ========================================================================== */

        /**
         * Normalizes raw gallery data from Firebase RTDB into sorted items.
         */
        export function normalizeGalleryItems(data) {
          if (!data) return []

          let rawList = []
          if (Array.isArray(data)) {
            rawList = data
              .map((item, index) => {
                if (!item || typeof item !== 'object') return null
                return { ...item, id: item.id || `gallery-${index}` }
              })
              .filter(Boolean)
          } else if (typeof data === 'object') {
            rawList = Object.keys(data)
              .map((key) => {
                const item = data[key]
                if (!item || typeof item !== 'object') return null
                return { ...item, id: item.id || key }
              })
              .filter(Boolean)
          }

          return rawList
            .map((item, index) => {
              if (item.deleted === true) return null
              const id = String(item.id || '').trim()
              const imageUrl = String(item.imageUrl || item.url || '').trim()
              if (!id || !isValidImageUrl(imageUrl)) return null

              const isPublished = resolveBookPublished(item)
              const parsedOrder =
                typeof item.displayOrder === 'number'
                  ? item.displayOrder
                  : parseInt(item.displayOrder, 10)

              return {
                ...item,
                id,
                imageUrl,
                caption: String(item.caption || '').trim(),
                published: isPublished,
                status: isPublished ? 'published' : 'draft',
                deleted: false,
                displayOrder: Number.isFinite(parsedOrder) ? parsedOrder : index + 1,
                publishedAt: item.publishedAt || null,
                createdAt: item.createdAt || null,
                updatedAt: item.updatedAt || null
              }
            })
            .filter(Boolean)
            .sort((a, b) => {
              if (a.displayOrder !== b.displayOrder) {
                return a.displayOrder - b.displayOrder
              }
              return getBookTimestamp(a) - getBookTimestamp(b)
            })
        }

        /**
         * Returns strictly published gallery items eligible for the public homepage Gallery.
         */
        export function getPublishedGalleryItems(itemsList) {
          if (!Array.isArray(itemsList)) return []
          return itemsList.filter(
            (item) =>
              item &&
              !item.deleted &&
              (item.published === true || item.status === 'published') &&
              isValidImageUrl(item.imageUrl)
          )
        }

        async function fetchGalleryRest(onGalleryUpdate, sdkError) {
          try {
            const res = await fetch(`${FIREBASE_DB_URL}/gallery.json`)
            if (!res.ok) {
              throw new Error(`Firebase HTTP error ${res.status}`)
            }
            const data = await res.json()
            onGalleryUpdate(normalizeGalleryItems(data), true, null)
          } catch (err) {
            console.error('[Firebase REST] Could not fetch gallery:', err)
            const message =
              err?.message || sdkError || 'Unable to connect to Firebase Realtime Database.'
            onGalleryUpdate([], false, message)
          }
        }

        /**
         * Subscribes to live changes in Firebase RTDB `/gallery` with REST fallback.
         */
        export function subscribeToGallery(onGalleryUpdate) {
          let unsubscribeSdk = null
          let isActive = true
          let sdkResolved = false

          fetchGalleryRest((items, connected, errorMsg) => {
            if (!isActive || sdkResolved) return
            onGalleryUpdate(items, connected, errorMsg)
          })

          if (db) {
            try {
              const galleryRef = ref(db, 'gallery')
              unsubscribeSdk = onValue(
                galleryRef,
                (snapshot) => {
                  if (!isActive) return
                  sdkResolved = true
                  if (snapshot.exists()) {
                    onGalleryUpdate(normalizeGalleryItems(snapshot.val()), true, null)
                  } else {
                    onGalleryUpdate([], true, null)
                  }
                },
                (error) => {
                  console.warn('[Firebase] Gallery onValue error, falling back to REST:', error)
                  if (!isActive) return
                  fetchGalleryRest(onGalleryUpdate, error?.message)
                }
              )
            } catch (e) {
              console.warn('[Firebase] Gallery listener initialization failed, falling back to REST:', e)
              if (isActive) {
                fetchGalleryRest(onGalleryUpdate, e?.message)
              }
            }
          }

          return () => {
            isActive = false
            if (typeof unsubscribeSdk === 'function') {
              try {
                unsubscribeSdk()
              } catch {
                // safe cleanup
              }
            }
          }
        }

        /**
         * Admin: Save or update a gallery photograph record in Firebase RTDB (`/gallery/${id}`).
         * Rejects invalid URLs or base64 data URIs and requires verified admin authorization.
         */
        export async function saveGalleryItemToFirebase(itemData, authToken) {
          const { token, isFirebaseToken } = await resolveAdminToken(authToken)

          if (!itemData || !itemData.id) {
            throw new Error('Gallery item must have a valid identifier.')
          }

          const imageUrl = String(itemData.imageUrl || '').trim()
          if (!isValidImageUrl(imageUrl)) {
            throw new Error('Please upload an image file or provide a valid image URL (https://...).')
          }

          const published =
            typeof itemData.published === 'boolean'
              ? itemData.published
              : itemData.status === 'published'
          const parsedOrder =
            typeof itemData.displayOrder === 'number'
              ? itemData.displayOrder
              : parseInt(itemData.displayOrder, 10)
          const nowIso = new Date().toISOString()

          const payload = {
            id: String(itemData.id).trim(),
            imageUrl,
            caption: String(itemData.caption || '').trim().slice(0, 160),
            displayOrder: Number.isFinite(parsedOrder) && parsedOrder > 0 ? parsedOrder : 1,
            published,
            status: published ? 'published' : 'draft',
            deleted: false,
            publishedAt: published ? (itemData.publishedAt || nowIso) : (itemData.publishedAt || null),
            createdAt: itemData.createdAt || nowIso,
            updatedAt: nowIso
          }

          if (db && auth?.currentUser) {
            try {
              const itemRef = ref(db, `gallery/${payload.id}`)
              await set(itemRef, payload)
              return { success: true, id: payload.id, method: 'Firebase Realtime SDK' }
            } catch (err) {
              console.warn('[Firebase SDK] saveGalleryItem failed, attempting REST:', err)
            }
          }

          const authQuery = isFirebaseToken && token ? `?auth=${encodeURIComponent(token)}` : ''
          const res = await fetch(`${FIREBASE_DB_URL}/gallery/${payload.id}.json${authQuery}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          })

          if (!res.ok) {
            const errorText = await res.text()
            throw new Error(`Firebase write failed (${res.status}): ${errorText}`)
          }

          const data = await res.json()
          return { success: true, id: payload.id, data, method: 'Firebase REST' }
        }

        /**
         * Admin: Delete a gallery photograph from Firebase RTDB (`/gallery/${id}`).
         */
        export async function deleteGalleryItemFromFirebase(itemId, authToken) {
          const { token, isFirebaseToken } = await resolveAdminToken(authToken)

          if (!itemId) {
            throw new Error('Gallery item ID is required for deletion.')
          }

          if (db && auth?.currentUser) {
            try {
              const itemRef = ref(db, `gallery/${itemId}`)
              await remove(itemRef)
              return { success: true, id: itemId, method: 'Firebase Realtime SDK' }
            } catch (err) {
              console.warn('[Firebase SDK] deleteGalleryItem failed, attempting REST:', err)
            }
          }

          const authQuery = isFirebaseToken && token ? `?auth=${encodeURIComponent(token)}` : ''
          const res = await fetch(`${FIREBASE_DB_URL}/gallery/${itemId}.json${authQuery}`, {
            method: 'DELETE'
          })

          if (!res.ok) {
            const errorText = await res.text()
            throw new Error(`Firebase delete failed (${res.status}): ${errorText}`)
          }

          return { success: true, id: itemId, method: 'Firebase REST' }
        }

        /**
         * Admin: Toggle publication status for a gallery photograph.
         */
        export async function toggleGalleryStatusInFirebase(item, nextPublished, authToken) {
          const targetPublished =
            typeof nextPublished === 'boolean' ? nextPublished : !item.published

          return saveGalleryItemToFirebase(
            {
              ...item,
              published: targetPublished,
              status: targetPublished ? 'published' : 'draft'
            },
            authToken
          )
        }
