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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
        👆 Click anywhere on the map to set the shop's location.
      </div>
    </div>
  );
}
