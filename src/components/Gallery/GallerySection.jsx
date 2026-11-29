import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import './GallerySection.css'

const AUTO_SLIDE_DELAY_MS = 3500
const AUTO_TRANSITION_MS = 650
const SWIPE_TRANSITION_MS = 420
const SNAP_TRANSITION_MS = 260
const INTERACTION_RESUME_MS = 4500
const DRAG_LOCK_THRESHOLD_PX = 8
const MIN_SWIPE_THRESHOLD_PX = 36

/**
 * Premium Automatic Rotating Gallery Section for DARUL BUSHRA.
 * - Desktop & tablet (>= 768px): 3 equal-width slots with seamless sliding rotation and arrow controls.
 * - Mobile (< 768px): 1 large centered image with direct touch swipe left/right, no arrow buttons, and subtle dots.
 * - Renders nothing if no published gallery images exist (never displays demo images).
 */
export function GallerySection({ items = [], isLoading = false }) {
  const validItems = useMemo(() => {
    return Array.isArray(items) ? items.filter((item) => item && item.imageUrl) : []
  }, [items])

  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(max-width: 767px)').matches
  })

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  const [isPageHidden, setIsPageHidden] = useState(() => {
    if (typeof document === 'undefined') return false
    return document.hidden
  })

  const [startIndex, setStartIndex] = useState(0)
  // slideMode: 'idle' | 'next' | 'stage-prev' | 'prev' | 'snap-next' | 'snap-prev'
  const [slideMode, setSlideMode] = useState('idle')
  const [transitionDurationMs, setTransitionDurationMs] = useState(AUTO_TRANSITION_MS)
  const [dragOffsetPx, setDragOffsetPx] = useState(0)
  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [isTouchPaused, setIsTouchPaused] = useState(false)
  const [brokenIds, setBrokenIds] = useState({})

  const viewportRef = useRef(null)
  const touchResumeTimerRef = useRef(null)
  const slideSafetyTimerRef = useRef(null)
  const prevRafRef = useRef(null)
  const gestureRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    locked: null, // null | 'horizontal' | 'vertical'
  })

  const visibleSlots = isMobile ? 1 : 3
  const itemCount = validItems.length
  const canRotate = itemCount > visibleSlots

  const safeStartIndex = itemCount > 0 ? startIndex % itemCount : 0
  const isAnimating =
    canRotate &&
    !prefersReducedMotion &&
    (slideMode === 'next' ||
      slideMode === 'prev' ||
      slideMode === 'snap-next' ||
      slideMode === 'snap-prev')

  // Sync mobile viewport breakpoint & prefers-reduced-motion media query
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined

    const mobileMq = window.matchMedia('(max-width: 767px)')
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)')

    const handleMobileChange = (e) => {
      setIsMobile(e.matches)
      setSlideMode('idle')
      setDragOffsetPx(0)
    }
    const handleMotionChange = (e) => {
      setPrefersReducedMotion(e.matches)
      if (e.matches) {
        setSlideMode('idle')
        setDragOffsetPx(0)
      }
    }

    mobileMq.addEventListener('change', handleMobileChange)
    motionMq.addEventListener('change', handleMotionChange)

    return () => {
      mobileMq.removeEventListener('change', handleMobileChange)
      motionMq.removeEventListener('change', handleMotionChange)
    }
  }, [])

  // Pause rotation when browser tab is inactive
  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const handleVisibilityChange = () => {
      setIsPageHidden(document.hidden)
      if (document.hidden) {
        setSlideMode('idle')
        setDragOffsetPx(0)
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  // Cleanup all timers & animation frames on unmount
  useEffect(() => {
    return () => {
      if (touchResumeTimerRef.current) {
        clearTimeout(touchResumeTimerRef.current)
      }
      if (slideSafetyTimerRef.current) {
        clearTimeout(slideSafetyTimerRef.current)
      }
      if (prevRafRef.current) {
        cancelAnimationFrame(prevRafRef.current)
      }
    }
  }, [])

  const finishSlide = useCallback(() => {
    if (slideSafetyTimerRef.current) {
      clearTimeout(slideSafetyTimerRef.current)
      slideSafetyTimerRef.current = null
    }
      if (slideMode === 'idle' || slideMode === 'stage-prev') return
      if (slideMode === 'next' && itemCount > 0) {
        setStartIndex((prev) => (prev + 1) % itemCount)
      } else if (slideMode === 'prev' && itemCount > 0) {
        setStartIndex((prev) => (prev - 1 + itemCount) % itemCount)
      }
  setDragOffsetPx(0)
  setSlideMode('idle')
}, [slideMode, itemCount])

const beginNextSlide = useCallback(
  (duration = AUTO_TRANSITION_MS) => {
    if (!canRotate) return
    setDragOffsetPx(0)
    if (prefersReducedMotion) {
      setSlideMode('idle')
      setStartIndex((prev) => (prev + 1) % itemCount)
      return
    }
    setTransitionDurationMs(duration)
    setSlideMode('next')
  },
  [canRotate, itemCount, prefersReducedMotion]
)

const beginPrevSlide = useCallback(
  (duration = SWIPE_TRANSITION_MS, fromDrag = false) => {
    if (!canRotate) return
    if (prefersReducedMotion) {
      setDragOffsetPx(0)
      setSlideMode('idle')
      setStartIndex((prev) => (prev - 1 + itemCount) % itemCount)
      return
    }
    setTransitionDurationMs(duration)
    if (fromDrag) {
      setDragOffsetPx(0)
      setSlideMode('prev')
      return
    }
    // Two-frame staging so non-dragged prev clicks glide smoothly from -1 slot to 0
    setDragOffsetPx(0)
    setSlideMode('stage-prev')
    if (prevRafRef.current) {
      cancelAnimationFrame(prevRafRef.current)
    }
    prevRafRef.current = requestAnimationFrame(() => {
      prevRafRef.current = requestAnimationFrame(() => {
        prevRafRef.current = null
        setSlideMode('prev')
      })
    })
  },
  [canRotate, itemCount, prefersReducedMotion]
)

// Ensure slide completes even if CSS transitionend is skipped by browser
useEffect(() => {
  if (!isAnimating) return undefined
  slideSafetyTimerRef.current = setTimeout(() => {
    finishSlide()
}, transitionDurationMs + 120)

return () => {
  if (slideSafetyTimerRef.current) {
    clearTimeout(slideSafetyTimerRef.current)
    slideSafetyTimerRef.current = null
  }
}
  }, [isAnimating, transitionDurationMs, finishSlide])

const isPaused = isHovered || isFocused || isTouchPaused || dragOffsetPx !== 0

// Single non-overlapping automatic rotation timer
useEffect(() => {
    if (!canRotate || prefersReducedMotion || isPaused || isPageHidden || slideMode !== 'idle') {
      return undefined
    }

    const timer = setTimeout(() => {
      beginNextSlide(AUTO_TRANSITION_MS)
    }, AUTO_SLIDE_DELAY_MS)

    return () => clearTimeout(timer)
  }, [canRotate, prefersReducedMotion, isPaused, isPageHidden, slideMode, beginNextSlide])

const pauseTemporarilyForInteraction = useCallback(() => {
  setIsTouchPaused(true)
  if (touchResumeTimerRef.current) {
    clearTimeout(touchResumeTimerRef.current)
  }
  touchResumeTimerRef.current = setTimeout(() => {
    setIsTouchPaused(false)
    touchResumeTimerRef.current = null
  }, INTERACTION_RESUME_MS)
}, [])

const handleTrackTransitionEnd = (e) => {
  if (e.target !== e.currentTarget || e.propertyName !== 'transform') return
  if (!isAnimating) return
  finishSlide()
}

const handleManualNext = () => {
  if (!canRotate || slideMode !== 'idle') return
  pauseTemporarilyForInteraction()
  beginNextSlide(SWIPE_TRANSITION_MS)
}

const handleManualPrev = () => {
  if (!canRotate || slideMode !== 'idle') return
  pauseTemporarilyForInteraction()
  beginPrevSlide(SWIPE_TRANSITION_MS, false)
}

const handleBlurCapture = (e) => {
  if (!e.currentTarget.contains(e.relatedTarget)) {
    setIsFocused(false)
  }
}

// Unified pointer swipe handlers (touch, pen, mouse drag)
const handlePointerDown = (e) => {
  if (!canRotate || slideMode !== 'idle' || gestureRef.current.active) return
  if (e.pointerType === 'mouse' && e.button !== 0) return

  pauseTemporarilyForInteraction()
  gestureRef.current = {
    active: true,
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    locked: null,
  }
}

const handlePointerMove = (e) => {
  const g = gestureRef.current
  if (!g.active || g.pointerId !== e.pointerId) return

  const dx = e.clientX - g.startX
  const dy = e.clientY - g.startY

  if (!g.locked) {
    if (Math.abs(dx) < DRAG_LOCK_THRESHOLD_PX && Math.abs(dy) < DRAG_LOCK_THRESHOLD_PX) {
      return
    }
    if (Math.abs(dy) > Math.abs(dx) * 1.15) {
      g.locked = 'vertical'
      g.active = false
      return
    }
    g.locked = 'horizontal'
    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // Ignore if capture is unavailable
      }
    }
  }

  if (g.locked === 'horizontal') {
    const vpWidth = viewportRef.current?.clientWidth || 360
    const maxDrag = (vpWidth / visibleSlots) * 0.92
    const clamped = Math.max(-maxDrag, Math.min(maxDrag, dx))
    setDragOffsetPx(clamped)
  }
}

const finalizeGesture = (e, cancelled = false) => {
  const g = gestureRef.current
  if (!g.active || g.pointerId !== e.pointerId) return

  const wasHorizontal = g.locked === 'horizontal'
  const dx = e.clientX - g.startX

  // Reset gesture synchronously to block duplicate swipe events
  gestureRef.current = {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    locked: null,
  }

  if (e.currentTarget.hasPointerCapture && e.currentTarget.hasPointerCapture(e.pointerId)) {
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      // Safe cleanup
    }
  }

  if (!wasHorizontal) return

  pauseTemporarilyForInteraction()

  if (cancelled) {
    setTransitionDurationMs(SNAP_TRANSITION_MS)
    setSlideMode(dx > 0 ? 'snap-prev' : 'snap-next')
    setDragOffsetPx(0)
    return
  }

  const vpWidth = viewportRef.current?.clientWidth || 360
  const swipeThreshold = Math.min(54, Math.max(MIN_SWIPE_THRESHOLD_PX, vpWidth * 0.14))

  if (dx <= -swipeThreshold) {
    beginNextSlide(SWIPE_TRANSITION_MS)
  } else if (dx >= swipeThreshold) {
    beginPrevSlide(SWIPE_TRANSITION_MS, true)
  } else if (Math.abs(dx) > 2 && !prefersReducedMotion) {
    setTransitionDurationMs(SNAP_TRANSITION_MS)
    setSlideMode(dx > 0 ? 'snap-prev' : 'snap-next')
    setDragOffsetPx(0)
  } else {
    setDragOffsetPx(0)
  }
}

// Never render demo images or an empty broken section when no published gallery items exist
if (isLoading || itemCount === 0) {
  return null
}

const isPrevTrackOrder =
  canRotate &&
  (slideMode === 'stage-prev' ||
    slideMode === 'prev' ||
    slideMode === 'snap-prev' ||
    (slideMode === 'idle' && dragOffsetPx > 0))

// Build visible window (+1 lookahead or lookbehind slide so glides are flicker-free)
const slotsToRender = canRotate ? visibleSlots + 1 : itemCount
  const startOffset = isPrevTrackOrder ? -1 : 0
  const renderedItems = Array.from({ length: slotsToRender }, (_, idx) => {
    const offset = startOffset + idx
    return validItems[(safeStartIndex + offset + itemCount) % itemCount]
  })

  const slotPercent = 100 / visibleSlots
  let trackTransform = 'translate3d(0%, 0, 0)'
  let trackTransition = 'none'

  if (dragOffsetPx !== 0 && slideMode === 'idle') {
    trackTransform = isPrevTrackOrder
      ? `translate3d(calc(-${slotPercent}% + ${dragOffsetPx}px), 0, 0)`
      : `translate3d(${dragOffsetPx}px, 0, 0)`
    trackTransition = 'none'
  } else if (slideMode === 'stage-prev') {
    trackTransform = `translate3d(-${slotPercent}%, 0, 0)`
    trackTransition = 'none'
  } else if (slideMode === 'next') {
    trackTransform = `translate3d(-${slotPercent}%, 0, 0)`
    trackTransition = prefersReducedMotion
      ? 'none'
      : `transform ${transitionDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`
  } else if (slideMode === 'prev') {
    trackTransform = 'translate3d(0%, 0, 0)'
    trackTransition = prefersReducedMotion
      ? 'none'
      : `transform ${transitionDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`
  } else if (slideMode === 'snap-next') {
    trackTransform = 'translate3d(0%, 0, 0)'
    trackTransition = prefersReducedMotion
      ? 'none'
      : `transform ${transitionDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`
  } else if (slideMode === 'snap-prev') {
    trackTransform = `translate3d(-${slotPercent}%, 0, 0)`
    trackTransition = prefersReducedMotion
      ? 'none'
      : `transform ${transitionDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`
  }

  return (
    <section
      className="db-gallery-section"
      id="gallery-section"
      aria-label="Gallery"
      aria-roledescription="carousel"
    >
      <div className="db-gallery-container">
        <header className="db-gallery-header">
          <div className="db-gallery-header-text">
            <span className="db-gallery-eyebrow">✦ Distinguished Moments</span>
            <h2 className="db-gallery-title">Gallery</h2>
            <p className="db-gallery-subtitle">
              Moments of Knowledge, Shared with Honour
            </p>
          </div>

            { canRotate && !isMobile && (
              <div className="db-gallery-nav-controls" aria-label="Gallery slide controls">
                <button
                  type="button"
                  className="db-gallery-nav-btn"
                  onClick={handleManualPrev}
                  aria-label="Previous gallery photograph"
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="db-gallery-nav-btn"
                  onClick={handleManualNext}
                  aria-label="Next gallery photograph"
                >
                  ›
                </button>
              </div>
            )}
        </header>

        <div
          className={`db-gallery-stage ${canRotate ? 'db-gallery-stage--interactive' : ''}`}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocusCapture={() => setIsFocused(true)}
          onBlurCapture={handleBlurCapture}
        >
            <div
              className="db-gallery-viewport"
              ref={viewportRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={(e) => finalizeGesture(e, false)}
              onPointerCancel={(e) => finalizeGesture(e, true)}
            >
              <div
                className={`db-gallery-track ${!canRotate && !isMobile ? 'db-gallery-track--few' : ''}`}
                style={{ transform: trackTransform, transition: trackTransition }}
                onTransitionEnd={handleTrackTransitionEnd}
              >
                {renderedItems.map((item) => {
                  const isBroken = Boolean(brokenIds[item.id])
                  return (
                    <div key={item.id} className="db-gallery-slide">
                      <figure className="db-gallery-card">
                        <div className="db-gallery-image-wrap">
                          {!isBroken ? (
                            <img
                              src={item.imageUrl}
                              alt={item.caption || 'DARUL BUSHRA book presentation moment'}
                              className="db-gallery-image"
                              loading="lazy"
                              decoding="async"
                              draggable={false}
                              onError={() =>
                                setBrokenIds((prev) => ({ ...prev, [item.id]: true }))
                              }
                            />
                          ) : (
                            <div className="db-gallery-image-fallback" aria-hidden="true">
                              <span>✦</span>
                            </div>
                          )}
                        </div>
                        {item.caption && (
                          <figcaption className="db-gallery-caption">
                            {item.caption}
                          </figcaption>
                        )}
                      </figure>
                    </div>
                  )
                })}
              </div>
            </div>

            {canRotate && (
              <div className="db-gallery-dots" aria-hidden="true">
                {validItems.map((item, idx) => (
                  <span
                    key={item.id}
                    className={`db-gallery-dot ${idx === safeStartIndex ? 'db-gallery-dot--active' : ''
                      }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
    </section>
  )
}
