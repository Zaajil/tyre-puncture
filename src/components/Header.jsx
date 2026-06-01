import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'

export default function Header() {
  const location = useLocation()
  
  // Theme state
  const [isLightMode, setIsLightMode] = useState(() => {
    return localStorage.getItem('tyrefix_theme') === 'light'
  })

  // Apply theme on mount and when changed
  useEffect(() => {
    if (isLightMode) {
      document.body.classList.add('light-mode')
      localStorage.setItem('tyrefix_theme', 'light')
    } else {
      document.body.classList.remove('light-mode')
      localStorage.setItem('tyrefix_theme', 'dark')
    }
  }, [isLightMode])

  const toggleTheme = () => {
    setIsLightMode(prev => !prev)
  }

  return (
    <header className="header">
      <Link to="/" className="header-logo" style={{ textDecoration: 'none' }}>
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00d4ff" />
              <stop offset="100%" stopColor="#00b8a9" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="42" stroke="url(#logoGrad)" strokeWidth="7" fill="none" />
          <circle cx="50" cy="50" r="22" stroke="url(#logoGrad)" strokeWidth="3.5" fill="none" />
          <circle cx="50" cy="50" r="7" fill="url(#logoGrad)" />
          <line x1="50" y1="8" x2="50" y2="18" stroke="#ff6b35" strokeWidth="3" strokeLinecap="round" />
          <line x1="82" y1="50" x2="72" y2="50" stroke="#ff6b35" strokeWidth="3" strokeLinecap="round" />
          <line x1="50" y1="92" x2="50" y2="82" stroke="#ff6b35" strokeWidth="3" strokeLinecap="round" />
          <line x1="18" y1="50" x2="28" y2="50" stroke="#ff6b35" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <h1>TyreFix</h1>
      </Link>
      <nav className="header-nav">
        <button 
          onClick={toggleTheme} 
          className="btn-icon" 
          style={{ 
            background: 'transparent', 
            border: '1px solid var(--border)', 
            cursor: 'pointer',
            color: 'var(--text-primary)',
            fontSize: '1.2rem'
          }}
          title="Toggle Light/Dark Mode"
        >
          {isLightMode ? '🌙' : '☀️'}
        </button>
        <Link
          to="/"
          onClick={() => {
            if (location.pathname === '/') {
              window.dispatchEvent(new CustomEvent('refresh-location'))
            }
          }}
          className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
        >
          🔍 Find Shops
        </Link>
      </nav>
    </header>
  )
}
