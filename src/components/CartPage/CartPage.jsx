import React, { useState } from 'react'
import { useCart } from '../../context/useCart'
import {
  getConfiguredWhatsAppNumber,
  buildWhatsAppOrderMessage,
  buildWhatsAppOrderUrl,
} from '../../utils/whatsapp'
import './CartPage.css'

const INITIAL_CUSTOMER = {
  fullName: '',
  phone: '',
  address: '',
  city: '',
  pinCode: '',
}

export function CartPage({ onNavigate }) {
  const {
    items,
    cartCount,
    cartTotal,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart()

  const [customer, setCustomer] = useState(INITIAL_CUSTOMER)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [whatsappOpened, setWhatsappOpened] = useState(false)
  const [brokenImages, setBrokenImages] = useState({})

  const handleFieldChange = (e) => {
    const { name, value } = e.target
    setCustomer((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (submitError) setSubmitError('')
  }

  const validateCustomerForm = () => {
    const errors = {}
    if (!customer.fullName.trim()) {
      errors.fullName = 'Please enter your full name.'
    }

    const phoneDigits = customer.phone.replace(/\D/g, '')
    if (!customer.phone.trim()) {
      errors.phone = 'Please enter your WhatsApp or phone number.'
    } else if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      errors.phone = 'Please enter a valid 10 to 15 digit phone number.'
    }

    if (!customer.address.trim()) {
      errors.address = 'Please enter your full delivery address.'
    }

    if (!customer.city.trim()) {
      errors.city = 'Please enter your city or district.'
    }

    const pinDigits = customer.pinCode.trim()
    if (!pinDigits) {
      errors.pinCode = 'Please enter your PIN code.'
    } else if (!/^\d{6}$/.test(pinDigits)) {
      errors.pinCode = 'Please enter a valid 6-digit PIN code.'
    }

    return errors
  }

  const handleSendWhatsAppOrder = (e) => {
    e.preventDefault()
    setSubmitError('')
    setWhatsappOpened(false)

    if (items.length === 0) {
      setSubmitError('Your cart is empty. Add at least one book before placing an order.')
      return
    }

    const errors = validateCustomerForm()
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      setSubmitError('Please fill in all required delivery details accurately.')
      return
    }

    const storeNumber = getConfiguredWhatsAppNumber()
    if (!storeNumber) {
      setSubmitError(
        'Store WhatsApp number is not configured yet. Please set VITE_WHATSAPP_NUMBER (international digits only, e.g. 919876543210) in .env.local.'
      )
      return
    }

    const message = buildWhatsAppOrderMessage({
      customer,
      items,
      totalBooks: items.length,
      totalQuantity: cartCount,
      totalAmount: cartTotal,
    })

    const whatsappUrl = buildWhatsAppOrderUrl(storeNumber, message)
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer')
    setWhatsappOpened(true)
  }

  const markImageBroken = (id) => {
    setBrokenImages((prev) => ({ ...prev, [id]: true }))
  }

  return (
    <section className="db-cart-container" aria-label="My Cart">
      <div className="db-cart-header">
        <div>
          <h1 className="db-cart-title">My Cart</h1>
          <span className="db-test-callout-desc">
            {items.length} {items.length === 1 ? 'book' : 'books'} ({cartCount}{' '}
            {cartCount === 1 ? 'copy' : 'copies'}) selected
          </span>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            className="db-btn db-btn-clear"
            onClick={() => {
              clearCart()
              setWhatsappOpened(false)
            }}
          >
            Clear Cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="db-cart-empty">
          <div className="db-cart-empty-title">Your cart is empty</div>
          <p className="db-cart-empty-desc">
            Explore our collection of published books and add titles you wish to order.
          </p>
          <button
            type="button"
            className="db-btn db-btn-primary"
            onClick={() => onNavigate && onNavigate('books')}
          >
            Browse Shop
          </button>
        </div>
      ) : (
        <div className="db-cart-layout">
          {/* A. Cart Items */}
          <div className="db-cart-items-col">
            <div className="db-cart-list">
              {items.map((item) => {
                const qty = item.quantity || 1
                const unitPrice = Number(item.price) || 0
                const subtotal = unitPrice * qty
                const cover = item.imageUrl || item.coverImage
                const hasValidImage = Boolean(cover) && !brokenImages[item.id]

                return (
                  <article key={item.id} className="db-cart-item">
                    <div className="db-cart-item-thumb">
                      {hasValidImage ? (
                        <img
                          src={cover}
                          alt={item.title}
                          onError={() => markImageBroken(item.id)}
                        />
                      ) : (
                        <div className="db-cart-thumb-fallback" aria-hidden="true">✦</div>
                      )}
                    </div>

                    <div className="db-cart-item-details">
                      <h2 className="db-cart-item-title">{item.title}</h2>
                      <div className="db-cart-item-unit-price">
                        Price: ₹{unitPrice}
                      </div>
                      <div className="db-cart-item-subtotal">
                        Subtotal: <strong>₹{subtotal}</strong>
                      </div>
                    </div>

                    <div className="db-cart-item-controls">
                      <div className="db-qty-selector">
                        <button
                          type="button"
                          className="db-qty-btn"
                          onClick={() => updateQuantity(item.id, -1)}
                          aria-label={`Decrease quantity of ${item.title}`}
                        >
                          −
                        </button>
                        <span className="db-qty-number" aria-live="polite">{qty}</span>
                        <button
                          type="button"
                          className="db-qty-btn"
                          onClick={() => updateQuantity(item.id, 1)}
                          aria-label={`Increase quantity of ${item.title}`}
                        >
                          +
                        </button>
                      </div>

                      <div className="db-cart-item-price">₹{subtotal}</div>

                      <button
                        type="button"
                        className="db-cart-remove-btn"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Remove ${item.title} from cart`}
                      >
                        Remove
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>

            <button
              type="button"
              className="db-btn db-btn-secondary db-continue-browsing-btn"
              onClick={() => onNavigate && onNavigate('books')}
            >
              ← Continue Browsing Shop
            </button>
          </div>

          {/* B & C & D. Customer Details Form + Order Summary + Send via WhatsApp */}
          <aside className="db-cart-checkout-col">
            {/* Order Summary Card */}
            <div className="db-checkout-card">
              <h2 className="db-checkout-heading">Order Summary</h2>
              <div className="db-summary-rows">
                <div className="db-summary-row">
                  <span>Total Books</span>
                  <strong>{items.length}</strong>
                </div>
                <div className="db-summary-row">
                  <span>Total Quantity</span>
                  <strong>{cartCount}</strong>
                </div>
                <div className="db-summary-row db-summary-row--total">
                  <span>Total Amount</span>
                  <strong>₹{cartTotal}</strong>
                </div>
              </div>
            </div>

            {/* Customer Details & WhatsApp Form */}
            <form
              className="db-checkout-card db-customer-form"
              onSubmit={handleSendWhatsAppOrder}
              noValidate
            >
              <h2 className="db-checkout-heading">Delivery Details</h2>

              <div className="db-checkout-field">
                <label htmlFor="customer-fullName" className="db-checkout-label">
                  Customer Full Name <span className="db-req">*</span>
                </label>
                <input
                  type="text"
                  id="customer-fullName"
                  name="fullName"
                  className={`db-checkout-input ${fieldErrors.fullName ? 'has-error' : ''}`}
                  placeholder="Enter your full name"
                  value={customer.fullName}
                  onChange={handleFieldChange}
                  autoComplete="name"
                  required
                />
                {fieldErrors.fullName && (
                  <span className="db-field-error">{fieldErrors.fullName}</span>
                )}
              </div>

              <div className="db-checkout-field">
                <label htmlFor="customer-phone" className="db-checkout-label">
                  WhatsApp / Phone Number <span className="db-req">*</span>
                </label>
                <input
                  type="tel"
                  id="customer-phone"
                  name="phone"
                  className={`db-checkout-input ${fieldErrors.phone ? 'has-error' : ''}`}
                  placeholder="e.g. 9876543210"
                  value={customer.phone}
                  onChange={handleFieldChange}
                  autoComplete="tel"
                  required
                />
                {fieldErrors.phone && (
                  <span className="db-field-error">{fieldErrors.phone}</span>
                )}
              </div>

              <div className="db-checkout-field">
                <label htmlFor="customer-address" className="db-checkout-label">
                  Full Delivery Address <span className="db-req">*</span>
                </label>
                <textarea
                  id="customer-address"
                  name="address"
                  rows={3}
                  className={`db-checkout-textarea ${fieldErrors.address ? 'has-error' : ''}`}
                  placeholder="House/Flat No., Street, Landmark"
                  value={customer.address}
                  onChange={handleFieldChange}
                  autoComplete="street-address"
                  required
                />
                {fieldErrors.address && (
                  <span className="db-field-error">{fieldErrors.address}</span>
                )}
              </div>

              <div className="db-checkout-row-2">
                <div className="db-checkout-field">
                  <label htmlFor="customer-city" className="db-checkout-label">
                    City / District <span className="db-req">*</span>
                  </label>
                  <input
                    type="text"
                    id="customer-city"
                    name="city"
                    className={`db-checkout-input ${fieldErrors.city ? 'has-error' : ''}`}
                    placeholder="City or District"
                    value={customer.city}
                    onChange={handleFieldChange}
                    autoComplete="address-level2"
                    required
                  />
                  {fieldErrors.city && (
                    <span className="db-field-error">{fieldErrors.city}</span>
                  )}
                </div>

                <div className="db-checkout-field">
                  <label htmlFor="customer-pinCode" className="db-checkout-label">
                    PIN Code <span className="db-req">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    id="customer-pinCode"
                    name="pinCode"
                    className={`db-checkout-input ${fieldErrors.pinCode ? 'has-error' : ''}`}
                    placeholder="6-digit PIN"
                    value={customer.pinCode}
                    onChange={handleFieldChange}
                    autoComplete="postal-code"
                    required
                  />
                  {fieldErrors.pinCode && (
                    <span className="db-field-error">{fieldErrors.pinCode}</span>
                  )}
                </div>
              </div>

              {submitError && (
                <div className="db-checkout-error-box" role="alert">
                  {submitError}
                </div>
              )}

              {whatsappOpened && (
                <div className="db-whatsapp-handoff-box" role="status">
                  <strong>WhatsApp opened:</strong> Please press <strong>Send</strong> in WhatsApp to complete your order request. Your cart items have been kept until you finish sending.
                </div>
              )}

              <button
                type="submit"
                className="db-whatsapp-order-btn"
                id="btn-send-whatsapp-order"
              >
                Send Order via WhatsApp
              </button>
            </form>
          </aside>
        </div>
      )}
    </section>
  )
}
