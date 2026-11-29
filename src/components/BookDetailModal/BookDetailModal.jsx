import React, { useEffect, useState } from 'react'
import './BookDetailModal.css'

export function BookDetailModal({ book, onClose, onAddToCart }) {
  const [added, setAdded] = useState(false)
  const [imageError, setImageError] = useState(false)

  // Handle escape key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [onClose])

  if (!book) return null

  const handleAdd = () => {
    onAddToCart(book)
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <div
      className="db-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-book-title"
    >
      <div
        className="db-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="db-modal-close"
          onClick={onClose}
          aria-label="Close book details"
        >
          ✕
        </button>

        <div className="db-modal-body">
          {/* Book Cover Image */}
          <div className="db-modal-cover-wrapper">
            {
              book.coverImage && !imageError ? (
                <img
                  src={book.coverImage}
                  alt={`Cover of ${book.title}`}
                  className="db-modal-cover-image"
                  loading="eager"
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className="db-modal-cover-placeholder">
                  <span className="db-modal-cover-ornament">✦</span>
                  <span className="db-modal-cover-placeholder-title">{book.title}</span>
                </div>
              )
            }
            < div className="db-modal-cover-accent-border" />
          </div>

          {/* Book Editorial Information */}
          <div className="db-modal-info">
            {book.featured && (
              <div className="db-modal-category">
                <span className="db-featured-tag">✦ Featured Masterwork</span>
              </div>
            )}

            <h2 id="modal-book-title" className="db-modal-title">{book.title}</h2>
            {book.subtitle && <p className="db-modal-subtitle">{book.subtitle}</p>}

            <div className="db-modal-author">
              <span className="db-modal-label">Scholar:</span>
              <span className="db-modal-value db-author-highlight">{book.author || 'Classical Luminary'}</span>
            </div>

            <div className="db-modal-specs-grid">
              {book.volumes && (
                <div className="db-spec-item">
                  <span className="db-spec-label">Binding &amp; Volumes</span>
                  <span className="db-spec-value">{book.volumes}</span>
                </div>
              )}
              {book.language && (
                <div className="db-spec-item">
                  <span className="db-spec-label">Language</span>
                  <span className="db-spec-value">{book.language}</span>
                </div>
              )}
              {book.publisher && (
                <div className="db-spec-item">
                  <span className="db-spec-label">Publisher</span>
                  <span className="db-spec-value">{book.publisher}</span>
                </div>
              )}
              {book.pageCount && (
                <div className="db-spec-item">
                  <span className="db-spec-label">Pages</span>
                  <span className="db-spec-value">{book.pageCount} pp.</span>
                </div>
              )}
              {book.isbn && (
                <div className="db-spec-item">
                  <span className="db-spec-label">ISBN / Reference</span>
                  <span className="db-spec-value">{book.isbn}</span>
                </div>
              )}
            </div>

            <div className="db-modal-separator" />

            <div className="db-modal-description">
              <h3 className="db-desc-heading">About This Edition</h3>
              <p>{book.fullDescription || book.shortDescription || 'An authentic classical scholarly edition crafted according to traditional Islamic bookbinding excellence.'}</p>
            </div>

            <div className="db-modal-footer">
              <div className="db-modal-pricing">
                <span className="db-modal-price">₹{book.price}</span>
                {book.comparePrice && book.comparePrice > book.price && (
                  <span className="db-modal-compare-price">₹{book.comparePrice}</span>
                )}
              </div>

              <button
                type="button"
                className={`db-modal-add-btn ${added ? 'db-modal-add-btn--added' : ''}`}
                onClick={handleAdd}
                id="btn-modal-add-cart"
              >
                {added ? '✓ Added to Cards' : 'Add to Cards Portfolio'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
