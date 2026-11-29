import React from 'react'
import logoImg from '../../assets/darul-bushra.logo.png'
import {
  getConfiguredWhatsAppNumber,
  STORE_CONTACT_DISPLAY,
  STORE_CONTACT_TEL,
} from '../../utils/whatsapp'
import './Footer.css'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer({ onNavigate }) {
  const currentYear = CURRENT_YEAR
  const whatsappNumber = getConfiguredWhatsAppNumber()

  const handleNav = (route, e) => {
    e.preventDefault()
    if (onNavigate) {
      onNavigate(route)
    }
  }

  return (
    <footer className="ph-luxury-footer" role="contentinfo">
      <div className="ph-footer-top-accent" aria-hidden="true" />

      <div className="ph-footer-content-container">
        {/* Top Section */}
        <div className="ph-footer-main-row">
          {/* Brand Presentation */}
          <div className="ph-footer-brand-column">
            <a
              href="#home"
              className="ph-footer-brand-link"
              onClick={(e) => handleNav('home', e)}
              aria-label="DARUL BUSHRA Home"
            >
              <img
                src={logoImg}
                alt="DARUL BUSHRA Logo"
                className="ph-footer-brand-logo"
              />
              <span className="ph-footer-brand-name">DARUL BUSHRA</span>
            </a>
            <p className="ph-footer-tagline">
              Discover a world where every page brings a new adventure. We curate a diverse collection of books for curious minds.
            </p>
            <div className="ph-footer-curation-note">
              <span className="ph-footer-curation-icon">✦</span>
              <span>Curated Masterworks &amp; Timeless Editions</span>
            </div>
          </div>

          {/* Navigation Links Column */}
          <div className="ph-footer-nav-column">
            <div className="ph-footer-heading">Navigation</div>
            <ul className="ph-footer-links" role="list">
              <li>
                <a
                  href="#home"
                  className="ph-footer-link"
                  onClick={(e) => handleNav('home', e)}
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#books"
                  className="ph-footer-link"
                  onClick={(e) => handleNav('books', e)}
                >
                  Shop
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  className="ph-footer-link"
                  onClick={(e) => handleNav('about', e)}
                >
                  About
                </a>
              </li>
              <li>
                <a
                  href="#cards"
                  className="ph-footer-link"
                  onClick={(e) => handleNav('cards', e)}
                >
                  My cart
                </a>
              </li>
            </ul>
          </div>

          {/* Standards & Contact Column */}
          <div className="ph-footer-pillars-column">
            <div className="ph-footer-heading">Standards</div>
            <ul className="ph-footer-pillars-list">
              <li>Carefully Curated Collections</li>
              <li>Archival &amp; Fine Library Editions</li>
              <li>Fast Delivery &amp; Dedicated Reader Support</li>
            </ul>

            <div className="ph-footer-heading" style={{ marginTop: '22px' }}>
              Contact &amp; WhatsApp
            </div>
            <ul className="ph-footer-links" role="list">
              <li>
                <a
                  href={`tel:${STORE_CONTACT_TEL}`}
                  className="ph-footer-link"
                  aria-label={`Call DARUL BUSHRA at ${STORE_CONTACT_DISPLAY}`}
                >
                  {STORE_CONTACT_DISPLAY}
                </a>
              </li>
              <li>
                <a
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ph-footer-link"
                >
                  WhatsApp: {STORE_CONTACT_DISPLAY}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Separator */}
        <div className="ph-footer-divider" />

        {/* Bottom Bar: Copyright & Discreet Admin Link */}
        <div className="ph-footer-bottom-row">
          <div className="ph-footer-copyright">
            © {currentYear} DARUL BUSHRA. All Rights Reserved.
          </div>

          {/* Discreet Admin Entry Link */}
          <div className="ph-footer-admin-entry">
            <a
              href="#admin"
              className="ph-footer-admin-link"
              onClick={(e) => handleNav('admin', e)}
              title="Catalogue Management"
              id="footer-admin-link"
            >
              Admin
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
