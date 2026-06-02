import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { formatTime } from '../utils/distance'
import LoadingSpinner from '../components/LoadingSpinner'
import AdminMapPicker from '../components/AdminMapPicker'

const ADMIN_PASSWORD = 'tyrefix2024' // Change this!

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const EMPTY_FORM = {
  name: '',
  address: '',
  phone: '',
  latitude: '',
  longitude: '',
  opening_time: '08:00',
  closing_time: '21:00',
  days_open: [...ALL_DAYS],
  rating: '',
  image_url: '',
  is_active: true,
}

export default function Admin() {
  const [authenticated, setAuthenticated] = useState(() => {
    return localStorage.getItem('tyrefix_admin_auth') === 'true'
  })
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [shops, setShops] = useState([])
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [toast, setToast] = useState(null)
  const [searchAdmin, setSearchAdmin] = useState('')
  const [filterDistrict, setFilterDistrict] = useState('')

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const handleLogin = (e) => {
    e.preventDefault()
    if (password === ADMIN_PASSWORD) {
      setAuthenticated(true)
      localStorage.setItem('tyrefix_admin_auth', 'true')
      setAuthError('')
    } else {
      setAuthError('Incorrect password. Please try again.')
    }
  }

  const fetchShops = useCallback(async () => {
    setLoading(true)
    try {
      let allShops = []
      let offset = 0
      const limit = 1000
      let hasMore = true

      while (hasMore) {
        const { data, error } = await supabase
          .from('shops')
          .select('*')
          .order('created_at', { ascending: false })
          .range(offset, offset + limit - 1)

        if (error) throw error
        
        if (data && data.length > 0) {
          allShops = [...allShops, ...data]
          offset += limit
          if (data.length < limit) {
            hasMore = false
          }
        } else {
          hasMore = false
        }
      }

      setShops(allShops)
    } catch (err) {
      console.error('Failed to fetch shops:', err)
      showToast('Failed to fetch shops', 'error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authenticated) {
      fetchShops()
    }
  }, [authenticated, fetchShops])

  const handleFormChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const handleDayToggle = (day) => {
    setForm(prev => ({
      ...prev,
      days_open: prev.days_open.includes(day)
        ? prev.days_open.filter(d => d !== day)
        : [...prev.days_open, day]
    }))
  }

  const resetForm = () => {
    setForm({ ...EMPTY_FORM })
    setEditingId(null)
    setShowForm(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!form.name || !form.phone || !form.latitude || !form.longitude) {
      showToast('Please fill in Name, Phone, Latitude, and Longitude.', 'error')
      return
    }

    const shopData = {
      name: form.name.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      latitude: parseFloat(form.latitude),
      longitude: parseFloat(form.longitude),
      opening_time: form.opening_time || '08:00',
      closing_time: form.closing_time || '21:00',
      days_open: form.days_open,
      rating: form.rating ? parseFloat(form.rating) : 0,
      image_url: form.image_url.trim(),
      is_active: form.is_active,
    }

    try {
      if (editingId) {
        const { error } = await supabase
          .from('shops')
          .update(shopData)
          .eq('id', editingId)
        if (error) throw error
        showToast('Shop updated successfully!')
      } else {
        const { error } = await supabase
          .from('shops')
          .insert([shopData])
        if (error) throw error
        showToast('Shop added successfully!')
      }
      resetForm()
      fetchShops()
    } catch (err) {
      console.error('Save failed:', err)
      showToast(err.message || 'Failed to save shop.', 'error')
    }
  }

  const handleEdit = (shop) => {
    setForm({
      name: shop.name || '',
      address: shop.address || '',
      phone: shop.phone || '',
      latitude: shop.latitude?.toString() || '',
      longitude: shop.longitude?.toString() || '',
      opening_time: shop.opening_time?.slice(0, 5) || '08:00',
      closing_time: shop.closing_time?.slice(0, 5) || '21:00',
      days_open: shop.days_open || [...ALL_DAYS],
      rating: shop.rating?.toString() || '',
      image_url: shop.image_url || '',
      is_active: shop.is_active !== false,
    })
    setEditingId(shop.id)
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this shop?')) return

    try {
      const { error } = await supabase.from('shops').delete().eq('id', id)
      if (error) throw error
      showToast('Shop deleted.')
      fetchShops()
    } catch (err) {
      showToast('Failed to delete shop.', 'error')
    }
  }

  const handleToggleActive = async (shop) => {
    try {
      const { error } = await supabase
        .from('shops')
        .update({ is_active: !shop.is_active })
        .eq('id', shop.id)
      if (error) throw error
      showToast(`Shop ${shop.is_active ? 'deactivated' : 'activated'}.`)
      fetchShops()
    } catch (err) {
      showToast('Failed to update shop status.', 'error')
    }
  }

  // Login screen
  if (!authenticated) {
    return (
      <div className="admin-login">
        <form className="admin-login-card" onSubmit={handleLogin}>
          <div style={{ fontSize: '2.5rem', marginBottom: '16px' }}>🔐</div>
          <h2>Admin Access</h2>
          <p>Enter the admin password to manage tyre shops.</p>
          {authError && <div className="error-msg">{authError}</div>}
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <input
              id="admin-password"
              type="password"
              placeholder="Enter password..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
            Unlock Admin Panel
          </button>
        </form>
      </div>
    )
  }

  const filteredShops = shops.filter(shop => {
    let matchSearch = true
    let matchDistrict = true
    
    if (searchAdmin.trim()) {
      const q = searchAdmin.toLowerCase()
      matchSearch = shop.name?.toLowerCase().includes(q) || shop.address?.toLowerCase().includes(q)
    }
    
    if (filterDistrict) {
      matchDistrict = shop.address?.toLowerCase().includes(filterDistrict.toLowerCase())
    }
    
    return matchSearch && matchDistrict
  })

  const activeCount = shops.filter(s => s.is_active).length

  return (
    <div className="admin-container">
      {/* Header */}
      <div className="admin-header">
        <h2>⚙️ Admin Dashboard</h2>
        <div className="admin-stats">
          <div className="admin-stat">
            <div className="stat-value">{shops.length}</div>
            <div className="stat-label">Total Shops</div>
          </div>
          <div className="admin-stat">
            <div className="stat-value">{activeCount}</div>
            <div className="stat-label">Active</div>
          </div>
          <div className="admin-stat">
            <div className="stat-value">{shops.length - activeCount}</div>
            <div className="stat-label">Inactive</div>
          </div>
        </div>
      </div>

      {/* Add/Edit Form Toggle */}
      {!showForm ? (
        <button
          className="btn btn-primary"
          style={{ marginBottom: '24px' }}
          onClick={() => setShowForm(true)}
        >
          ➕ Add New Shop
        </button>
      ) : (
        <form className="admin-form" onSubmit={handleSubmit}>
          <h3>{editingId ? '✏️ Edit Shop' : '➕ Add New Shop'}</h3>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="shop-name">Shop Name *</label>
              <input
                id="shop-name"
                type="text"
                value={form.name}
                onChange={(e) => handleFormChange('name', e.target.value)}
                placeholder="e.g. Ravi Tyre Works"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="shop-phone">Phone Number *</label>
              <input
                id="shop-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => handleFormChange('phone', e.target.value)}
                placeholder="e.g. +91 98765 43210"
                required
              />
            </div>

            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="shop-address">Address</label>
              <input
                id="shop-address"
                type="text"
                value={form.address}
                onChange={(e) => handleFormChange('address', e.target.value)}
                placeholder="e.g. 123 Main Road, Near Bus Stand, Chennai"
              />
            </div>

            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>Location on Map (Click to set coordinates)</label>
              <AdminMapPicker 
                latitude={form.latitude} 
                longitude={form.longitude} 
                onLocationSelect={(lat, lng) => {
                  setForm(prev => ({ ...prev, latitude: lat, longitude: lng }))
                }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="shop-lat">Latitude *</label>
              <input
                id="shop-lat"
                type="number"
                step="any"
                value={form.latitude}
                onChange={(e) => handleFormChange('latitude', e.target.value)}
                placeholder="e.g. 13.0827"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="shop-lng">Longitude *</label>
              <input
                id="shop-lng"
                type="number"
                step="any"
                value={form.longitude}
                onChange={(e) => handleFormChange('longitude', e.target.value)}
                placeholder="e.g. 80.2707"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="shop-open-time">Opening Time</label>
              <input
                id="shop-open-time"
                type="time"
                value={form.opening_time}
                onChange={(e) => handleFormChange('opening_time', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="shop-close-time">Closing Time</label>
              <input
                id="shop-close-time"
                type="time"
                value={form.closing_time}
                onChange={(e) => handleFormChange('closing_time', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="shop-rating">Rating (0-5)</label>
              <input
                id="shop-rating"
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={form.rating}
                onChange={(e) => handleFormChange('rating', e.target.value)}
                placeholder="e.g. 4.2"
              />
            </div>

            <div className="form-group">
              <label htmlFor="shop-image">Image URL</label>
              <input
                id="shop-image"
                type="url"
                value={form.image_url}
                onChange={(e) => handleFormChange('image_url', e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>Days Open</label>
              <div className="days-checkboxes">
                {ALL_DAYS.map(day => (
                  <div key={day} className="day-checkbox">
                    <input
                      type="checkbox"
                      id={`day-${day}`}
                      checked={form.days_open.includes(day)}
                      onChange={() => handleDayToggle(day)}
                    />
                    <label htmlFor={`day-${day}`}>{day}</label>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => handleFormChange('is_active', e.target.checked)}
                  style={{ width: '16px', height: '16px', accentColor: 'var(--accent-primary)' }}
                />
                Active (visible to users)
              </label>
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              {editingId ? '💾 Update Shop' : '➕ Add Shop'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={resetForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Shop Table */}
      {loading ? (
        <LoadingSpinner text="Loading shops..." />
      ) : (
        <div className="admin-table-container">
          <div className="admin-table-header" style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0 }}>All Shops ({filteredShops.length})</h3>
            <div style={{ display: 'flex', gap: '12px', flex: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <select 
                value={filterDistrict} 
                onChange={(e) => setFilterDistrict(e.target.value)}
                style={{ 
                  padding: '8px 16px', 
                  borderRadius: '24px', 
                  background: 'var(--bg-input)', 
                  border: '1px solid var(--border)', 
                  color: 'var(--text-primary)', 
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="">All Districts</option>
                <option value="Thiruvananthapuram">Thiruvananthapuram</option>
                <option value="Kollam">Kollam</option>
                <option value="Pathanamthitta">Pathanamthitta</option>
                <option value="Alappuzha">Alappuzha</option>
                <option value="Kottayam">Kottayam</option>
                <option value="Idukki">Idukki</option>
                <option value="Ernakulam">Ernakulam</option>
                <option value="Thrissur">Thrissur</option>
                <option value="Palakkad">Palakkad</option>
                <option value="Malappuram">Malappuram</option>
                <option value="Kozhikode">Kozhikode</option>
                <option value="Wayanad">Wayanad</option>
                <option value="Kannur">Kannur</option>
                <option value="Kasaragod">Kasaragod</option>
              </select>
              <div className="search-box" style={{ maxWidth: '280px', flex: 1 }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="admin-search"
                type="text"
                placeholder="Search shops..."
                value={searchAdmin}
                onChange={(e) => setSearchAdmin(e.target.value)}
              />
              </div>
            </div>
          </div>

          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Timings</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredShops.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                      {shops.length === 0 ? 'No shops added yet. Click "Add New Shop" to get started.' : 'No shops match your search.'}
                    </td>
                  </tr>
                ) : (
                  filteredShops.map(shop => (
                    <tr key={shop.id}>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{shop.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {shop.address?.slice(0, 50)}{shop.address?.length > 50 ? '...' : ''}
                        </div>
                      </td>
                      <td>{shop.phone || '—'}</td>
                      <td style={{ fontSize: '0.8rem' }}>
                        {shop.opening_time && shop.closing_time
                          ? `${formatTime(shop.opening_time)} - ${formatTime(shop.closing_time)}`
                          : '—'}
                      </td>
                      <td>
                        {shop.rating ? (
                          <span style={{ color: 'var(--yellow)' }}>⭐ {shop.rating}</span>
                        ) : '—'}
                      </td>
                      <td>
                        <span
                          className={`shop-status ${shop.is_active ? 'open' : 'closed'}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleToggleActive(shop)}
                          title="Click to toggle"
                        >
                          <span className="status-dot" />
                          {shop.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleEdit(shop)}
                          >
                            ✏️ Edit
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(shop.id)}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            <span className="toast-icon">
              {toast.type === 'success' ? '✅' : '❌'}
            </span>
            <span className="toast-message">{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  )
}
