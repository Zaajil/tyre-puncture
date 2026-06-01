export default function LocationPrompt({ onAllow, error, loading }) {
  return (
    <div className="location-prompt">
      <div className="icon-container">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      </div>
      <h2>Find Nearby Tyre Shops</h2>
      <p>
        Share your location to discover tyre puncture repair shops near you — sorted by distance, with real-time availability.
      </p>
      {error && <div className="error-msg">⚠️ {error}</div>}
      <button
        className="btn btn-primary"
        onClick={onAllow}
        disabled={loading}
      >
        {loading ? (
          <>
            <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
            Detecting Location...
          </>
        ) : (
          <>
            📍 Share My Location
          </>
        )}
      </button>
    </div>
  )
}
