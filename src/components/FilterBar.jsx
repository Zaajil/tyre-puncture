export default function FilterBar({ search, onSearchChange, openOnly, onOpenOnlyChange, locationName }) {
  return (
    <div className="filter-bar">
      <div className="search-box">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          id="search-shops"
          type="text"
          placeholder="Search by shop name or area..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <button
        id="filter-open-now"
        className={`filter-toggle ${openOnly ? 'active' : ''}`}
        onClick={() => onOpenOnlyChange(!openOnly)}
      >
        <span className="dot" />
        Open Now
      </button>

      {locationName && (
        <div className="location-badge">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          {locationName}
        </div>
      )}
    </div>
  )
}
