import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

// Fix for default marker icons in React Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function LocationMarker({ position, setPosition }) {
  useMapEvents({
    click(e) {
      setPosition([e.latlng.lat, e.latlng.lng]);
    },
  });

  return position ? <Marker position={position} /> : null;
}

export default function AdminMapPicker({ latitude, longitude, onLocationSelect }) {
  // Default to Kerala center
  const defaultCenter = [10.8505, 76.2711];
  const initialPosition = latitude && longitude ? [parseFloat(latitude), parseFloat(longitude)] : null;
  const [position, setPosition] = useState(initialPosition);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const mapRef = useRef(null);

  useEffect(() => {
    if (position) {
      onLocationSelect(position[0].toFixed(5), position[1].toFixed(5));
    }
  }, [position]);

  useEffect(() => {
    // If props change from outside (e.g. editing a new shop or form reset)
    if (latitude && longitude) {
      // Only update local state if it's significantly different to avoid feedback loops
      if (!position || Math.abs(position[0] - parseFloat(latitude)) > 0.0001 || Math.abs(position[1] - parseFloat(longitude)) > 0.0001) {
        const newPos = [parseFloat(latitude), parseFloat(longitude)];
        setPosition(newPos);
        if (mapRef.current) {
          mapRef.current.setView(newPos, 13);
        }
      }
    } else {
      setPosition(null);
      if (mapRef.current) {
        mapRef.current.setView(defaultCenter, 7);
      }
    }
  }, [latitude, longitude]);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery + ', Kerala')}`);
      const data = await res.json();
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        const newPos = [parseFloat(lat), parseFloat(lon)];
        setPosition(newPos);
        if (mapRef.current) {
          mapRef.current.setView(newPos, 14);
        }
      } else {
        alert('Location not found. Try a different search term.');
      }
    } catch (err) {
      console.error('Search error:', err);
      alert('Error searching for location.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newPos = [pos.coords.latitude, pos.coords.longitude];
        setPosition(newPos);
        if (mapRef.current) {
          mapRef.current.setView(newPos, 15);
        }
      },
      (err) => {
        alert('Could not fetch your location. Please ensure location permissions are granted.');
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '8px' }}>
      
      {/* Map Controls */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flex: 1, gap: '4px' }}>
          <input
            type="text"
            placeholder="Search a place (e.g. Manjeri)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearch();
              }
            }}
            style={{ flex: 1, padding: '8px 12px', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(0,0,0,0.2)', color: 'white' }}
          />
          <button type="button" onClick={() => handleSearch()} disabled={isSearching} className="btn btn-secondary" style={{ padding: '8px 16px' }}>
            {isSearching ? '🔍...' : '🔍 Search'}
          </button>
        </div>
        <button type="button" onClick={handleCurrentLocation} className="btn btn-secondary" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '4px' }}>
          📍 My Location
        </button>
      </div>

      <div style={{ height: '300px', width: '100%', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
        <MapContainer 
          center={initialPosition || defaultCenter} 
          zoom={initialPosition ? 13 : 7} 
          style={{ height: '100%', width: '100%' }}
          ref={mapRef}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <LocationMarker position={position} setPosition={setPosition} />
        </MapContainer>
      </div>
      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
        👆 Click anywhere on the map to set the shop's exact location.
      </div>
    </div>
  );
}
