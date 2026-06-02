/**
 * Calculate the approximate ROAD distance between two GPS coordinates.
 * Uses the Haversine formula for straight-line distance, then applies
 * a correction factor of 1.35 to approximate real driving distance.
 * This closely matches what Google Maps shows in Directions.
 */
export function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightLine = R * c;
  // Road correction factor: roads are typically ~35% longer than straight-line
  return straightLine * 1.35;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

/**
 * Format distance for display
 */
export function formatDistance(km) {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1)} km`;
}

/**
 * Check if a shop is currently open based on its operating hours and days
 */
export function isShopOpen(shop) {
  const now = new Date();
  const currentDay = now.toLocaleDateString('en-US', { weekday: 'short' }); // Mon, Tue, etc.
  const currentTime = now.getHours() * 60 + now.getMinutes(); // Minutes since midnight

  // Check if today is in the shop's open days
  if (shop.days_open && !shop.days_open.includes(currentDay)) {
    return false;
  }

  // Parse opening and closing times (format: "HH:MM:SS" or "HH:MM")
  const openMinutes = parseTimeToMinutes(shop.opening_time);
  const closeMinutes = parseTimeToMinutes(shop.closing_time);

  if (openMinutes === null || closeMinutes === null) return true; // If no times set, assume open

  // Handle overnight hours (e.g., 22:00 - 06:00)
  if (closeMinutes < openMinutes) {
    return currentTime >= openMinutes || currentTime <= closeMinutes;
  }

  return currentTime >= openMinutes && currentTime <= closeMinutes;
}

/**
 * Parse a time string like "08:00" or "08:00:00" to minutes since midnight
 */
export function parseTimeToMinutes(timeStr) {
  if (!timeStr) return null;
  const parts = timeStr.split(':');
  return parseInt(parts[0]) * 60 + parseInt(parts[1]);
}

/**
 * Format time string for display (24h to 12h)
 */
export function formatTime(timeStr) {
  if (!timeStr) return 'N/A';
  const parts = timeStr.split(':');
  let hours = parseInt(parts[0]);
  const minutes = parts[1];
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${ampm}`;
}

/**
 * Get the next opening time info for a closed shop
 */
export function getNextOpenInfo(shop) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date();
  const currentDayIndex = now.getDay();
  const currentTime = now.getHours() * 60 + now.getMinutes();
  const openMinutes = parseTimeToMinutes(shop.opening_time);

  // Check if it opens later today
  if (shop.days_open?.includes(days[currentDayIndex]) && openMinutes !== null && currentTime < openMinutes) {
    return `Opens today at ${formatTime(shop.opening_time)}`;
  }

  // Find the next open day
  for (let i = 1; i <= 7; i++) {
    const nextDayIndex = (currentDayIndex + i) % 7;
    const nextDay = days[nextDayIndex];
    if (shop.days_open?.includes(nextDay)) {
      if (i === 1) {
        return `Opens tomorrow at ${formatTime(shop.opening_time)}`;
      }
      return `Opens ${nextDay} at ${formatTime(shop.opening_time)}`;
    }
  }

  return 'Schedule unavailable';
}

/**
 * Get user's current location using browser Geolocation API.
 * Strategy: Try fast low-accuracy first (cell/wifi), fall back to high-accuracy GPS.
 * This prevents the common "timed out" error on mobile devices.
 */
export function getUserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    let resolved = false;

    // Attempt 1: Fast, low-accuracy (cell tower / WiFi) — usually resolves in <2s
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!resolved) {
          resolved = true;
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        }
      },
      () => {
        // Low-accuracy failed; try high-accuracy as fallback
        navigator.geolocation.getCurrentPosition(
          (position) => {
            if (!resolved) {
              resolved = true;
              resolve({
                lat: position.coords.latitude,
                lng: position.coords.longitude,
              });
            }
          },
          (error) => {
            if (!resolved) {
              resolved = true;
              reject(error);
            }
          },
          {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 600000, // Cache for 10 minutes
          }
        );
      },
      {
        enableHighAccuracy: false,
        timeout: 5000,
        maximumAge: 600000, // Cache for 10 minutes
      }
    );
  });
}
