import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import './GallerySection.css'

const AUTO_SLIDE_DELAY_MS = 3500
const SLIDE_TRANSITION_MS = 650
const INTERACTION_RESUME_MS = 4500

/**
 * Premium Automatic Rotating Gallery Section for DARUL BUSHRA.
 * - Desktop & tablet (>= 768px): 3 equal-width slots with seamless sliding rotation.
 * - Mobile (< 768px): 1 large centered image with smooth sliding transition.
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
  const [isSliding, setIsSliding] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [isTouchPaused, setIsTouchPaused] = useState(false)
  const [brokenIds, setBrokenIds] = useState({})

  const touchResumeTimerRef = useRef(null)
  const slideSafetyTimerRef = useRef(null)

  const visibleSlots = isMobile ? 1 : 3
  const itemCount = validItems.length
  const canRotate = itemCount > visibleSlots

  // Clamp start index cleanly whenever collection length changes
  const safeStartIndex = itemCount > 0 ? startIndex % itemCount : 0
  const activeSlideEffectivelyOn = isSliding && canRotate && !prefersReducedMotion

  // Sync mobile viewport breakpoint & prefers-reduced-motion media query
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined

    const mobileMq = window.matchMedia('(max-width: 767px)')
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)')

    const handleMobileChange = (e) => {
      setIsMobile(e.matches)
      setIsSliding(false)
    }
    const handleMotionChange = (e) => {
      setPrefersReducedMotion(e.matches)
      if (e.matches) setIsSliding(false)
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
        setIsSliding(false)
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  // Cleanup all interaction/safety timers on unmount
  useEffect(() => {
    return () => {
      if (touchResumeTimerRef.current) {
        clearTimeout(touchResumeTimerRef.current)
      }
      if (slideSafetyTimerRef.current) {
        clearTimeout(slideSafetyTimerRef.current)
      }
    }
  }, [])

  const finishSlide = useCallback(() => {
    if (slideSafetyTimerRef.current) {
      clearTimeout(slideSafetyTimerRef.current)
      slideSafetyTimerRef.current = null
    }
    setIsSliding(false)
    if (itemCount > 0) {
      setStartIndex((prev) => (prev + 1) % itemCount)
    }
  }, [itemCount])

  const beginNextSlide = useCallback(() => {
    if (!canRotate) return
    if (prefersReducedMotion) {
      setStartIndex((prev) => (prev + 1) % itemCount)
      return
    }
    setIsSliding(true)
  }, [canRotate, itemCount, prefersReducedMotion])

  // Ensure slide completes even if CSS transitionend is skipped by browser
  useEffect(() => {
    if (!activeSlideEffectivelyOn) return undefined
    slideSafetyTimerRef.current = setTimeout(() => {
      finishSlide()
    }, SLIDE_TRANSITION_MS + 120)

    return () => {
      if (slideSafetyTimerRef.current) {
        clearTimeout(slideSafetyTimerRef.current)
        slideSafetyTimerRef.current = null
      }
    }
  }, [activeSlideEffectivelyOn, finishSlide])

  const isPaused = isHovered || isFocused || isTouchPaused

  // Single non-overlapping automatic rotation timer
  useEffect(() => {
    if (!canRotate || prefersReducedMotion || isPaused || isPageHidden || activeSlideEffectivelyOn) {
      return undefined
    }

    const timer = setTimeout(() => {
      beginNextSlide()
    }, AUTO_SLIDE_DELAY_MS)

    return () => clearTimeout(timer)
  }, [canRotate, prefersReducedMotion, isPaused, isPageHidden, activeSlideEffectivelyOn, beginNextSlide])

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
    if (!activeSlideEffectivelyOn) return
    finishSlide()
  }

  const handleManualNext = () => {
    if (!canRotate || activeSlideEffectivelyOn) return
    pauseTemporarilyForInteraction()
    beginNextSlide()
  }

  const handleManualPrev = () => {
    if (!canRotate || activeSlideEffectivelyOn) return
    pauseTemporarilyForInteraction()
    setIsSliding(false)
    setStartIndex((prev) => (prev - 1 + itemCount) % itemCount)
  }

  const handleBlurCapture = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsFocused(false)
    }
  }

  // Never render demo images or an empty broken section when no published gallery items exist
  if (isLoading || itemCount === 0) {
    return null
  }

  // Build visible window (+1 lookahead slide when rotating so next slide glides in seamlessly)
  const slotsToRender = canRotate ? visibleSlots + 1 : itemCount
  const renderedItems = Array.from({ length: slotsToRender }, (_, offset) => {
    return validItems[(safeStartIndex + offset) % itemCount]
  })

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

          {canRotate && (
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
          className="db-gallery-stage"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocusCapture={() => setIsFocused(true)}
          onBlurCapture={handleBlurCapture}
          onTouchStart={pauseTemporarilyForInteraction}
          onPointerDown={(e) => {
            if (e.pointerType !== 'mouse') {
              pauseTemporarilyForInteraction()
            }
          }}
        >
          <div className="db-gallery-viewport">
            <div
              className={`db-gallery-track ${
                activeSlideEffectivelyOn ? 'db-gallery-track--sliding' : ''
              } ${!canRotate && !isMobile ? 'db-gallery-track--few' : ''}`}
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
                  className={`db-gallery-dot ${
                    idx === safeStartIndex ? 'db-gallery-dot--active' : ''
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
