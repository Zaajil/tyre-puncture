import { isShopOpen, formatTime, formatDistance, getNextOpenInfo } from '../utils/distance'

export default function ShopCard({ shop, isNearestAvailable }) {
  const open = isShopOpen(shop)

  const handleCall = () => {
    if (shop.phone) {
      // Remove all non-numeric characters except +
      const cleanPhone = shop.phone.replace(/[^\d+]/g, '')
      window.open(`tel:${cleanPhone}`, '_self')
    }
  }

  const handleDirections = () => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${shop.latitude},${shop.longitude}`
    window.open(url, '_blank')
  }

  // Render star rating
  const renderStars = (rating) => {
    const stars = []
    const rounded = Math.round(rating * 2) / 2 // Round to nearest 0.5
    for (let i = 1; i <= 5; i++) {
      if (i <= rounded) {
        stars.push(
          <svg key={i} className="star" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        )
      } else {
        stars.push(
          <svg key={i} className="star empty" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        )
      }
    }
    return stars
  }

  return (
    <div className={`shop-card ${isNearestAvailable ? 'nearest-available' : ''}`}>
      {isNearestAvailable && (
        <div className="nearest-badge">
          🟢 Nearest Available
        </div>
      )}

      <div className="shop-card-header">
        <h3 className="shop-name">{shop.name}</h3>
        <span className={`shop-status ${open ? 'open' : 'closed'}`}>
          <span className="status-dot" />
          {open ? 'Open' : 'Closed'}
        </span>
      </div>

      <div className="shop-details">
        {/* Distance */}
        {shop.distance !== undefined && (
          <div className="shop-detail-row distance">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
            </svg>
            {formatDistance(shop.distance)} away
          </div>
        )}

        {/* Address */}
        <div className="shop-detail-row">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>{shop.address || 'Address not available'}</span>
        </div>

        {/* Phone */}
        <div className="shop-detail-row">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          <span>{shop.phone ? shop.phone.replace(/phone:/i, '').trim() : 'Phone not available'}</span>
        </div>

        {/* Timings */}
        <div className="shop-detail-row timing">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span>
            {shop.opening_time && shop.closing_time
              ? `${formatTime(shop.opening_time)} — ${formatTime(shop.closing_time)}`
              : 'Hours not available'}
          </span>
        </div>

        {/* Next open info if closed */}
        {!open && (
          <div className="shop-next-open">
            ⏰ {getNextOpenInfo(shop)}
          </div>
        )}

        {/* Rating */}
        {shop.rating > 0 && (
          <div className="shop-rating">
            <div className="stars">{renderStars(shop.rating)}</div>
            <span className="rating-value">{shop.rating.toFixed(1)}</span>
          </div>
        )}
      </div>

      <div className="shop-actions">
        <button className="btn btn-call" onClick={handleCall} disabled={!shop.phone}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          Call Now
        </button>
        <button className="btn btn-directions" onClick={handleDirections}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="3 11 22 2 13 21 11 13 3 11" />
          </svg>
          Directions
        </button>
      </div>
    </div>
  )
}
