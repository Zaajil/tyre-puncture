import { useState, useEffect, useRef } from 'react';

export default function FilterBar({ openOnly, onOpenOnlyChange, onPlaceSelect, onResetLocation, isCustomLocation, currentLocationName }) {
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

  // Debounced search — uses Photon (ElasticSearch-based, very fast)
  // with Kerala bounding box filtering for hyper-local accuracy
  useEffect(() => {
    if (isSelectingRef.current) {
      isSelectingRef.current = false;
      return;
    }

    if (!query.trim() || query.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        // Helper to fetch and format places
        const fetchPlaces = async (searchQuery) => {
          const res = await fetch(
            `https://photon.komoot.io/api/?q=${encodeURIComponent(searchQuery)}&lat=10.85&lon=76.27&limit=12&lang=en`,
            { signal: controller.signal }
          );
          const data = await res.json();
          if (!data.features) return [];
          
          return data.features
            .filter(f => {
              const [lon, lat] = f.geometry.coordinates;
              return lat >= 8.17 && lat <= 12.80 && lon >= 74.85 && lon <= 77.42;
            })
            .map(f => {
              const props = f.properties;
              const name = props.name;
              const parts = [props.locality, props.city, props.county, props.state].filter(Boolean);
              const subtitle = [...new Set(parts)].join(', ');
              return {
                display_name: name + (subtitle ? `, ${subtitle}` : ''),
                lat: f.geometry.coordinates[1],
                lon: f.geometry.coordinates[0],
                main_name: name,
                subtitle: subtitle,
                type: props.osm_value || props.type || ''
              };
            })
            .filter(p => p.main_name);
        };

        // Try exact query first
        let results = await fetchPlaces(query);
        
        // Fallback: If no results, try dropping words from the start (e.g. "unknown_village city_name" -> "city_name")
        if (results.length === 0) {
          const words = query.trim().split(/\s+/);
          for (let i = 1; i < words.length; i++) {
            const fallbackQuery = words.slice(i).join(' ');
            if (fallbackQuery.length < 2) continue;
            results = await fetchPlaces(fallbackQuery);
            if (results.length > 0) break; // Found something!
          }
        }
        
        if (results.length > 0) {
          const unique = results.filter((place, i, self) =>
            i === self.findIndex(t => t.main_name === place.main_name && t.subtitle === place.subtitle)
          );
          setSuggestions(unique.slice(0, 7));
          setShowDropdown(true);
        } else {
          setSuggestions([]);
          setShowDropdown(false);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Failed to fetch places:', err);
        }
      } finally {
        setIsSearching(false);
      }
    }, 150); // Very fast debounce

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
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
          placeholder={currentLocationName ? `📍 ${currentLocationName} — Search another place...` : 'Search a place (e.g. Aluva, Kochi)...'}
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
                  {place.subtitle}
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
