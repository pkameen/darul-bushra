import { useState, useMemo, useEffect } from 'react'
import { CartContext } from './cart-context'

const CART_STORAGE_KEY = 'darul_bushra_cart_v1'

function getInitialCart() {
  if (typeof window === 'undefined') return []
  try {
    const saved = localStorage.getItem(CART_STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) {
        // Validate each item to ensure only valid books with price and id are loaded
        return parsed.filter(
          (item) => item && item.id && typeof item.price === 'number' && item.price > 0
        )
      }
    }
  } catch (err) {
    console.warn('[Cart] Error reading saved cart from storage:', err)
  }
  return []
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(getInitialCart)

  // Persist items to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
    } catch (err) {
      console.warn('[Cart] Error saving cart to storage:', err)
    }
  }, [items])

  // Live item count dynamically computed from quantities
  const cartCount = useMemo(() => {
    return items.reduce((total, item) => total + (item.quantity || 1), 0)
  }, [items])

  const cartTotal = useMemo(() => {
    return items.reduce((total, item) => total + item.price * (item.quantity || 1), 0)
  }, [items])

  const addToCart = (book) => {
    // Enforce strict validation: Never allow a book to be added without a valid product id and valid price
    if (!book || !book.id) {
      console.warn('[Cart] Cannot add book: missing valid identifier')
      return false
    }
    const numericPrice = typeof book.price === 'number' ? book.price : parseFloat(book.price)
    if (isNaN(numericPrice) || numericPrice <= 0) {
      console.warn('[Cart] Cannot add book: invalid price', book.price)
      return false
    }

    setItems((prevItems) => {
      const existing = prevItems.find((item) => item.id === book.id)
      if (existing) {
        return prevItems.map((item) =>
          item.id === book.id
            ? { ...item, quantity: (item.quantity || 1) + 1 }
            : item
        )
      }
      return [
        ...prevItems,
        {
          id: book.id,
          title: book.title,
          subtitle: book.subtitle || '',
          scholarName: book.scholarName || '',
          volumes: book.volumes || '',
          price: numericPrice,
          coverImage: book.coverImage || '',
          field: book.field || book.category || '',
          quantity: 1,
        },
      ]
    })
    return true
  }

  const removeFromCart = (bookId) => {
    setItems((prevItems) => prevItems.filter((item) => item.id !== bookId))
  }

  const updateQuantity = (bookId, delta) => {
    setItems((prevItems) => {
      return prevItems
        .map((item) => {
          if (item.id === bookId) {
            const newQty = (item.quantity || 1) + delta
            return newQty > 0 ? { ...item, quantity: newQty } : null
          }
          return item
        })
        .filter(Boolean)
    })
  }

  const clearCart = () => {
    setItems([])
  }

  const value = {
    items,
    cartCount,
    cartTotal,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
