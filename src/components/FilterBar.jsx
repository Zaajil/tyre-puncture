import { useState, useEffect, useRef } from 'react';

export default function FilterBar({ openOnly, onOpenOnlyChange, onPlaceSelect, onResetLocation, isCustomLocation }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const dropdownRef = useRef(null);
  const isSelectingRef = useRef(false);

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
    if (isSelectingRef.current) {
      isSelectingRef.current = false;
      return;
    }

    if (!query.trim() || query.length < 3) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        // Using Nominatim for highly accurate local POIs (villages, streets, etc)
        // We append Kerala to force local context
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Kerala')}&addressdetails=1&countrycodes=in&limit=8`);
        const data = await res.json();
        
        // Format Nominatim results to match our expected format, focusing on hyper-local names
        if (data && data.length > 0) {
          const formatted = data.map(f => {
            const addr = f.address || {};
            // f.name is the exact place matched. Fallback to address details if missing.
            const localName = f.name || addr.village || addr.suburb || addr.town || addr.city_district || addr.neighbourhood;
            const district = addr.county || addr.state_district || '';
            const details = [district, addr.state].filter(Boolean).join(', ');
            
            return {
              display_name: localName + (details ? `, ${details}` : ''),
              lat: f.lat,
              lon: f.lon,
              main_name: localName || f.display_name.split(',')[0]
            };
          });
          
          // Remove exact duplicates from the suggestions list
          const uniqueFormatted = formatted.filter((place, index, self) =>
            index === self.findIndex((t) => t.main_name === place.main_name && t.display_name === place.display_name)
          );
          
          setSuggestions(uniqueFormatted);
          setShowDropdown(true);
        }
      } catch (err) {
        console.error('Failed to fetch places:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = (place) => {
    isSelectingRef.current = true;
    setQuery(place.main_name); // Set input to just the main name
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
        {query ? (
          <button 
            type="button"
            onClick={handleReset}
            style={{
              position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)',
              background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px', zIndex: 10
            }}
            title="Clear search"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '18px', height: '18px', color: 'var(--text-primary)' }}>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        )}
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
            background: 'var(--bg-secondary)', border: '1px solid var(--border)', 
            borderRadius: '8px', zIndex: 50, overflow: 'hidden', boxShadow: 'var(--shadow-card-hover)'
          }}>
            {suggestions.map((place, i) => (
              <div 
                key={i} 
                onClick={() => handleSelect(place)}
                style={{
                  padding: '12px 16px', cursor: 'pointer', borderBottom: '1px solid var(--border)',
                  fontSize: '0.85rem', color: 'var(--text-primary)'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-input)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <div style={{ fontWeight: 600 }}>{place.main_name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {place.display_name.substring(place.main_name.length + 2)}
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
