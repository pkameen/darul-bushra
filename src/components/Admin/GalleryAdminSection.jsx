import React, { useState, useEffect, useRef } from 'react'
import {
  validateImageFile,
  isValidImageUrl,
  uploadGalleryImageToStorage,
  saveGalleryItemToFirebase,
  deleteGalleryItemFromFirebase,
  toggleGalleryStatusInFirebase,
} from '../../services/firebase'

export function GalleryAdminSection({
  allGalleryItems = [],
  authToken,
  onSuccess,
  onError,
}) {
  const [queuedItems, setQueuedItems] = useState([])
  const [urlBatchInput, setUrlBatchInput] = useState('')
  const [queueError, setQueueError] = useState('')
  const [isSavingQueue, setIsSavingQueue] = useState(false)

  // Inline caption / displayOrder edit state
  const [editingId, setEditingId] = useState(null)
  const [editCaption, setEditCaption] = useState('')
  const [editOrder, setEditOrder] = useState('1')
  const [isUpdatingItem, setIsUpdatingItem] = useState(false)

  // Delete confirmation modal state
  const [deletingItem, setDeletingItem] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const queuedItemsRef = useRef(queuedItems)

  useEffect(() => {
    queuedItemsRef.current = queuedItems
  }, [queuedItems])

  // Clean up any active blob preview URLs on unmount
  useEffect(() => {
    return () => {
      queuedItemsRef.current.forEach((item) => {
        if (item.previewUrl && item.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(item.previewUrl)
        }
      })
    }
  }, [])

  const getNextDisplayOrder = (extraCount = 0) => {
    const existingMax = allGalleryItems.reduce(
      (max, item) => Math.max(max, Number(item.displayOrder) || 0),
      0
    )
    const queueMax = queuedItems.reduce(
      (max, item) => Math.max(max, Number(item.displayOrder) || 0),
      existingMax
    )
    return queueMax + 1 + extraCount
  }

  const handleFilesSelection = (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (files.length === 0) return

    setQueueError('')
    const invalidMessages = []
    const additions = []

    files.forEach((file) => {
      const validation = validateImageFile(file)
      if (!validation.isValid) {
        invalidMessages.push(`${file.name}: ${validation.error}`)
        return
      }
      additions.push({
        tempId: `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        sourceType: 'file',
        file,
        fileName: file.name,
        previewUrl: URL.createObjectURL(file),
        caption: '',
        displayOrder: String(getNextDisplayOrder(additions.length)),
      })
    })

    if (invalidMessages.length > 0) {
      setQueueError(invalidMessages.join(' '))
    }

    if (additions.length > 0) {
      setQueuedItems((prev) => [...prev, ...additions])
    }
  }

  const handleAddUrlsToQueue = () => {
    setQueueError('')
    const lines = urlBatchInput
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)

    if (lines.length === 0) {
      setQueueError('Paste at least one valid https:// image URL.')
      return
    }

    const invalid = []
    const additions = []

    lines.forEach((url) => {
      if (!isValidImageUrl(url)) {
        invalid.push(url)
        return
      }
      additions.push({
        tempId: `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        sourceType: 'url',
        imageUrl: url,
        fileName: url,
        previewUrl: url,
        caption: '',
        displayOrder: String(getNextDisplayOrder(additions.length)),
      })
    })

    if (invalid.length > 0) {
      setQueueError(
        `Invalid image URL(s): ${invalid.join(', ')}. Use http:// or https:// image links.`
      )
    }

    if (additions.length > 0) {
      setQueuedItems((prev) => [...prev, ...additions])
      if (invalid.length === 0) {
        setUrlBatchInput('')
      }
    }
  }

  const updateQueuedField = (tempId, field, value) => {
    setQueuedItems((prev) =>
      prev.map((item) => (item.tempId === tempId ? { ...item, [field]: value } : item))
    )
  }

  const removeQueuedItem = (tempId) => {
    setQueuedItems((prev) => {
      const target = prev.find((i) => i.tempId === tempId)
      if (target?.previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl)
      }
      return prev.filter((i) => i.tempId !== tempId)
    })
  }

  const clearQueue = () => {
    queuedItems.forEach((item) => {
      if (item.previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(item.previewUrl)
      }
    })
    setQueuedItems([])
    setQueueError('')
  }

  const handleSaveQueue = async (publishNow) => {
    setQueueError('')
    if (onError) onError('')

    if (queuedItems.length === 0) {
      setQueueError('Select at least one photograph or add an image URL first.')
      return
    }

    setIsSavingQueue(true)
    const remaining = []
    let savedCount = 0
    let firstFailure = ''

    try {
      for (const item of queuedItems) {
        try {
          const finalUrl =
            item.sourceType === 'file'
              ? await uploadGalleryImageToStorage(item.file, authToken)
              : item.imageUrl

          const itemId = `gallery-${Date.now().toString(36)}-${Math.random()
            .toString(36)
            .slice(2, 6)}`
          const orderNum = parseInt(item.displayOrder, 10)

          await saveGalleryItemToFirebase(
            {
              id: itemId,
              imageUrl: finalUrl,
              caption: item.caption || '',
              displayOrder: Number.isFinite(orderNum) && orderNum > 0 ? orderNum : 1,
              published: publishNow,
              status: publishNow ? 'published' : 'draft',
              createdAt: new Date().toISOString(),
            },
            authToken
          )

          if (item.previewUrl?.startsWith('blob:')) {
            URL.revokeObjectURL(item.previewUrl)
          }
          savedCount += 1
        } catch (err) {
          remaining.push(item)
          if (!firstFailure) {
            firstFailure = err?.message || 'Unable to save gallery image.'
          }
        }
      }

      setQueuedItems(remaining)

      if (savedCount > 0 && onSuccess) {
        onSuccess(
          `${savedCount} gallery photograph${savedCount > 1 ? 's' : ''} ${publishNow ? 'published' : 'saved as draft'
          }.`
        )
      }
      if (firstFailure) {
        setQueueError(firstFailure)
      }
    } finally {
      setIsSavingQueue(false)
    }
  }

  const handleStartEdit = (item) => {
    setEditingId(item.id)
    setEditCaption(item.caption || '')
    setEditOrder(String(item.displayOrder ?? 1))
    if (onError) onError('')
  }

  const handleSaveEdit = async (item) => {
    if (onError) onError('')
    setIsUpdatingItem(true)
    try {
      const orderNum = parseInt(editOrder, 10)
      await saveGalleryItemToFirebase(
        {
          ...item,
          caption: editCaption.trim(),
          displayOrder: Number.isFinite(orderNum) && orderNum > 0 ? orderNum : item.displayOrder,
        },
        authToken
      )
      setEditingId(null)
      if (onSuccess) onSuccess('Gallery photograph updated.')
    } catch (err) {
      if (onError) onError(err?.message || 'Unable to update gallery photograph.')
    } finally {
      setIsUpdatingItem(false)
    }
  }

  const handleMoveOrder = async (index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= allGalleryItems.length) return
    if (onError) onError('')

    const currentItem = allGalleryItems[index]
    const swapItem = allGalleryItems[targetIndex]

    const currentOrder = Number(currentItem.displayOrder) || index + 1
    const swapOrder =
      Number(swapItem.displayOrder) && Number(swapItem.displayOrder) !== currentOrder
        ? Number(swapItem.displayOrder)
        : targetIndex + 1

    try {
      await Promise.all([
        saveGalleryItemToFirebase({ ...currentItem, displayOrder: swapOrder }, authToken),
        saveGalleryItemToFirebase({ ...swapItem, displayOrder: currentOrder }, authToken),
      ])
      if (onSuccess) onSuccess('Gallery display order updated.')
    } catch (err) {
      if (onError) onError(err?.message || 'Unable to reorder gallery photographs.')
    }
  }

  const handleTogglePublish = async (item) => {
    if (onError) onError('')
    const nextPublished = !(item.published === true || item.status === 'published')
    try {
      await toggleGalleryStatusInFirebase(item, nextPublished, authToken)
      if (onSuccess) {
        onSuccess(
          `Gallery photograph is now ${nextPublished ? 'Published' : 'Unpublished'}.`
        )
      }
    } catch (err) {
      if (onError) onError(err?.message || 'Failed to update gallery status.')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingItem) return
    setIsDeleting(true)
    if (onError) onError('')
    try {
      await deleteGalleryItemFromFirebase(deletingItem.id, authToken)
      setDeletingItem(null)
      if (onSuccess) onSuccess('Gallery photograph deleted.')
    } catch (err) {
      if (onError) onError(err?.message || 'Failed to delete gallery photograph.')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="db-gallery-admin-wrapper">
      {/* Add Gallery Images Card */}
      <div className="db-simple-form-card">
        <h2 className="db-simple-form-heading">Add Gallery Images</h2>
        <p className="db-gallery-admin-intro">
          Upload photographs of DARUL BUSHRA books presented to distinguished guests, preview them, add optional captions, and publish them to the homepage Gallery.
        </p>

        {queueError && (
          <div className="db-form-errors-box" role="alert">
            {queueError}
          </div>
        )}

        <div className="db-gallery-upload-grid">
          <div className="db-form-field">
            <label htmlFor="field-gallery-files" className="db-field-label">
              Upload Photographs (Multiple)
            </label>
            <div className="db-gallery-file-picker-row">
              <label htmlFor="field-gallery-files" className="db-upload-label-btn">
                Select Photographs
              </label>
              <input
                type="file"
                id="field-gallery-files"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFilesSelection}
                className="db-hidden-file-input"
              />
              <span className="db-field-hint">
                Select one or more JPG, PNG, or WebP files (max 5 MB each).
              </span>
            </div>
          </div>

          <div className="db-form-field">
            <label htmlFor="field-gallery-urls" className="db-field-label">
              Or Add Image URLs (<code>https://...</code>, one per line)
            </label>
            <div className="db-gallery-url-row">
              <textarea
                id="field-gallery-urls"
                rows={2}
                className="db-field-textarea"
                placeholder="https://example.com/photo-1.jpg"
                value={urlBatchInput}
                onChange={(e) => setUrlBatchInput(e.target.value)}
              />
              <button
                type="button"
                className="db-btn db-btn-secondary"
                onClick={handleAddUrlsToQueue}
                id="btn-gallery-add-urls"
              >
                Add to Preview
              </button>
            </div>
          </div>
        </div>

        {/* Preview Queue Before Saving */}
        {queuedItems.length > 0 && (
          <div className="db-gallery-queue-section">
            <div className="db-gallery-queue-header">
              <span className="db-field-label" style={{ marginBottom: 0 }}>
                Ready to Save ({queuedItems.length})
              </span>
              <button
                type="button"
                className="db-action-btn"
                onClick={clearQueue}
                disabled={isSavingQueue}
              >
                Clear All
              </button>
            </div>

            <div className="db-gallery-queue-list">
              {queuedItems.map((item) => (
                <div key={item.tempId} className="db-gallery-queue-item">
                  <div className="db-gallery-admin-thumb-box">
                    <img
                      src={item.previewUrl}
                      alt={item.caption || item.fileName}
                      className="db-gallery-admin-thumb"
                    />
                  </div>

                  <div className="db-gallery-queue-fields">
                    <input
                      type="text"
                      className="db-field-input"
                      placeholder="Optional caption (e.g., Presented to Hon. Guest)"
                      maxLength={160}
                      value={item.caption}
                      onChange={(e) => updateQueuedField(item.tempId, 'caption', e.target.value)}
                      disabled={isSavingQueue}
                    />
                    <div className="db-gallery-order-inline">
                      <label className="db-field-hint">
                        Order:{' '}
                        <input
                          type="number"
                          min="1"
                          className="db-field-input db-gallery-order-input"
                          value={item.displayOrder}
                          onChange={(e) =>
                            updateQueuedField(item.tempId, 'displayOrder', e.target.value)
                          }
                          disabled={isSavingQueue}
                        />
                      </label>
                      <button
                        type="button"
                        className="db-action-btn db-action-btn--delete"
                        onClick={() => removeQueuedItem(item.tempId)}
                        disabled={isSavingQueue}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="db-simple-form-actions">
              <button
                type="button"
                className="db-btn db-btn-primary"
                onClick={() => handleSaveQueue(true)}
                disabled={isSavingQueue}
                id="btn-publish-gallery"
              >
                {isSavingQueue ? 'Saving...' : 'PUBLISH GALLERY IMAGES'}
              </button>
              <button
                type="button"
                className="db-btn db-btn-secondary"
                onClick={() => handleSaveQueue(false)}
                disabled={isSavingQueue}
                id="btn-draft-gallery"
              >
                SAVE AS DRAFTS
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Existing Gallery Photographs List */}
      <div className="db-gallery-manage-block">
        <h3 className="db-gallery-manage-heading">
          Gallery Photographs ({allGalleryItems.length})
        </h3>

        {allGalleryItems.length === 0 ? (
          <div className="db-admin-empty-table">
            <h3>No gallery photographs yet</h3>
            <p>Select photographs or add hosted image URLs above to populate the Gallery.</p>
          </div>
        ) : (
          <div className="db-manage-books-list">
            {allGalleryItems.map((item, idx) => {
              const isPublished = item.published === true || item.status === 'published'
              const isEditing = editingId === item.id
              return (
                <article key={item.id} className="db-manage-book-row">
                  <div className="db-manage-book-main">
                    <div className="db-gallery-admin-thumb-box">
                      <img
                        src={item.imageUrl}
                        alt={item.caption || 'Gallery photograph'}
                        className="db-gallery-admin-thumb"
                      />
                    </div>

                    <div className="db-manage-book-info">
                      <div className="db-manage-book-header">
                        <span className="db-gallery-order-badge">Order #{item.displayOrder}</span>
                        <span
                          className={`db-table-status-pill db-table-status-pill--${isPublished ? 'published' : 'draft'
                            }`}
                        >
                          {isPublished ? 'Published' : 'Draft'}
                        </span>
                      </div>

                      {isEditing ? (
                        <div className="db-gallery-edit-fields">
                          <input
                            type="text"
                            className="db-field-input"
                            placeholder="Enter optional caption"
                            maxLength={160}
                            value={editCaption}
                            onChange={(e) => setEditCaption(e.target.value)}
                            disabled={isUpdatingItem}
                          />
                          <div className="db-gallery-edit-inline-row">
                            <label className="db-field-hint">
                              Order:{' '}
                              <input
                                type="number"
                                min="1"
                                className="db-field-input db-gallery-order-input"
                                value={editOrder}
                                onChange={(e) => setEditOrder(e.target.value)}
                                disabled={isUpdatingItem}
                              />
                            </label>
                            <button
                              type="button"
                              className="db-btn db-btn-primary db-btn--sm"
                              onClick={() => handleSaveEdit(item)}
                              disabled={isUpdatingItem}
                            >
                              {isUpdatingItem ? 'Saving...' : 'Save'}
                            </button>
                            <button
                              type="button"
                              className="db-btn db-btn-secondary db-btn--sm"
                              onClick={() => setEditingId(null)}
                              disabled={isUpdatingItem}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="db-manage-book-desc">
                          {item.caption || <span className="db-field-hint">No caption</span>}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="db-table-actions">
                    <button
                      type="button"
                      className="db-action-btn"
                      onClick={() => handleMoveOrder(idx, -1)}
                      disabled={idx === 0}
                      title="Move earlier"
                      aria-label="Move photograph earlier"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="db-action-btn"
                      onClick={() => handleMoveOrder(idx, 1)}
                      disabled={idx === allGalleryItems.length - 1}
                      title="Move later"
                      aria-label="Move photograph later"
                    >
                      ↓
                    </button>
                    {!isEditing && (
                      <button
                        type="button"
                        className="db-action-btn db-action-btn--edit"
                        onClick={() => handleStartEdit(item)}
                      >
                        Edit Caption
                      </button>
                    )}
                    <button
                      type="button"
                      className="db-action-btn db-action-btn--toggle"
                      onClick={() => handleTogglePublish(item)}
                    >
                      {isPublished ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      className="db-action-btn db-action-btn--delete"
                      onClick={() => setDeletingItem(item)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {deletingItem && (
        <div
          className="db-admin-modal-overlay"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="gallery-delete-dialog-title"
        >
          <div className="db-admin-confirm-card">
            <h2 id="gallery-delete-dialog-title" className="db-confirm-title">
              Delete this gallery photograph?
            </h2>
            <p className="db-confirm-desc">
              {deletingItem.caption
                ? `"${deletingItem.caption}" will be permanently removed from Firebase.`
                : 'This photograph will be permanently removed from Firebase.'}
            </p>

            <div className="db-confirm-actions">
              <button
                type="button"
                className="db-btn db-btn-secondary"
                onClick={() => setDeletingItem(null)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="db-btn db-btn-delete"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                id="btn-confirm-gallery-delete"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
