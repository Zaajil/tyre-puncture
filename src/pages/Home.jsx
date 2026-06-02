import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { getUserLocation, getDistanceKm, isShopOpen } from '../utils/distance'
import LocationPrompt from '../components/LocationPrompt'
import FilterBar from '../components/FilterBar'
import ShopCard from '../components/ShopCard'
import LoadingSpinner from '../components/LoadingSpinner'

export default function Home() {
  const [userLocation, setUserLocation] = useState(null)
  const [locationError, setLocationError] = useState('')
  const [locationLoading, setLocationLoading] = useState(false)
  const [shops, setShops] = useState([])
  const [loading, setLoading] = useState(false)
  const [customLocation, setCustomLocation] = useState(null)
  const [openOnly, setOpenOnly] = useState(false)
  const [locationName, setLocationName] = useState('')
  const [radiusIndex, setRadiusIndex] = useState(0)
  
  const RADIUS_STEPS = [15, 30, 60, 100, 200, 500]
  const currentRadius = RADIUS_STEPS[radiusIndex] || 15

  const [isInitializing, setIsInitializing] = useState(
    localStorage.getItem('tyrefix_loc_granted') === 'true'
  )

  // Auto-fetch location if already granted previously
  useEffect(() => {
    if (localStorage.getItem('tyrefix_loc_granted') === 'true') {
      handleLocationRequest(true) // true flag indicates it's silent
    }
  }, [])

  // Listen for refresh event from Header
  useEffect(() => {
    const handleRefresh = () => {
      setCustomLocation(null) // Reset custom search
      handleLocationRequest(false) // Force visible refresh
    }
    window.addEventListener('refresh-location', handleRefresh)
    return () => window.removeEventListener('refresh-location', handleRefresh)
  }, [])

  // Fetch shops from Supabase
  const fetchShops = useCallback(async () => {
    setLoading(true)
    try {
      let allData = []
      let from = 0
      let step = 1000
      let hasMore = true

      while (hasMore) {
        const { data, error } = await supabase
          .from('shops')
          .select('*')
          .eq('is_active', true)
          .order('id', { ascending: true })
          .range(from, from + step - 1)

        if (error) throw error
        
        if (data && data.length > 0) {
          allData = [...allData, ...data]
          from += step
          if (data.length < step) hasMore = false
        } else {
          hasMore = false
        }
      }

      setShops(allData)
    } catch (err) {
      console.error('Failed to fetch shops:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  // Request location
  const handleLocationRequest = async (silent = false) => {
    if (!silent) setLocationLoading(true)
    setLocationError('')
    try {
      const loc = await getUserLocation()
      setUserLocation(loc)
      localStorage.setItem('tyrefix_loc_granted', 'true')
      // Reverse geocode to get location name
      try {
        const geoRes = await fetch(`https://photon.komoot.io/reverse?lat=${loc.lat}&lon=${loc.lng}&limit=1&lang=en`)
        const geoData = await geoRes.json()
        if (geoData.features && geoData.features.length > 0) {
          const props = geoData.features[0].properties
          const name = props.name || props.locality || props.city || props.county || ''
          setLocationName(name)
        }
      } catch (e) {
        // Silently fail — location name is a nice-to-have
      }
      // Fetch shops after getting location
      fetchShops()
    } catch (err) {
      // If silent auto-fetch failed, don't show error — just show the prompt
      if (silent) {
        localStorage.removeItem('tyrefix_loc_granted')
      } else {
        // Only show errors for explicit user-triggered requests
        if (err.code === 1) {
          setLocationError('Location permission denied. Please enable location access in your browser settings.')
        } else if (err.code === 2) {
          setLocationError('Unable to determine your location. Please check your GPS or network connection.')
        } else {
          setLocationError('Could not get your location. Please try again.')
        }
      }
    } finally {
      if (!silent) setLocationLoading(false)
      if (silent) setIsInitializing(false)
    }
  }

  // Real-time subscription for shop updates
  useEffect(() => {
    if (!userLocation) return

    const channel = supabase
      .channel('shops-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'shops',
      }, () => {
        fetchShops()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userLocation, fetchShops])

  // Process shops: add distance, sort, and filter
  const processedShops = (() => {
    const activeLocation = customLocation || userLocation;
    if (!activeLocation || shops.length === 0) return []

    // Add distance to each shop
    let processed = shops.map(shop => ({
      ...shop,
      distance: getDistanceKm(
        activeLocation.lat, activeLocation.lng,
        shop.latitude, shop.longitude
      ),
    }))

    // Sort by distance (nearest first)
    processed.sort((a, b) => a.distance - b.distance)

    // Apply open-only filter
    if (openOnly) {
      processed = processed.filter(shop => isShopOpen(shop))
    }

    return processed
  })()

  // Split into visible and hidden based on radius
  const visibleShops = processedShops.filter(shop => shop.distance <= currentRadius)
  const hasMoreShops = processedShops.length > visibleShops.length
  const nextRadius = RADIUS_STEPS[radiusIndex + 1]

  // Find nearest available (open) shop
  const nearestAvailableId = (() => {
    const activeLocation = customLocation || userLocation;
    if (!activeLocation || visibleShops.length === 0) return null

    // Check if the absolute nearest shop is closed
    const nearest = visibleShops[0]
    if (isShopOpen(nearest)) return null // Nearest is open, no need for badge

    // Find the nearest open shop
    const nearestOpen = visibleShops.find(shop => isShopOpen(shop))
    return nearestOpen?.id || null
  })()

  // If initializing silent fetch, show spinner
  if (isInitializing && !userLocation) {
    return <div style={{ paddingTop: '100px' }}><LoadingSpinner text="Getting your location..." /></div>
  }

  // If no location yet, show the permission prompt
  if (!userLocation) {
    return (
      <LocationPrompt
        onAllow={() => handleLocationRequest(false)}
        error={locationError}
        loading={locationLoading}
      />
    )
  }

  return (
    <main>
      <FilterBar
        openOnly={openOnly}
        onOpenOnlyChange={setOpenOnly}
        onPlaceSelect={(lat, lng, name) => setCustomLocation({ lat, lng, name })}
        onResetLocation={() => setCustomLocation(null)}
        isCustomLocation={!!customLocation}
        currentLocationName={locationName}
      />

      {loading ? (
        <LoadingSpinner text="Finding nearby shops..." />
      ) : (
        <>
          <p className="results-count">
            {visibleShops.length} shop{visibleShops.length !== 1 ? 's' : ''} found within {currentRadius}km
            {openOnly ? ' (open now)' : ''}
          </p>

          <div className="shop-list">
            {visibleShops.length === 0 ? (
              <div className="shop-list-empty">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="8" y1="15" x2="16" y2="15" />
                  <line x1="9" y1="9" x2="9.01" y2="9" />
                  <line x1="15" y1="9" x2="15.01" y2="9" />
                </svg>
                <h3>No shops found</h3>
                <p>
                  {customLocation
                    ? `No tyre puncture shops found within the selected radius of ${customLocation.name.split(',')[0]}. Try increasing the radius or searching a different place.`
                    : openOnly
                      ? 'No shops are open right now. Turn off the "Open Now" filter to see all shops.'
                      : 'No tyre puncture shops are listed in your area yet.'}
                </p>
              </div>
            ) : (
              visibleShops.map(shop => (
                <ShopCard
                  key={shop.id}
                  shop={shop}
                  isNearestAvailable={shop.id === nearestAvailableId}
                />
              ))
            )}
          </div>
          
          {hasMoreShops && (
            <div style={{ textAlign: 'center', margin: '20px 0 40px' }}>
              <button 
                className="btn btn-secondary" 
                onClick={() => setRadiusIndex(prev => prev + 1)}
              >
                Load more shops (up to {nextRadius}km radius)
              </button>
            </div>
          )}
        </>
      )}
    </main>
  )
}
