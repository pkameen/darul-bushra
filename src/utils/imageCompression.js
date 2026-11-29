/**
 * Browser-side image resizing and compression helper for DARUL BUSHRA.
 * Converts uploaded JPG/PNG/WebP files into compact WebP/JPEG data URLs
 * suitable for storing safely in Firebase Realtime Database when external Storage is unused.
 */

const DEFAULT_MAX_BYTES = 180 * 1024 // ~180 KB target output
const HARD_MAX_DATA_URL_LENGTH = 450 * 1024 // ~450 KB hard cap

function loadImageElement(objectUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Unable to read the selected image file.'))
    img.src = objectUrl
  })
}

function encodeCanvas(canvas, mimeType, quality) {
  try {
    return canvas.toDataURL(mimeType, quality)
  } catch {
    return ''
  }
}

export async function compressImageFileToDataUrl(
  file,
  { maxWidth = 1080, maxHeight = 810, targetBytes = DEFAULT_MAX_BYTES } = {}
) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    throw new Error('Image compression requires a browser environment.')
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await loadImageElement(objectUrl)
    const srcW = img.naturalWidth || img.width || 1
    const srcH = img.naturalHeight || img.height || 1

    const initialScale = Math.min(1, maxWidth / srcW, maxHeight / srcH)
    let width = Math.max(1, Math.round(srcW * initialScale))
    let height = Math.max(1, Math.round(srcH * initialScale))

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Browser canvas context is unavailable for image optimization.')
    }

    const drawResized = (w, h) => {
      canvas.width = w
      canvas.height = h
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(img, 0, 0, w, h)
    }

    drawResized(width, height)

    // Prefer WebP; fall back to JPEG if canvas WebP encoding is unsupported
    const testWebp = encodeCanvas(canvas, 'image/webp', 0.8)
    const mimeType = testWebp.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg'

    let bestDataUrl = testWebp.startsWith(`data:${mimeType}`)
      ? testWebp
      : encodeCanvas(canvas, mimeType, 0.8)

    const qualities = [0.78, 0.68, 0.56, 0.46]
    for (const q of qualities) {
      const candidate = encodeCanvas(canvas, mimeType, q)
      if (candidate) {
        bestDataUrl = candidate
        if (candidate.length <= targetBytes * 1.37) {
          return candidate
        }
      }
    }

    // If still larger than target, downscale dimensions once more
    if (bestDataUrl.length > targetBytes * 1.37 && width > 480) {
      width = Math.max(320, Math.round(width * 0.7))
      height = Math.max(240, Math.round(height * 0.7))
      drawResized(width, height)
      for (const q of [0.68, 0.54, 0.42]) {
        const candidate = encodeCanvas(canvas, mimeType, q)
        if (candidate) {
          bestDataUrl = candidate
          if (candidate.length <= targetBytes * 1.37) {
            return candidate
          }
        }
      }
    }

    if (!bestDataUrl || bestDataUrl.length > HARD_MAX_DATA_URL_LENGTH) {
      throw new Error('Compressed image is still too large. Please choose a smaller image file.')
    }

    return bestDataUrl
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
