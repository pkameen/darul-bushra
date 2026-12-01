import React, { useState, useEffect, useMemo } from 'react'
import { CartProvider } from './context/CartContext'
import { useCart } from './context/useCart'
import { Navbar } from './components/Navbar/Navbar'
import { Hero } from './components/Hero/Hero'
import { GallerySection } from './components/Gallery/GallerySection'
import { KitabsShowcase } from './components/KitabsShowcase/KitabsShowcase'
import { BooksPage } from './components/BooksPage/BooksPage'
import { AboutPage } from './components/AboutPage/AboutPage'
import { CartPage } from './components/CartPage/CartPage'
import { BookDetailModal } from './components/BookDetailModal/BookDetailModal'
import { AdminPanel } from './components/Admin/AdminPanel'
import { Footer } from './components/Footer/Footer'
import {
  subscribeToBooks,
  getPublishedBooks,
  subscribeToGallery,
  getPublishedGalleryItems,
} from './services/firebase'
import './App.css'

function BookstoreContent({ activeRoute, onNavigate }) {
  const { addToCart } = useCart()

  // Real-time books state directly synchronized from Firebase RTDB (NO mock/fake fallback data)
  const [allBooks, setAllBooks] = useState([])
  const [isLoadingBooks, setIsLoadingBooks] = useState(true)
  const [allGalleryItems, setAllGalleryItems] = useState([])
  const [isLoadingGallery, setIsLoadingGallery] = useState(true)
  const [firebaseError, setFirebaseError] = useState(null)
  const [selectedBook, setSelectedBook] = useState(null)

  // Subscribe to Firebase Realtime Database for live books synchronization
  useEffect(() => {
    const unsubscribe = subscribeToBooks((syncedBooks, connected, errorMsg) => {
      setAllBooks(Array.isArray(syncedBooks) ? syncedBooks : [])
      setFirebaseError(
        connected === false
          ? errorMsg || 'Unable to connect to Firebase Realtime Database.'
          : null
      )
      setIsLoadingBooks(false)
    })

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe()
      }
    }
  }, [])

  // Subscribe to Firebase Realtime Database for live gallery synchronization
  useEffect(() => {
    const unsubscribe = subscribeToGallery((syncedItems) => {
      setAllGalleryItems(Array.isArray(syncedItems) ? syncedItems : [])
      setIsLoadingGallery(false)
    })

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe()
      }
    }
  }, [])

  // Public storefront books: strictly published books from Firebase (no default/hardcoded books)
  const publishedBooks = useMemo(() => {
    return getPublishedBooks(allBooks)
  }, [allBooks])

  // Public homepage gallery: strictly published gallery photos from Firebase
  const publishedGalleryItems = useMemo(() => {
    return getPublishedGalleryItems(allGalleryItems)
  }, [allGalleryItems])

  const isBooksRoute = activeRoute === 'books' || activeRoute === 'kitabs'
  const isAboutRoute = activeRoute === 'about'
  const isCardsRoute = activeRoute === 'cards' || activeRoute === 'cart'
  const isAdminRoute = activeRoute === 'admin'

  return (
    <main className="db-main-content">
      {/* ====================================================================
          ROUTE 1: HOME
          1. Existing Hero Section
          2. Automatic Gallery Section (published photos only)
          3. Existing Available Books Section (latest 3 published books only)
          4. Existing Footer
          ==================================================================== */}
      {activeRoute === 'home' && (
        <>
          <Hero
            books={publishedBooks}
            isLoading={isLoadingBooks}
            onNavigate={onNavigate}
            onSelectBook={setSelectedBook}
          />

          <GallerySection
            items={publishedGalleryItems}
            isLoading={isLoadingGallery}
          />

          <KitabsShowcase
            books={publishedBooks}
            isLoading={isLoadingBooks}
            firebaseError={firebaseError}
            onNavigate={onNavigate}
            onAddToCart={addToCart}
            onSelectBook={setSelectedBook}
          />
        </>
      )}

      {/* ====================================================================
          ROUTE 2: BOOKS (COMPLETE CATALOGUE)
          Displays ALL eligible published books from Firebase with search/sort
          ==================================================================== */}
      {isBooksRoute && (
        <BooksPage
          books={publishedBooks}
          isLoading={isLoadingBooks}
          firebaseError={firebaseError}
          onAddToCart={addToCart}
          onSelectBook={setSelectedBook}
        />
      )}

      {/* ====================================================================
          ROUTE 2B: ABOUT (PUBLISHING HOUSE OVERVIEW)
          ==================================================================== */}
      {isAboutRoute && <AboutPage onNavigate={onNavigate} />}

      {/* ====================================================================
          ROUTE 3: CARDS (MY CART & WHATSAPP ORDERING)
          ==================================================================== */}
      {isCardsRoute && <CartPage onNavigate={onNavigate} />}

      {/* ====================================================================
          ROUTE 4: ADMIN (COMPLETE CATALOGUE & BOOK MANAGEMENT)
          ==================================================================== */}
      {isAdminRoute && (
        <AdminPanel
          allBooks={allBooks}
          allGalleryItems={allGalleryItems}
          firebaseError={firebaseError}
          onNavigate={onNavigate}
        />
      )}

      {/* ====================================================================
          GLOBAL MODAL: BOOK DETAILS PRESENTATION
          ==================================================================== */}
      {selectedBook && (
        <BookDetailModal
          book={selectedBook}
          onClose={() => setSelectedBook(null)}
          onAddToCart={addToCart}
        />
      )}

      {/* ====================================================================
          PREMIUM LITERARY FOOTER (With Discreet Admin Entry)
          ==================================================================== */}
      <Footer onNavigate={onNavigate} />
    </main>
  )
}

function App() {
  const [activeRoute, setActiveRoute] = useState('home')

  // Sync hash routing (e.g. #home, #books, #cards, #kitabs, #cart, #admin)
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '')
      if (
        hash === 'home' ||
        hash === 'books' ||
        hash === 'about' ||
        hash === 'cards' ||
        hash === 'kitabs' ||
        hash === 'cart' ||
        hash === 'admin'
      ) {
        // Normalize aliases: kitabs -> books, cart -> cards
        if (hash === 'kitabs') {
          setActiveRoute('books')
        } else if (hash === 'cart') {
          setActiveRoute('cards')
        } else {
          setActiveRoute(hash)
        }
      }
    }

    handleHashChange()
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const handleNavigate = (route) => {
    const normalizedRoute =
      route === 'kitabs' ? 'books' : route === 'cart' ? 'cards' : route
    setActiveRoute(normalizedRoute)
    window.location.hash = `#${normalizedRoute}`
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <CartProvider>
      <div className="ph-app-viewport">
        <div className="ph-app-canvas">
          <Navbar activeRoute={activeRoute} onNavigate={handleNavigate} />
          <BookstoreContent activeRoute={activeRoute} onNavigate={handleNavigate} />
        </div>
      </div>
    </CartProvider>
  )
}

export default App
