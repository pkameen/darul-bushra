import React, { useState, useEffect } from 'react'
import { useCart } from '../../context/useCart'
import logoImg from '../../assets/darul-bushra.logo.png'
import './Navbar.css'

export function Navbar({ activeRoute = 'home', onNavigate, onSearch }) {
  const { cartCount } = useCart()
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedLang, setSelectedLang] = useState('EN')
  const [langMenuOpen, setLangMenuOpen] = useState(false)

  // Scroll listener
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Close mobile menu on resize or Esc
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false)
        setSearchOpen(false)
        setLangMenuOpen(false)
      }
    }
    const handleResize = () => {
      if (window.innerWidth > 960 && isMobileMenuOpen) {
        setIsMobileMenuOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', handleResize)
    }
  }, [isMobileMenuOpen])

  const handleNavClick = (route, e) => {
    if (e) e.preventDefault()
    setIsMobileMenuOpen(false)
    if (onNavigate) {
      onNavigate(route)
    }
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (onSearch) {
      onSearch(searchQuery)
    }
    if (searchQuery.trim() && onNavigate) {
      setIsMobileMenuOpen(false)
      setSearchOpen(false)
      onNavigate('books')
    }
  }

  const isCartActive = activeRoute === 'cards' || activeRoute === 'cart'
  const isShopActive = activeRoute === 'books' || activeRoute === 'shop'

  return (
    <header
      className={`ph-header-wrapper ${isScrolled ? 'ph-header--scrolled' : ''}`}
      role="banner"
    >
      <div className="ph-navbar-container">
        {/* Brand Logo */}
        <div className="ph-brand-block">
          <a
            href="#home"
            className="ph-brand-link"
            onClick={(e) => handleNavClick('home', e)}
            aria-label="DARUL BUSHRA Home"
          >
            <img
              src={logoImg}
              alt="DARUL BUSHRA Logo"
              className="ph-brand-logo"
            />
            <span className="ph-brand-text">DARUL BUSHRA</span>
          </a>
        </div>

        {/* Center Navigation Links (Desktop) */}
        <nav className="ph-nav-menu" role="navigation" aria-label="Main menu">
          <ul className="ph-nav-list">
            <li>
              <a
                href="#home"
                className={`ph-nav-link ${activeRoute === 'home' ? 'ph-nav-link--active' : ''}`}
                onClick={(e) => handleNavClick('home', e)}
              >
                Home
              </a>
            </li>
            <li>
              <a
                href="#books"
                className={`ph-nav-link ${isShopActive ? 'ph-nav-link--active' : ''}`}
                onClick={(e) => handleNavClick('books', e)}
              >
                Shop
              </a>
            </li>
            <li>
              <a
                href="#about"
                className={`ph-nav-link ${activeRoute === 'about' ? 'ph-nav-link--active' : ''}`}
                onClick={(e) => handleNavClick('about', e)}
              >
                About
              </a>
            </li>
            <li>
              <a
                href="#cards"
                className={`ph-nav-link ph-nav-link--cart ${isCartActive ? 'ph-nav-link--active' : ''}`}
                onClick={(e) => handleNavClick('cards', e)}
              >
                <span>My Cart</span>
                {cartCount > 0 && (
                  <span className="ph-cart-pill-count">{cartCount}</span>
                )}
              </a>
            </li>
          </ul>
        </nav>

        {/* Right Action Controls */}
        <div className="ph-nav-actions">
          {/* Desktop Search Trigger / Input */}
          <form className={`ph-search-bar ${searchOpen ? 'ph-search-bar--open' : ''}`} onSubmit={handleSearchSubmit}>
            <button
              type="button"
              className="ph-search-toggle"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Toggle search input"
              aria-expanded={searchOpen}
            >
              <svg className="ph-search-icon" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.6" />
                <path d="M13.5 13.5L17.5 17.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <span className="ph-search-label">Search</span>
            </button>
            {searchOpen && (
              <input
                type="text"
                className="ph-search-input-field"
                placeholder="Search books, authors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />
            )}
          </form>

          {/* Language Selector */}
          <div className="ph-lang-selector">
            <button
              type="button"
              className="ph-lang-btn"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-label="Select language"
              aria-expanded={langMenuOpen}
            >
              <span>{selectedLang}</span>
              <svg className="ph-chevron-icon" viewBox="0 0 10 6" fill="none">
                <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {langMenuOpen && (
              <ul className="ph-lang-dropdown">
                <li>
                  <button
                    type="button"
                    className={`ph-lang-opt ${selectedLang === 'EN' ? 'active' : ''}`}
                    onClick={() => { setSelectedLang('EN'); setLangMenuOpen(false); }}
                  >
                    English (EN)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className={`ph-lang-opt ${selectedLang === 'AR' ? 'active' : ''}`}
                    onClick={() => { setSelectedLang('AR'); setLangMenuOpen(false); }}
                  >
                    العربية (AR)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className={`ph-lang-opt ${selectedLang === 'FR' ? 'active' : ''}`}
                    onClick={() => { setSelectedLang('FR'); setLangMenuOpen(false); }}
                  >
                    Français (FR)
                  </button>
                </li>
              </ul>
            )}
          </div>

          {/* User Profile Avatar */}
          <div className="ph-user-avatar-wrap" title="Reader Profile">
            <button
              type="button"
              className="ph-user-avatar-btn"
              onClick={() => handleNavClick('admin')}
              aria-label="Admin Account"
            >
              <img
                src={`${import.meta.env.BASE_URL}images/paper-haven/user-avatar.svg`}
                alt="Profile"
                className="ph-user-avatar-img"
              />
            </button>
          </div>

          {/* Mobile Quick Cart Button (visible <= 960px) */}
          <button
            type="button"
            className={`ph-mobile-cart-btn ${isCartActive ? 'ph-mobile-cart-btn--active' : ''}`}
            onClick={() => handleNavClick('cards')}
            aria-label={`My Cart (${cartCount} items)`}
          >
            <svg className="ph-mobile-cart-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 4H5.2L7.4 14.5C7.55 15.22 8.18 15.75 8.92 15.75H17.6C18.31 15.75 18.93 15.26 19.1 14.57L20.5 8.5H6.2"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="9.5" cy="19.5" r="1.35" fill="currentColor" />
              <circle cx="17.2" cy="19.5" r="1.35" fill="currentColor" />
            </svg>
            {cartCount > 0 && (
              <span className="ph-mobile-cart-badge">{cartCount}</span>
            )}
          </button>

          {/* Mobile Hamburger Toggle Button */}
          <button
            type="button"
            className={`ph-hamburger-btn ${isMobileMenuOpen ? 'is-active' : ''}`}
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav-drawer"
          >
            <span className="ph-bar" />
            <span className="ph-bar" />
            <span className="ph-bar" />
          </button>
        </div>
      </div>

                {/* Animated Mobile Navigation Panel */}
      <div
                id="mobile-nav-drawer"
                className={`ph-mobile-drawer ${isMobileMenuOpen ? 'is-open' : ''}`}
                aria-hidden={!isMobileMenuOpen}
              >
                <div className="ph-mobile-drawer-inner">
                  <nav aria-label="Mobile navigation">
                    <ul className="ph-mobile-nav-list">
                      <li>
                        <a
                          href="#home"
                          className={`ph-mobile-link ${activeRoute === 'home' ? 'active' : ''}`}
                          onClick={(e) => handleNavClick('home', e)}
                          tabIndex={isMobileMenuOpen ? 0 : -1}
                        >
                          <span>Home</span>
                          <span className="ph-mobile-link-indicator" aria-hidden="true">›</span>
                        </a>
                      </li>
                      <li>
                        <a
                          href="#books"
                          className={`ph-mobile-link ${isShopActive ? 'active' : ''}`}
                          onClick={(e) => handleNavClick('books', e)}
                          tabIndex={isMobileMenuOpen ? 0 : -1}
                        >
                          <span>Shop</span>
                          <span className="ph-mobile-link-indicator" aria-hidden="true">›</span>
                        </a>
                      </li>
                      <li>
                        <a
                          href="#about"
                          className={`ph-mobile-link ${activeRoute === 'about' ? 'active' : ''}`}
                          onClick={(e) => handleNavClick('about', e)}
                          tabIndex={isMobileMenuOpen ? 0 : -1}
                        >
                          <span>About</span>
                          <span className="ph-mobile-link-indicator" aria-hidden="true">›</span>
                        </a>
                      </li>
                      <li>
                        <a
                          href="#cards"
                          className={`ph-mobile-link ph-mobile-link--cart ${isCartActive ? 'active' : ''}`}
                          onClick={(e) => handleNavClick('cards', e)}
                          tabIndex={isMobileMenuOpen ? 0 : -1}
                        >
                          <span>My Cart</span>
                          <span className="ph-cart-pill-count">{cartCount}</span>
                        </a>
                      </li>
                    </ul>
                  </nav>

                  {/* Compact mobile extras (Search & Language) for small screens */}
                  <div className="ph-mobile-drawer-extras">
                    <form className="ph-mobile-search-form" onSubmit={handleSearchSubmit}>
                      <input
                        type="text"
                        className="ph-mobile-search-input"
                        placeholder="Search books..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        tabIndex={isMobileMenuOpen ? 0 : -1}
                        aria-label="Search books"
                      />
                      <button
                        type="submit"
                        className="ph-mobile-search-submit"
                        tabIndex={isMobileMenuOpen ? 0 : -1}
                      >
                  Go
                </button>
              </form>

              <div className="ph-mobile-lang-row" role="group" aria-label="Language selection">
                {['EN', 'AR', 'FR'].map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    className={`ph-mobile-lang-chip ${selectedLang === lang ? 'active' : ''}`}
                    onClick={() => setSelectedLang(lang)}
                    tabIndex={isMobileMenuOpen ? 0 : -1}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
        </div>
    </div>
    </header >
  )
}
