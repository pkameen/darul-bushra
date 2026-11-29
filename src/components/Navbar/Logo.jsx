import React from 'react'
import logoImg from '../../assets/darul-bushra.logo.png'

export function Logo({ className = '', size = 50 }) {
  return (
    <div className={`db-brand-container ${className}`}>
      {/* Brand Logo Emblem */}
      <div className="db-logo-mark" style={{ width: size, height: size }}>
        <img
          src={logoImg}
          alt="Darul Bushra"
          className="db-logo-img"
          width={size}
          height={size}
          loading="eager"
        />
      </div>

      {/* Prestigious Editorial Wordmark */}
      <div className="db-brand-text">
        <span className="db-brand-name">Darul Bushra</span>
        <span className="db-brand-tagline">Islamic Publication</span>
      </div>
    </div>
  )
}
 
