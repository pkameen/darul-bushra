import React, { useState, useMemo } from 'react'
import './Hero.css'

const ARCH_COLORS = ['#EFEBE4', '#DEE9E6', '#EFECE5']

  export function Hero({ books = [], onNavigate, onSelectBook }) {
    const [activeDot, setActiveDot] = useState(0)
    const [brokenImages, setBrokenImages] = useState({})

        // Show up to 3 published books in the hero arches (featured books prioritized)
        const heroBooks = useMemo(() => {
          if (!Array.isArray(books) || books.length === 0) return []
          const sorted = [...books].sort((a, b) => {
            if (a.featured && !b.featured) return -1
            if (!a.featured && b.featured) return 1
            return (a.sortOrder || 0) - (b.sortOrder || 0)
          })
          return sorted.slice(0, 3)
        }, [books])

        // Derive featured authors dynamically from added books
        const featuredAuthors = useMemo(() => {
          const seen = new Set()
          const authors = []
          for (const book of books) {
            const authorName = (book.author || '').trim()
            if (!authorName) continue
            const key = authorName.toLowerCase()
            if (seen.has(key)) continue
            seen.add(key)
            authors.push({
              id: `author-${book.id}`,
              name: authorName,
              displayText: `Latest from ${authorName} >`,
              avatar: book.coverImage || '',
              book,
            })
        if (authors.length >= 4) break
      }
    return authors
    }, [books])

    const currentActiveDot =
      heroBooks.length > 0 && activeDot < heroBooks.length ? activeDot : 0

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
                                      {/* Two Column Hero Grid (collapses to centered single column when no books are published) */}
                                      <div className={`ph-hero-grid ${heroBooks.length === 0 ? 'ph-hero-grid--empty' : ''}`}>
                                        {/* Left Column: Heading, Subtext, CTA */}
                                        <div className="ph-hero-left">
                                          <h1 className="ph-hero-title">
                                            Find Your<br />Kithbs
                                          </h1>
                                          <p className="ph-hero-desc">
                                            Discover a world where every page brings a new adventure.
                                            <br />
                                            At Darul Bushra, we curate a diverse collection of books.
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

                                        {/* Right Column: Book Arches Pedestals (only rendered when books exist) */}
                                        {heroBooks.length > 0 && (
                                          <div className="ph-hero-right">
                                            <div className="ph-arches-row">
                                              {heroBooks.map((book, index) => {
                                                const isActive = index === currentActiveDot
                                                const archBg = ARCH_COLORS[index % ARCH_COLORS.length]
                                                const hasValidImage = Boolean(book.coverImage) && !brokenImages[`arch-${book.id}`]
                                                return (
                                                  <div
                                                    key={book.id}
                                                    className={`ph-arch-card ${isActive ? 'ph-arch-card--active' : ''}`}
                                                    style={{ backgroundColor: archBg }}
                                                    onClick={() => {
                                                      setActiveDot(index)
                                                      handleBookClick(book)
                                                    }}
                                                    role="button"
                                                    tabIndex={0}
                                                    aria-label={`View ${book.title}`}
                                                    onKeyDown={(e) => {
                                                      if (e.key === 'Enter' || e.key === ' ') {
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

                                        {/* Pagination Dots */}
                                        {heroBooks.length > 1 && (
                                          <div className="ph-hero-dots" role="tablist" aria-label="Featured book slide dots">
                                            {heroBooks.map((_, dotIdx) => (
                                              <button
                                                key={dotIdx}
                                                type="button"
                                                className={`ph-hero-dot ${dotIdx === currentActiveDot ? 'ph-hero-dot--active' : ''}`}
                                                onClick={() => setActiveDot(dotIdx)}
                                                aria-label={`Go to slide ${dotIdx + 1}`}
                                                role="tab"
                                                aria-selected={dotIdx === currentActiveDot}
                                              />
                                            ))}
                                          </div>
                                        )}
                                      </div>
          )}
                                  </div>

                                {/* Author Quick-Access Row (only rendered when added books specify authors) */ }
                                {
                                  featuredAuthors.length > 0 && (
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
