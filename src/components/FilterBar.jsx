import { useState, useEffect, useRef } from 'react';

export default function FilterBar({ openOnly, onOpenOnlyChange, onPlaceSelect, onResetLocation, isCustomLocation }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search
  useEffect(() => {
    if (!query.trim() || query.length < 3) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Kerala, India')}&limit=5`);
        const data = await res.json();
        setSuggestions(data);
        setShowDropdown(true);
      } catch (err) {
        console.error('Failed to fetch places:', err);
      } finally {
        setIsSearching(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = (place) => {
    setQuery(place.display_name.split(',')[0]); // Set input to just the main name
    setShowDropdown(false);
    onPlaceSelect(parseFloat(place.lat), parseFloat(place.lon), place.display_name);
  };

  const handleReset = () => {
    setQuery('');
    onResetLocation();
  };

  return (
    <div className="filter-bar">
      <div className="search-box" ref={dropdownRef} style={{ position: 'relative' }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          id="search-places"
          type="text"
          placeholder="Search a place (e.g. Aluva, Kochi)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { if (suggestions.length > 0) setShowDropdown(true); }}
        />
        
        {/* Dropdown Suggestions */}
        {showDropdown && suggestions.length > 0 && (
          <div style={{
            position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '8px',
            background: 'var(--bg-card)', border: '1px solid var(--border)', 
            borderRadius: '8px', zIndex: 50, overflow: 'hidden', boxShadow: 'var(--shadow-card)'
          }}>
            {suggestions.map((place, i) => (
              <div 
                key={i} 
                onClick={() => handleSelect(place)}
                style={{
                  padding: '12px 16px', cursor: 'pointer', borderBottom: '1px solid var(--border)',
                  fontSize: '0.85rem', color: 'var(--text-primary)'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <div style={{ fontWeight: 600 }}>{place.display_name.split(',')[0]}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {place.display_name.split(',').slice(1).join(',')}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        id="filter-open-now"
        className={`filter-toggle ${openOnly ? 'active' : ''}`}
        onClick={() => onOpenOnlyChange(!openOnly)}
      >
        <span className="dot" />
        Open Now
      </button>

      {/* Your Location Reset Button */}
      <button 
        onClick={handleReset}
        className={`filter-toggle ${!isCustomLocation ? 'active' : ''}`}
        style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
      >
        📍 Your Location
      </button>
    </div>
  )
}
