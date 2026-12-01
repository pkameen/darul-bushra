import React, { useState, useMemo } from 'react'
import { getBookTimestamp } from '../../services/firebase'
import './BooksPage.css'

export function BooksPage({
  books = [],
  isLoading = false,
  firebaseError = null,
  onAddToCart,
  onSelectBook,
}) {
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('latest')
  const [addedBookId, setAddedBookId] = useState(null)
  const [brokenImages, setBrokenImages] = useState({})

  // Filter and sort books (no category filtering on public storefront)
  const filteredBooks = useMemo(() => {
    const result = books.filter((book) => {
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase()
        const titleMatch = book.title?.toLowerCase().includes(term)
        const subtitleMatch = book.subtitle?.toLowerCase().includes(term)
        const scholarMatch = book.scholarName?.toLowerCase().includes(term)
        const descMatch = (book.shortDescription || book.fullDescription)?.toLowerCase().includes(term)
        return titleMatch || subtitleMatch || scholarMatch || descMatch
      }
      return true
    })

    result.sort((a, b) => {
      const aFeatured = a.isFeatured === true
      const bFeatured = b.isFeatured === true
      if (aFeatured !== bFeatured) {
        return aFeatured ? -1 : 1
      }

      if (sortBy === 'price-low') {
        return a.price - b.price
      }
      if (sortBy === 'price-high') {
        return b.price - a.price
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title)
      }

      const timeDiff = getBookTimestamp(b) - getBookTimestamp(a)
      if (timeDiff !== 0) return timeDiff
      return (a.sortOrder || 0) - (b.sortOrder || 0)
    })

    return result
  }, [books, searchTerm, sortBy])

  const handleAddToCart = (e, book) => {
    e.stopPropagation()
    if (onAddToCart) {
      onAddToCart(book)
      setAddedBookId(book.id)
      setTimeout(() => setAddedBookId(null), 1800)
    }
  }

  const markImageBroken = (bookId) => {
    setBrokenImages((prev) => ({ ...prev, [bookId]: true }))
  }

  return (
    <section className="db-catalogue-page">
      <div className="db-catalogue-container">
        {/* Header */}
        <header className="db-catalogue-header">
          <div className="db-catalogue-badge">
            <span>✦</span> Complete Classical Library
          </div>
          <h1 className="db-catalogue-title">Available Books</h1>
          <p className="db-catalogue-subtitle">
            Authentic treatises, commentaries, and scholarly masterworks published by DARUL BUSHRA.
          </p>
          <div className="db-catalogue-ornament-line" aria-hidden="true" />
        </header>

        {/* Search & Sort Bar (Only shown if books exist) */}
        {!isLoading && !firebaseError && books.length > 0 && (
          <div className="db-catalogue-controls">
            <div className="db-catalogue-search-box">
              <span className="db-search-icon" aria-hidden="true">🔍</span>
              <input
                type="text"
                className="db-catalogue-search-input"
                placeholder="Search by title, subtitle, or scholar..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search books catalogue"
                id="books-search-input"
              />
              {searchTerm && (
                <button
                  type="button"
                  className="db-search-clear-btn"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Sort Dropdown & Counter */}
            <div className="db-catalogue-meta-bar">
              <span className="db-catalogue-count">
                Showing <strong>{filteredBooks.length}</strong> of {books.length} published editions
              </span>

              <div className="db-catalogue-sort-box">
                <label htmlFor="books-sort-select" className="db-sort-label">Sort by:</label>
                <select
                  id="books-sort-select"
                  className="db-catalogue-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="latest">Newest First</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="title">Title: A to Z</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="db-catalogue-empty" role="status">
            <div className="db-catalogue-empty-ornament">✦</div>
            <p className="db-catalogue-empty-desc">
              Loading available books...
            </p>
          </div>
        )}

        {/* Firebase Connection Error State */}
        {!isLoading && firebaseError && (
          <div className="db-catalogue-empty" role="alert">
            <div className="db-catalogue-empty-ornament">⚠</div>
            <h2 className="db-catalogue-empty-title">
              Unable to load books from database
            </h2>
            <p className="db-catalogue-empty-desc">{firebaseError}</p>
          </div>
        )}

        {/* Empty State: No Books in Firebase */}
        {!isLoading && !firebaseError && books.length === 0 && (
          <div className="db-catalogue-empty" role="status">
            <div className="db-catalogue-empty-ornament">✦</div>
            <p className="db-catalogue-empty-desc">
              Our collection is being prepared. New titles will be available soon.
            </p>
          </div>
        )}

        {/* Empty Search Result */}
        {!isLoading && !firebaseError && books.length > 0 && filteredBooks.length === 0 && (
          <div className="db-catalogue-empty" role="status">
            <div className="db-catalogue-empty-ornament">🔍</div>
            <h2 className="db-catalogue-empty-title">No matching books found</h2>
            <p className="db-catalogue-empty-desc">
              No editions matched "{searchTerm}".
              Try searching with another keyword.
            </p>
            <button
              type="button"
              className="db-btn db-btn-secondary"
              onClick={() => setSearchTerm('')}
            >
              Reset Search
            </button>
          </div>
        )}

        {/* The Books Grid (Desktop and Mobile) */}
        {!isLoading && !firebaseError && filteredBooks.length > 0 && (
          <div className="db-catalogue-grid">
            {
              filteredBooks.map((book) => {
                const hasValidImage = Boolean(book.coverImage) && !brokenImages[book.id]
                return (
                  <article
                    key={book.id}
                    className="db-catalogue-card"
                    onClick={() => onSelectBook && onSelectBook(book)}
                    tabIndex={0}
                    role="button"
                    aria-label={`View details for ${book.title}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        if (onSelectBook) {
                          onSelectBook(book)
                        }
                      }
                    }}
                  >
                    {/* Book Cover */}
                    <div className="db-catalogue-cover-box">
                      {hasValidImage ? (
                        <img
                          src={book.coverImage}
                          alt={`Cover of ${book.title}`}
                          className="db-catalogue-cover-img"
                          loading="lazy"
                          onError={() => markImageBroken(book.id)}
                        />
                      ) : (
                        <div className="db-catalogue-cover-fallback">
                          <div className="db-cover-fallback-arch" />
                          <span className="db-cover-fallback-star">✦</span>
                          <span className="db-cover-fallback-title">{book.title}</span>
                        </div>
                      )}
                      <div className="db-catalogue-cover-frame" />
                      {book.isFeatured === true && (
                        <span className="db-catalogue-featured-badge">Featured</span>
                      )}
                    </div>

                    {/* Card Body */}
                    <div className="db-catalogue-body">
                      <h2 className="db-catalogue-book-title">{book.title}</h2>

                      {book.subtitle && (
                        <p className="db-catalogue-book-subtitle">{book.subtitle}</p>
                      )}

                      {book.scholarName && (
                        <p className="db-catalogue-scholar">By {book.scholarName}</p>
                      )}

                      {book.volumes && (
                        <div className="db-catalogue-binding">
                          <span>{book.volumes}</span>
                        </div>
                      )}

                      {book.shortDescription && (
                        <>
                          <p className="db-catalogue-snippet">{book.shortDescription}</p>
                          {book.shortDescription.length > 55 && (
                            <button
                              type="button"
                              className="db-catalogue-readmore-btn"
                              onClick={(e) => {
                                e.stopPropagation()
                                if (onSelectBook) onSelectBook(book)
                              }}
                            >
                              Read More
                            </button>
                          )}
                        </>
                      )}

                      <div className="db-catalogue-card-footer">
                        <div className="db-catalogue-price-box">
                          <span className="db-catalogue-price">₹{book.price}</span>
                          {book.comparePrice && book.comparePrice > book.price && (
                            <span className="db-catalogue-compare">₹{book.comparePrice}</span>
                          )}
                        </div>

                        <button
                          type="button"
                          className={`db-catalogue-add-btn ${addedBookId === book.id ? 'db-catalogue-add-btn--added' : ''
                            }`}
                          onClick={(e) => handleAddToCart(e, book)}
                          aria-label={`Add ${book.title} to cart`}
                        >
                          {addedBookId === book.id ? '✓ Added' : 'Add to Cart'}
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
          </div>
        )}
      </div>
    </section>
  )
}
