import React from 'react'
import logoImg from '../../assets/darul-bushra.logo.png'
import {
  getConfiguredWhatsAppNumber,
  STORE_CONTACT_DISPLAY,
  STORE_CONTACT_TEL,
} from '../../utils/whatsapp'
import './AboutPage.css'

export function AboutPage({ onNavigate }) {
  const whatsappNumber = getConfiguredWhatsAppNumber()
  return (
    <section className="db-about-page" id="about-section" aria-label="About DARUL BUSHRA">
      <div className="db-about-container">
        {/* Editorial Header */}
        <header className="db-about-header">
          <div className="db-about-badge">
            <span>✦</span> Our Publishing House
          </div>
          <h1 className="db-about-title">About DARUL BUSHRA</h1>
          <p className="db-about-subtitle">
            Dedicated to curating authentic treatises, classical scholarship, and enduring literary works for curious minds.
          </p>
          <div className="db-about-ornament-line" aria-hidden="true" />
        </header>

        {/* Heritage & Identity Card */}
        <div className="db-about-story-card">
          <div className="db-about-logo-frame">
            <img
              src={logoImg}
              alt="DARUL BUSHRA Emblem"
              className="db-about-logo-img"
            />
          </div>

          <div className="db-about-story-content">
            <h2 className="db-about-section-heading">Preserving Knowledge With Purpose</h2>
            <p className="db-about-paragraph">
              <strong>DARUL BUSHRA</strong> is an independent literary and Islamic publishing house committed to bringing carefully curated books to students, scholars, and lifelong readers. Every volume in our catalogue is personally selected and published by our editorial team so that quality and authenticity remain at the heart of every page.
            </p>
            <p className="db-about-paragraph">
              From foundational classical works to contemporary reflections, we focus on clear presentation, dependable scholarship, and thoughtful curation—making meaningful reading accessible in every home library.
            </p>
          </div>
        </div>

        {/* Three Pillars Grid */}
        <div className="db-about-pillars-grid">
          <article className="db-about-pillar-card">
            <div className="db-about-pillar-icon" aria-hidden="true">✦</div>
            <h3 className="db-about-pillar-title">Carefully Curated Collections</h3>
            <p className="db-about-pillar-desc">
              Only editions reviewed and published by our curators appear in our catalogue, ensuring every title meets our editorial standards.
            </p>
          </article>

          <article className="db-about-pillar-card">
            <div className="db-about-pillar-icon" aria-hidden="true">✦</div>
            <h3 className="db-about-pillar-title">Archival &amp; Fine Editions</h3>
            <p className="db-about-pillar-desc">
              Designed for lasting study with balanced typography, clear structure, and durable binding suited for personal and institutional libraries.
            </p>
          </article>

          <article className="db-about-pillar-card">
            <div className="db-about-pillar-icon" aria-hidden="true">✦</div>
            <h3 className="db-about-pillar-title">Dedicated Reader Support</h3>
            <p className="db-about-pillar-desc">
              Seamless browsing, transparent pricing, and reliable ordering so your selected volumes reach you promptly and safely.
            </p>
          </article>
        </div>

        {/* Bottom Call to Action */}
        <div className="db-about-cta-banner">
          <div>
            <h2 className="db-about-cta-title">Explore Our Published Catalogue</h2>
            <p className="db-about-cta-desc">
              Browse the volumes currently available from DARUL BUSHRA or contact us directly for enquiries and orders.
            </p>
            <div className="db-about-contact-row">
              <a href={`tel:${STORE_CONTACT_TEL}`} className="db-about-contact-link">
                Call: {STORE_CONTACT_DISPLAY}
              </a>
              <span className="db-about-contact-sep" aria-hidden="true">·</span>
              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="db-about-contact-link"
              >
                WhatsApp: {STORE_CONTACT_DISPLAY}
              </a>
            </div>
          </div>
          <div className="db-about-cta-actions">
            <button
              type="button"
              className="db-btn db-btn-primary"
              onClick={() => onNavigate && onNavigate('books')}
              id="btn-about-browse-books"
            >
              Browse Shop
            </button>
            <button
              type="button"
              className="db-btn db-btn-secondary"
              onClick={() => onNavigate && onNavigate('home')}
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
