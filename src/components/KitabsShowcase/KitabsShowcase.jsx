import React, { useState, useMemo, useRef } from 'react'
import { getLatestPublishedBooks } from '../../services/firebase'
import './KitabsShowcase.css'

export function KitabsShowcase({
  books = [],
  isLoading = false,
  firebaseError = null,
  onNavigate,
  onAddToCart,
  onSelectBook,
}) {
  const [addedBookId, setAddedBookId] = useState(null)
  const [brokenImages, setBrokenImages] = useState({})
  const [activeSlide, setActiveSlide] = useState(0)
  const carouselRef = useRef(null)

  // Show only the latest 3 published books sorted newest-first by timestamp
  const showcaseBooks = useMemo(() => {
    return getLatestPublishedBooks(books, 3)
  }, [books])

  const handleCarouselScroll = () => {
    const el = carouselRef.current
    if (!el || showcaseBooks.length <= 1) return
    const maxScroll = el.scrollWidth - el.clientWidth
    if (maxScroll <= 0) return
    const ratio = el.scrollLeft / maxScroll
    const idx = Math.min(
      showcaseBooks.length - 1,
      Math.max(0, Math.round(ratio * (showcaseBooks.length - 1)))
    )
    setActiveSlide(idx)
  }

  const handleAddToCartClick = (e, book) => {
    e.stopPropagation()
    if (onAddToCart) {
      onAddToCart(book)
      setAddedBookId(book.id)
      setTimeout(() => setAddedBookId(null), 1800)
    }
  }

  const handleBookCardClick = (book) => {
    if (onSelectBook) {
      onSelectBook(book)
    }
  }

  const handleSeeAll = (e) => {
    e.preventDefault()
    if (onNavigate) {
      onNavigate('books')
    }
  }

  const markImageBroken = (bookId) => {
    setBrokenImages((prev) => ({ ...prev, [bookId]: true }))
  }

  return (
    <section className="ph-showcase-section" id="recommended-section" aria-label="Available Books">
      <div className="ph-showcase-container">
        <div className="ph-section-block">
          <div className="ph-section-header">
            <h2 className="ph-section-title">Available Kithabs </h2>
            {showcaseBooks.length > 0 && (
              <a
                href="#books"
                className="ph-see-all-link"
                onClick={handleSeeAll}
                aria-label="View All Books"
              >
                <span>View All Books</span>
                <span className="ph-see-all-arrow" aria-hidden="true">&gt;</span>
              </a>
            )}
          </div>

          {isLoading ? (
            <div className="ph-showcase-empty" role="status">
              <div className="ph-showcase-empty-ornament">✦</div>
              <p className="ph-showcase-empty-desc">
                Loading available books...
              </p>
            </div>
          ) : firebaseError ? (
            <div className="ph-showcase-empty ph-showcase-empty--error" role="alert">
              <div className="ph-showcase-empty-ornament">⚠</div>
              <h3 className="ph-showcase-empty-title">
                Unable to load books from database
              </h3>
              <p className="ph-showcase-empty-desc">{firebaseError}</p>
            </div>
          ) : showcaseBooks.length === 0 ? (
            <div className="ph-showcase-empty" role="status">
              <div className="ph-showcase-empty-ornament">✦</div>
              <p className="ph-showcase-empty-desc">
                Our collection is being prepared. New titles will be available soon.
              </p>
            </div>
          ) : (
                          <>
                            <div
                              className="ph-recommended-grid"
                              ref={carouselRef}
                              onScroll={handleCarouselScroll}
                            >
                              {showcaseBooks.map((book) => {
                                const isAdded = addedBookId === book.id
                                const scholarName = (book.scholarName || '').trim()
                                const scholarText = scholarName ? `By ${scholarName}` : ''
                                const hasValidImage = Boolean(book.coverImage) && !brokenImages[book.id]
                                return (
                    <div
                      key={book.id}
                      className="ph-book-card"
                      onClick={() => handleBookCardClick(book)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          handleBookCardClick(book)
                        }
                      }}
                      aria-label={`${book.title}${scholarName ? ` by ${scholarName}` : ''}`}
                    >
                      {/* Left: Book Cover Image */}
                      <div className="ph-book-cover-frame">
                        {hasValidImage ? (
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            className="ph-book-cover-img"
                            loading="lazy"
                            onError={() => markImageBroken(book.id)}
                          />
                        ) : (
                          <div className="ph-book-cover-fallback" aria-hidden="true">
                            <span>✦</span>
                          </div>
                        )}
                      </div>

                      {/* Right: Book Details */}
                      <div className="ph-book-details">
                        <h3 className="ph-book-title">{book.title}</h3>
                        {book.subtitle && (
                          <div className="ph-book-subtitle">{book.subtitle}</div>
                        )}
                        {scholarText && <div className="ph-book-author">{scholarText}</div>}

                        <div className="ph-book-rating-price">
                          {book.rating && (
                            <>
                              <span className="ph-star-icon" aria-hidden="true">★</span>
                              <span className="ph-rating-val">{book.rating}</span>
                            </>
                          )}
                          <span className="ph-price-val" style={!book.rating ? { marginLeft: 0 } : undefined}>
                            ₹{book.price}
                          </span>
                        </div>

                        <button
                          type="button"
                          className={`ph-add-cart-btn ${isAdded ? 'ph-add-cart-btn--added' : ''}`}
                          onClick={(e) => handleAddToCartClick(e, book)}
                          aria-label={`Add ${book.title} to cart`}
                        >
                          {isAdded ? '✓ Added' : 'Add to cart'}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

                            {/* Mobile Carousel Swipe Hint & Dots */}
                            {showcaseBooks.length > 1 && (
                <div className="ph-carousel-controls" aria-hidden="true">
                  <div className="ph-carousel-dots">
                    {showcaseBooks.map((book, idx) => (
                      <span
                        key={book.id}
                        className={`ph-carousel-dot ${idx === activeSlide ? 'ph-carousel-dot--active' : ''}`}
                      />
                    ))}
                  </div>
                  <span className="ph-carousel-swipe-hint">Swipe to browse →</span>
                </div>
              )}

                          <div className="ph-showcase-footer-cta">
                            <button
                              type="button"
                              className="ph-view-all-btn"
                              onClick={handleSeeAll}
                              id="btn-showcase-view-all"
                            >
                              <span>View All Books</span>
                              <span aria-hidden="true">→</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
    </section>
          )
          }
