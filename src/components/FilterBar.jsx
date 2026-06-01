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
        // Using Photon API which uses ElasticSearch for better autocomplete and typo tolerance
        // Biasing towards Kerala coordinates (10.8505, 76.2711)
        const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&lat=10.8505&lon=76.2711&limit=5`);
        const data = await res.json();
        
        // Format Photon results to match our expected format
        if (data.features) {
          const formatted = data.features
            .filter(f => f.properties.state === 'Kerala')
            .map(f => {
              const props = f.properties;
              const name = props.name;
              const details = [props.city, props.state, props.country].filter(Boolean).join(', ');
              return {
                display_name: name + (details ? `, ${details}` : ''),
                lat: f.geometry.coordinates[1],
                lon: f.geometry.coordinates[0],
                main_name: name
              };
            }).filter(p => p.main_name); // ensure it has a name
          
          setSuggestions(formatted);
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
          style={{ paddingRight: query ? '36px' : '12px' }}
        />
        
        {query && (
          <button 
            type="button"
            onClick={handleReset}
            style={{
              position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
              background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px'
            }}
            title="Clear search"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
        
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
