import React, { useState, useEffect } from 'react'
import logoImg from '../../assets/darul-bushra.logo.png'
import { GalleryAdminSection } from './GalleryAdminSection'
import {
  loginAdmin,
  subscribeToAdminAuth,
  signOutAdmin,
  validateImageFile,
  uploadBookImageToStorage,
  saveBookToFirebase,
  deleteBookFromFirebase,
  toggleBookStatusInFirebase,
  isValidImageUrl,
} from '../../services/firebase'
import './AdminPanel.css'

const EMPTY_BOOK_FORM = {
  id: '',
  title: '',
  scholarName: '',
  description: '',
  price: '',
  isFeatured: false,
  existingImageUrl: '',
  createdAt: '',
}

export function AdminPanel({ allBooks = [], allGalleryItems = [], firebaseError = null, onNavigate }) {
  // Authentication state (memory / Firebase Auth / HttpOnly server cookie — never localStorage password checks)
  const [authToken, setAuthToken] = useState(null)
  const [isCheckingSession, setIsCheckingSession] = useState(true)
  const [userId, setUserId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  const [authError, setAuthError] = useState('')

  // Minimal view state: 'manage' | 'form'
  const [activeView, setActiveView] = useState('manage')
  const [editingBook, setEditingBook] = useState(null)
  const [formData, setFormData] = useState(EMPTY_BOOK_FORM)
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Feedback banners
  const [actionSuccess, setActionSuccess] = useState('')
  const [actionError, setActionError] = useState('')

  // Delete confirmation modal
  const [deletingBook, setDeletingBook] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Sync Firebase Auth or HttpOnly server session cleanly
  useEffect(() => {
      const unsubscribe = subscribeToAdminAuth((session, denialReason) => {
        if (session?.token) {
          setAuthToken(session.token)
          setAuthError('')
        } else {
          setAuthToken(null)
          if (denialReason) {
            setAuthError(denialReason)
          }
        }
        setIsCheckingSession(false)
      })
      return () => {
        if (typeof unsubscribe === 'function') unsubscribe()
      }
    }, [])

    // Revoke object URL when preview changes or unmounts
    useEffect(() => {
      return () => {
        if (previewUrl && previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(previewUrl)
        }
      }
    }, [previewUrl])

    // Auto-dismiss success banner after 4 seconds
    useEffect(() => {
      if (!actionSuccess) return
      const timer = setTimeout(() => setActionSuccess(''), 4000)
      return () => clearTimeout(timer)
    }, [actionSuccess])

    const isAuthenticated = Boolean(authToken)

    const handleLogin = async (e) => {
      e.preventDefault()
      setAuthError('')
      setIsLoggingIn(true)
      try {
        const result = await loginAdmin({ userId, password })
        setAuthToken(result.token)
        setPassword('')
        setShowPassword(false)
      } catch (err) {
        setAuthError(err?.message || 'Incorrect User ID or password.')
      } finally {
        setIsLoggingIn(false)
      }
    }

    const handleLogout = async () => {
      await signOutAdmin()
      setAuthToken(null)
      setActiveView('manage')
      setEditingBook(null)
      setFormData(EMPTY_BOOK_FORM)
      setSelectedFile(null)
      setPreviewUrl('')
      setActionSuccess('')
      setActionError('')
    }

    const handleOpenAddBook = () => {
      setEditingBook(null)
      setFormData({
        ...EMPTY_BOOK_FORM,
        id: `book-${Date.now().toString(36)}`,
      })
      setSelectedFile(null)
      setPreviewUrl('')
      setFormError('')
      setActionError('')
      setActiveView('form')
    }

    const handleOpenEditBook = (book) => {
      const currentImage = book.imageUrl || book.coverImage || ''
      const isFeatured =
        typeof book.isFeatured === 'boolean'
          ? book.isFeatured
          : Boolean(book.featured)
      setEditingBook(book)
      setFormData({
        id: book.id,
        title: book.title || '',
        scholarName: book.scholarName || book.author || '',
        description: book.description || book.shortDescription || '',
        price: book.price !== undefined && book.price !== null ? String(book.price) : '',
        isFeatured,
        existingImageUrl: currentImage,
        createdAt: book.createdAt || '',
      })
      setSelectedFile(null)
      setPreviewUrl(currentImage)
      setFormError('')
      setActionError('')
      setActiveView('form')
    }

    const handleCancelForm = () => {
      setActiveView('manage')
      setEditingBook(null)
      setSelectedFile(null)
      setPreviewUrl('')
      setFormError('')
    }

    const handleImageSelection = (e) => {
      const file = e.target.files?.[0]
      if (!file) return

      const validation = validateImageFile(file)
      if (!validation.isValid) {
        setFormError(validation.error)
        return
      }

      setFormError('')
      setSelectedFile(file)
      setPreviewUrl(URL.createObjectURL(file))
    }

    const handleSaveBook = async (publishNow) => {
      setFormError('')
      setActionError('')

      const trimmedTitle = formData.title.trim()
      const trimmedScholarName = formData.scholarName.trim()
      const trimmedDesc = formData.description.trim()
      const numericPrice = parseFloat(formData.price)

      if (!trimmedTitle) {
        setFormError('Book name is required.')
        return
      }
      if (isNaN(numericPrice) || numericPrice <= 0) {
        setFormError('Book price must be greater than ₹0.')
        return
      }

      let finalImageUrl = formData.existingImageUrl

      if (!selectedFile && !isValidImageUrl(finalImageUrl)) {
        setFormError('Please upload a book cover image.')
        return
      }

      setIsSaving(true)
      try {
        if (selectedFile) {
          finalImageUrl = await uploadBookImageToStorage(selectedFile, authToken)
        }

        const { author: _legacyAuthor, featured: _legacyFeatured, ...baseBook } = editingBook || {}
        const payload = {
          ...baseBook,
          id: formData.id,
          title: trimmedTitle,
          scholarName: trimmedScholarName,
          description: trimmedDesc,
          shortDescription: trimmedDesc,
          price: numericPrice,
          isFeatured: Boolean(formData.isFeatured),
          imageUrl: finalImageUrl,
          coverImage: finalImageUrl,
          published: publishNow,
          status: publishNow ? 'published' : 'draft',
          createdAt: formData.createdAt || new Date().toISOString(),
        }

        await saveBookToFirebase(payload, authToken)

        setActionSuccess(
          publishNow
            ? `"${trimmedTitle}" has been published.`
            : `"${trimmedTitle}" has been saved as a draft.`
        )
        setActiveView('manage')
        setEditingBook(null)
        setSelectedFile(null)
        setPreviewUrl('')
      } catch (err) {
        setFormError(err?.message || 'Unable to save book.')
      } finally {
        setIsSaving(false)
      }
    }

    const handleTogglePublish = async (book) => {
      setActionError('')
      const nextPublished = !(book.published === true || book.status === 'published')
      try {
        await toggleBookStatusInFirebase(book, nextPublished, authToken)
        setActionSuccess(
          `"${book.title}" is now ${nextPublished ? 'Published' : 'Draft'}.`
        )
      } catch (err) {
        setActionError(err?.message || 'Failed to update publication status.')
      }
    }

    const handleConfirmDelete = async () => {
      if (!deletingBook) return
      setIsDeleting(true)
      setActionError('')
      try {
        await deleteBookFromFirebase(deletingBook.id, authToken)
        setActionSuccess(`"${deletingBook.title}" has been deleted.`)
        setDeletingBook(null)
      } catch (err) {
        setActionError(err?.message || 'Failed to delete book.')
      } finally {
        setIsDeleting(false)
      }
    }

    // ==============================================================
    // VIEW 1: SIMPLE & SECURE ADMIN LOGIN
    // ==============================================================
    if (!isAuthenticated) {
      return (
        <section className="db-admin-login-page" aria-label="Admin Login">
          <div className="db-admin-login-card">
            <div className="db-admin-login-logo-wrap">
              <img
                src={logoImg}
                alt="DARUL BUSHRA"
                className="db-admin-login-logo"
              />
            </div>

            <h1 className="db-admin-login-title">Admin Login</h1>
            <p className="db-admin-login-subtitle">
              Sign in to add, edit, or publish books on DARUL BUSHRA.
            </p>

            {isCheckingSession ? (
              <div className="db-admin-loading-note" role="status">
                Checking authorization session...
              </div>
            ) : (
              <form onSubmit={handleLogin} className="db-admin-login-form">
                <div className="db-form-group">
                  <label htmlFor="admin-user-id-input" className="db-form-label">
                    User ID
                  </label>
                  <input
                    type="text"
                    id="admin-user-id-input"
                    className="db-form-input"
                    placeholder="Enter Admin User ID"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    disabled={isLoggingIn}
                    autoComplete="username"
                    autoFocus
                    required
                  />
                </div>

                <div className="db-form-group">
                  <label htmlFor="admin-password-input" className="db-form-label">
                    Admin Password
                  </label>
                  <div className="db-password-input-wrap">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="admin-password-input"
                      className="db-form-input db-password-input"
                      placeholder="Enter admin password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={isLoggingIn}
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      className="db-password-toggle-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      disabled={isLoggingIn}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                {authError && (
                  <div className="db-admin-auth-error" role="alert">
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  className="db-btn db-btn-primary db-login-submit-btn"
                  id="btn-admin-login-submit"
                  disabled={isLoggingIn}
                >
                  {isLoggingIn ? 'Signing in...' : 'Login'}
                </button>
              </form>
            )}

            <button
              type="button"
              className="db-login-back-link"
              onClick={() => onNavigate && onNavigate('home')}
            >
              ← Back to Storefront
            </button>
          </div>
        </section>
      )
    }

    // ==============================================================
    // VIEW 2: MINIMAL ADMIN DASHBOARD
    // ==============================================================
    return (
      <section className="db-admin-dashboard-page" aria-label="Admin Dashboard">
        <div className="db-admin-dashboard-container">
          {/* Simple Header Navigation: Add New Book | Manage Books | Add Gallery Images | Logout */}
          <header className="db-admin-top-bar">
            <div className="db-admin-brand-row">
              <img
                src={logoImg}
                alt="DARUL BUSHRA"
                className="db-admin-header-logo"
              />
              <h1 className="db-admin-title">DARUL BUSHRA Admin</h1>
            </div>

            <div className="db-admin-header-actions">
              <button
                type="button"
                className={`db-btn ${activeView === 'form' && !editingBook ? 'db-btn-primary' : 'db-btn-secondary'}`}
                onClick={handleOpenAddBook}
                id="btn-admin-add-new-book"
              >
                Add New Book
              </button>
              <button
                type="button"
                className={`db-btn ${activeView === 'manage' ? 'db-btn-primary' : 'db-btn-secondary'}`}
                onClick={() => setActiveView('manage')}
                id="btn-admin-manage-books"
              >
                Manage Books
              </button>
              <button
                type="button"
                className={`db-btn ${activeView === 'gallery' ? 'db-btn-primary' : 'db-btn-secondary'}`}
                onClick={() => {
                  setActionError('')
                  setActiveView('gallery')
                }}
                id="btn-admin-add-gallery"
              >
                Add Gallery Images
              </button>
              <button
                type="button"
                className="db-btn db-btn-clear"
                onClick={handleLogout}
                id="btn-admin-logout"
              >
                Logout
              </button>
            </div>
          </header>

          {/* Feedback Banners */}
          {firebaseError && (
            <div className="db-admin-banner db-admin-banner--error" role="alert">
              Firebase connection error: {firebaseError}
            </div>
          )}
          {actionSuccess && (
            <div className="db-admin-banner db-admin-banner--success" role="status">
              {actionSuccess}
            </div>
          )}
          {actionError && (
            <div className="db-admin-banner db-admin-banner--error" role="alert">
              {actionError}
            </div>
          )}

          {/* ==============================================================
            SUBVIEW A: ADD NEW BOOK / EDIT BOOK (4 FIELDS ONLY)
            ============================================================== */}
          {activeView === 'form' && (
            <div className="db-simple-form-card">
              <h2 className="db-simple-form-heading">
                {editingBook ? 'Edit Book' : 'Add New Book'}
              </h2>

              {formError && (
                <div className="db-form-errors-box" role="alert">
                  {formError}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  handleSaveBook(true)
                }}
                className="db-simple-form"
              >
                {/* A. BOOK IMAGE */}
                <div className="db-form-field">
                  <label className="db-field-label" htmlFor="field-book-image">
                    Book Image <span className="db-required-mark">*</span>
                  </label>

                  <div className="db-image-upload-row">
                    <div className="db-preview-frame">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt="Book cover preview"
                          className="db-preview-img"
                        />
                      ) : (
                        <span className="db-preview-empty">No Image</span>
                      )}
                    </div>

                    <div className="db-image-upload-controls">
                      <label htmlFor="field-book-image" className="db-upload-label-btn">
                        {previewUrl ? 'Replace Cover Image' : 'Upload Cover Image'}
                      </label>
                      <input
                        type="file"
                        id="field-book-image"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageSelection}
                        className="db-hidden-file-input"
                      />
                      <span className="db-field-hint">
                        JPG, PNG, or WebP up to 5 MB.
                      </span>
                    </div>
                  </div>

                  <div className="db-image-url-fallback">
                    <label htmlFor="field-book-image-url" className="db-field-hint">
                      Or paste cover image URL (<code>https://...</code>):
                    </label>
                    <input
                      type="url"
                      id="field-book-image-url"
                      className="db-field-input"
                      placeholder="https://example.com/book-cover.jpg"
                      value={formData.existingImageUrl}
                      onChange={(e) => {
                        const val = e.target.value
                        setSelectedFile(null)
                        setFormData((prev) => ({ ...prev, existingImageUrl: val }))
                        setPreviewUrl(val.trim())
                      }}
                    />
                  </div>
                </div>

                {/* B. BOOK NAME */}
                <div className="db-form-field">
                  <label className="db-field-label" htmlFor="field-book-title">
                    Book Name <span className="db-required-mark">*</span>
                  </label>
                  <input
                    type="text"
                    id="field-book-title"
                    className="db-field-input"
                    placeholder="Enter book name"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, title: e.target.value }))
                    }
                    required
                  />
                </div>

                {/* C. SCHOLAR / AUTHOR NAME */}
                <div className="db-form-field">
                  <label className="db-field-label" htmlFor="field-book-scholar">
                    Scholar / Author Name
                  </label>
                  <input
                    type="text"
                    id="field-book-scholar"
                    className="db-field-input"
                    placeholder="Enter scholar or author full name"
                    value={formData.scholarName}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, scholarName: e.target.value }))
                    }
                  />
                </div>

                {/* C. SHORT DESCRIPTION */}
                <div className="db-form-field">
                  <label className="db-field-label" htmlFor="field-book-description">
                    Short Description
                  </label>
                  <textarea
                    id="field-book-description"
                    rows={3}
                    className="db-field-textarea"
                    placeholder="Write a short description about the book"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, description: e.target.value }))
                    }
                  />
                </div>

                {/* E. BOOK PRICE (INR) */}
                <div className="db-form-field">
                  <label className="db-field-label" htmlFor="field-book-price">
                    Book Price (INR ₹) <span className="db-required-mark">*</span>
                  </label>
                  <div className="db-price-input-wrap">
                    <span className="db-currency-prefix" aria-hidden="true">₹</span>
                    <input
                      type="number"
                      id="field-book-price"
                      step="0.01"
                      min="0.01"
                      className="db-field-input db-price-input"
                      placeholder="0.00"
                      value={formData.price}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, price: e.target.value }))
                      }
                      required
                    />
                  </div>
                </div>

                {/* F. FEATURED / PINNED BOOK */}
                <div className="db-form-field">
                  <label className="db-featured-toggle-card" htmlFor="field-book-featured">
                    <div className="db-featured-toggle-text">
                      <span className="db-field-label db-featured-toggle-title">
                        Featured / Pinned Book
                      </span>
                      <span className="db-field-hint">
                        Featured books appear before regular books in the Shop.
                      </span>
                    </div>
                    <div className="db-featured-switch-wrap">
                      <input
                        type="checkbox"
                        id="field-book-featured"
                        className="db-featured-checkbox"
                        checked={Boolean(formData.isFeatured)}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, isFeatured: e.target.checked }))
                        }
                      />
                      <span className="db-featured-switch-track" aria-hidden="true" />
                    </div>
                  </label>
                </div>

                {/* Form Actions */}
                <div className="db-simple-form-actions">
                  <button
                    type="submit"
                    className="db-btn db-btn-primary"
                    disabled={isSaving}
                    id="btn-publish-book"
                  >
                    {isSaving ? 'Saving...' : 'PUBLISH BOOK'}
                  </button>
                  <button
                    type="button"
                    className="db-btn db-btn-secondary"
                    disabled={isSaving}
                    onClick={() => handleSaveBook(false)}
                    id="btn-save-draft"
                  >
                    SAVE AS DRAFT
                  </button>
                  <button
                    type="button"
                    className="db-btn db-btn-clear"
                    disabled={isSaving}
                    onClick={handleCancelForm}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ==============================================================
            SUBVIEW B: MANAGE BOOKS
            ============================================================== */}
          {activeView === 'manage' && (
            <div className="db-manage-books-list">
              {allBooks.length === 0 ? (
                <div className="db-admin-empty-table">
                  <h3>No books found</h3>
                  <p>Click "Add New Book" to add your first book.</p>
                </div>
              ) : (
                allBooks.map((book) => {
                  const isPublished = book.published === true || book.status === 'published'
                  const isFeatured = book.isFeatured === true
                  const cover = book.imageUrl || book.coverImage
                  const desc = book.description || book.shortDescription
                  return (
                    <article key={book.id} className="db-manage-book-row">
                      <div className="db-manage-book-main">
                        <div className="db-table-cover-box">
                          {cover ? (
                            <img
                              src={cover}
                              alt={book.title}
                              className="db-table-cover-img"
                            />
                          ) : (
                            <div className="db-table-cover-placeholder">✦</div>
                          )}
                        </div>

                        <div className="db-manage-book-info">
                          <div className="db-manage-book-header">
                            <h2 className="db-table-book-title">{book.title}</h2>
                            <span
                              className={`db-table-status-pill db-table-status-pill--${isPublished ? 'published' : 'draft'
                                }`}
                            >
                              {isPublished ? 'Published' : 'Draft'}
                            </span>
                            {isFeatured && (
                              <span className="db-table-featured-pill">
                                ✦ Featured
                              </span>
                            )}
                          </div>

                          {book.scholarName && (
                            <div className="db-manage-book-scholar">By {book.scholarName}</div>
                          )}

                          {desc && <p className="db-manage-book-desc">{desc}</p>}

                          <div className="db-table-price">₹{book.price}</div>
                        </div>
                      </div>

                      <div className="db-table-actions">
                        <button
                          type="button"
                          className="db-action-btn db-action-btn--edit"
                          onClick={() => handleOpenEditBook(book)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="db-action-btn db-action-btn--toggle"
                          onClick={() => handleTogglePublish(book)}
                        >
                          {isPublished ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="db-action-btn db-action-btn--delete"
                          onClick={() => setDeletingBook(book)}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  )
                })
              )}
            </div>
          )}

          {/* ==============================================================
            SUBVIEW C: ADD & MANAGE GALLERY IMAGES
            ============================================================== */}
          {activeView === 'gallery' && (
            <GalleryAdminSection
              allGalleryItems={allGalleryItems}
              authToken={authToken}
              onSuccess={(msg) => setActionSuccess(msg)}
              onError={(msg) => setActionError(msg)}
            />
          )}

          {/* ==============================================================
            CONFIRM DELETE MODAL
            ============================================================== */}
          {deletingBook && (
            <div
              className="db-admin-modal-overlay"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-dialog-title"
            >
              <div className="db-admin-confirm-card">
                <h2 id="delete-dialog-title" className="db-confirm-title">
                  Delete "{deletingBook.title}"?
                </h2>
                <p className="db-confirm-desc">
                  This will permanently delete this book from Firebase.
                </p>

                <div className="db-confirm-actions">
                  <button
                    type="button"
                    className="db-btn db-btn-secondary"
                    onClick={() => setDeletingBook(null)}
                    disabled={isDeleting}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="db-btn db-btn-delete"
                    onClick={handleConfirmDelete}
                    disabled={isDeleting}
                    id="btn-confirm-delete"
                  >
                    {isDeleting ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    )
  }
