import React, { useState, useMemo, useEffect, useRef } from 'react'
import darulBushraTextImg from '../../assets/darul-bushra.text.png'
import { getPublishedBooks, getBookTimestamp } from '../../services/firebase'
import './Hero.css'

const ARCH_COLORS = ['#EFEBE4', '#DEE9E6', '#EFECE5']
const AUTO_SLIDE_INTERVAL_MS = 4500

export function Hero({ books = [], isLoading = false, onNavigate, onSelectBook }) {
  const [activeSlide, setActiveSlide] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [interactionTick, setInteractionTick] = useState(0)
  const [brokenImages, setBrokenImages] = useState({})
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  const touchStartXRef = useRef(null)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleChange = (event) => {
      setPrefersReducedMotion(event.matches)
    }
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  // Filter strictly to published books and sort newest-first by publication/creation date
  const publishedSortedBooks = useMemo(() => {
    const published = getPublishedBooks(books)
    return [...published].sort((a, b) => {
      const timeDiff = getBookTimestamp(b) - getBookTimestamp(a)
      if (timeDiff !== 0) return timeDiff
      return (a.sortOrder || 0) - (b.sortOrder || 0)
    })
  }, [books])

  // Divide all published books into groups of 3 without duplicating books
  const slides = useMemo(() => {
    const groups = []
    for (let i = 0; i < publishedSortedBooks.length; i += 3) {
      groups.push(publishedSortedBooks.slice(i, i + 3))
    }
    return groups
  }, [publishedSortedBooks])

  // Derive featured scholars dynamically from published books (newest-first)
  const featuredAuthors = useMemo(() => {
    const seen = new Set()
    const authors = []
    for (const book of publishedSortedBooks) {
      const scholarName = (book.scholarName || '').trim()
      if (!scholarName) continue
      const key = scholarName.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      authors.push({
        id: `author-${book.id}`,
        name: scholarName,
        displayText: `Latest from ${scholarName} >`,
        avatar: book.coverImage || '',
        book,
      })
      if (authors.length >= 4) break
    }
    return authors
  }, [publishedSortedBooks])

  const currentSlide = slides.length > 0 ? activeSlide % slides.length : 0

  // Automatic 3-book group rotation every 4.5s; pauses on interaction or reduced-motion
  useEffect(() => {
    if (slides.length <= 1 || isPaused || prefersReducedMotion) {
      return undefined
    }
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length)
    }, AUTO_SLIDE_INTERVAL_MS)

    return () => window.clearInterval(timer)
  }, [slides.length, isPaused, prefersReducedMotion, interactionTick])

  const goToSlide = (targetIdx) => {
    if (slides.length === 0) return
    const normalized = ((targetIdx % slides.length) + slides.length) % slides.length
    setActiveSlide(normalized)
    setInteractionTick((prev) => prev + 1)
  }

  const handlePrevSlide = () => {
    goToSlide(currentSlide - 1)
  }

  const handleNextSlide = () => {
    goToSlide(currentSlide + 1)
  }

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length > 0) {
      touchStartXRef.current = e.touches[0].clientX
    }
    setIsPaused(true)
  }

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current !== null && e.changedTouches && e.changedTouches.length > 0) {
      const deltaX = e.changedTouches[0].clientX - touchStartXRef.current
      if (Math.abs(deltaX) > 40 && slides.length > 1) {
        if (deltaX < 0) {
          handleNextSlide()
        } else {
          handlePrevSlide()
        }
      }
    }
    touchStartXRef.current = null
    setIsPaused(false)
  }

  const handleBlurCapture = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsPaused(false)
    }
  }

  const handleExplore = () => {
    const recommendedEl = document.getElementById('recommended-section')
    if (recommendedEl) {
      recommendedEl.scrollIntoView({ behavior: 'smooth' })
    } else if (onNavigate) {
      onNavigate('books')
    }
  }

  const handleBookClick = (book) => {
    if (onSelectBook) {
      onSelectBook(book)
    }
  }

  const markImageBroken = (key) => {
    setBrokenImages((prev) => ({ ...prev, [key]: true }))
  }

  return (
    <section className="ph-hero-section" aria-label="Hero Showcase">
      <div className="ph-hero-container">
        {/* Two Column Hero Grid */}
        <div className="ph-hero-grid">
          {/* Left Column: Calligraphic Title Artwork, Subtext, CTA */}
          <div className="ph-hero-left">
            <h1 className="ph-hero-title ph-hero-title--art">
              <span className="ph-sr-only">DARUL BUSHRA — دار البشرى</span>
              <span className="ph-hero-calligraphy-frame" aria-hidden="true">
                <img
                  src={darulBushraTextImg}
                  alt="DARUL BUSHRA"
                  className="ph-hero-title-img"
                  loading="eager"
                  decoding="async"
                />
              </span>
            </h1>
            <div className="ph-hero-gold-rule" aria-hidden="true" />
            <p className="ph-hero-desc">
              وليكثر من المطالعة فإنه ما يخلو كتاب من فائدة
            </p>
            <button
              type="button"
              className="ph-hero-cta-btn"
              onClick={handleExplore}
              id="btn-hero-explore"
            >
              <span>Explore Now</span>
              <span className="ph-cta-arrow" aria-hidden="true">→</span>
            </button>
          </div>

          {/* Right Column: Dynamic 3-Book Group Slider */}
          <div
            className="ph-hero-right"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocusCapture={() => setIsPaused(true)}
            onBlurCapture={handleBlurCapture}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            aria-roledescription="carousel"
            aria-label="Published books showcase"
          >
            {slides.length > 0 ? (
              <>
                <div className="ph-arches-viewport">
                  <div
                    className={`ph-arches-track ${prefersReducedMotion ? 'ph-arches-track--reduced' : ''}`}
                    style={{ transform: `translate3d(-${currentSlide * 100}%, 0, 0)` }}
                  >
                    {slides.map((group, slideIdx) => (
                      <div
                        key={`slide-${slideIdx}-${group.map((b) => b.id).join('-')}`}
                        className="ph-arches-slide"
                        aria-hidden={slideIdx !== currentSlide}
                      >
                        <div className="ph-arches-row">
                          {group.map((book, index) => {
                            const archBg = ARCH_COLORS[index % ARCH_COLORS.length]
                            const hasValidImage = Boolean(book.coverImage) && !brokenImages[`arch-${book.id}`]
                            return (
                              <div
                                key={book.id}
                                className="ph-arch-card"
                                style={{ backgroundColor: archBg }}
                                onClick={() => handleBookClick(book)}
                                role="button"
                                tabIndex={slideIdx === currentSlide ? 0 : -1}
                                aria-label={`View ${book.title}`}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault()
                                    handleBookClick(book)
                                  }
                                }}
                              >
                                <div className="ph-arch-book-wrapper">
                                  {hasValidImage ? (
                                    <img
                                      src={book.coverImage}
                                      alt={book.title}
                                      className="ph-arch-book-img"
                                      loading="eager"
                                      decoding="async"
                                      onError={() => markImageBroken(`arch-${book.id}`)}
                                    />
                                  ) : (
                                    <div className="ph-arch-book-fallback" aria-hidden="true">✦</div>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Subtle Slide Controls & Indicators */}
                {slides.length > 1 && (
                  <div className="ph-hero-slider-controls">
                    <button
                      type="button"
                      className="ph-hero-nav-btn"
                      onClick={handlePrevSlide}
                      aria-label="Previous books group"
                    >
                      ‹
                    </button>

                    <div className="ph-hero-dots" role="tablist" aria-label="Book slider groups">
                      {slides.map((_, dotIdx) => (
                        <button
                          key={dotIdx}
                          type="button"
                          className={`ph-hero-dot ${dotIdx === currentSlide ? 'ph-hero-dot--active' : ''}`}
                          onClick={() => goToSlide(dotIdx)}
                          aria-label={`Show books group ${dotIdx + 1} of ${slides.length}`}
                          role="tab"
                          aria-selected={dotIdx === currentSlide}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      className="ph-hero-nav-btn"
                      onClick={handleNextSlide}
                      aria-label="Next books group"
                    >
                      ›
                    </button>
                  </div>
                )}
              </>
            ) : isLoading ? (
              <div className="ph-arches-row ph-arches-row--loading" aria-hidden="true">
                {ARCH_COLORS.map((archBg, idx) => (
                  <div
                    key={idx}
                    className="ph-arch-card ph-arch-card--skeleton"
                    style={{ backgroundColor: archBg }}
                  />
                ))}
              </div>
            ) : (
              <div className="ph-hero-empty-state" role="status">
                <span className="ph-hero-empty-ornament" aria-hidden="true">✦</span>
                <p className="ph-hero-empty-text">
                  Our latest published editions will appear here soon.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Author Quick-Access Row (only rendered when added books specify scholars) */}
        {featuredAuthors.length > 0 && (
          <div className="ph-authors-strip" aria-label="Featured Authors">
            {featuredAuthors.map((author) => {
              const hasValidAvatar = Boolean(author.avatar) && !brokenImages[author.id]
              return (
                <button
                  key={author.id}
                  type="button"
                  className="ph-author-pill"
                  onClick={() => {
                    if (onSelectBook && author.book) {
                      onSelectBook(author.book)
                    }
                  }}
                  title={`View ${author.name}`}
                >
                  {hasValidAvatar ? (
                    <img
                      src={author.avatar}
                      alt={author.name}
                      className="ph-author-avatar-img"
                      onError={() => markImageBroken(author.id)}
                    />
                  ) : (
                    <span className="ph-author-avatar-fallback" aria-hidden="true">
                      {author.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="ph-author-pill-text">{author.displayText}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
