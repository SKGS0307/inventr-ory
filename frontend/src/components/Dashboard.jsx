import { useState, useEffect } from 'react'
import { getDashboard } from '../api'

function StockBadge({ quantity }) {
  if (quantity === 0) return <span className="badge badge-danger">Out of Stock</span>
  if (quantity < 10) return <span className="badge badge-warning">Low Stock</span>
  return <span className="badge badge-success">In Stock</span>
}

export default function Dashboard({ toast }) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const data = await getDashboard()
      setStats(data)
    } catch (e) {
      toast.error('Failed to load dashboard: ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  if (loading) {
    return <div className="loading-center"><div className="spinner spinner-lg"></div></div>
  }

  const statCards = [
    {
      label: 'Total Products',
      value: stats?.total_products ?? 0,
      icon: '📦',
      accent: '#2563eb',
      accentBg: '#dbeafe',
    },
    {
      label: 'Total Customers',
      value: stats?.total_customers ?? 0,
      icon: '👥',
      accent: '#059669',
      accentBg: '#dcfce7',
    },
    {
      label: 'Total Orders',
      value: stats?.total_orders ?? 0,
      icon: '🛒',
      accent: '#d97706',
      accentBg: '#fef3c7',
    },
    {
      label: 'Low Stock Alerts',
      value: stats?.low_stock_products?.length ?? 0,
      icon: '⚠️',
      accent: '#dc2626',
      accentBg: '#fee2e2',
    },
  ]

  return (
    <div>
      <div className="section-header">
        <div>
          <h1 className="section-title">Dashboard</h1>
          <p className="section-desc">Overview of your inventory and order activity</p>
        </div>
        <button className="btn btn-secondary" onClick={load}>⟳ Refresh</button>
      </div>

      {/* KPI Cards */}
      <div className="stat-grid">
        {statCards.map((s) => (
          <div
            key={s.label}
            className="stat-card"
            style={{ '--stat-accent': s.accent, '--stat-accent-bg': s.accentBg }}
          >
            <div className="stat-card-content">
              <div className="stat-label">{s.label}</div>
              <div className="stat-value">{s.value}</div>
            </div>
            <div className="stat-card-icon">{s.icon}</div>
          </div>
        ))}
      </div>

      {/* Low Stock Products */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">⚠️ Low Stock Products</div>
            <div className="card-subtitle">Products with fewer than 10 units in stock</div>
          </div>
          {stats?.low_stock_products?.length > 0 && (
            <span className="badge badge-warning">{stats.low_stock_products.length} items</span>
          )}
        </div>
        <div>
          {!stats?.low_stock_products?.length ? (
            <div className="empty-state">
              <div className="empty-state-icon">✅</div>
              <div className="empty-state-title">All stock levels are healthy</div>
              <div className="empty-state-desc">No products below the low stock threshold of 10 units.</div>
            </div>
          ) : (
            <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product Name</th>
                    <th>SKU</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Quantity</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.low_stock_products.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 500 }}>{p.name}</td>
                      <td>
                        <code style={{ background: 'var(--color-surface-container)', padding: '2px 6px', borderRadius: 4, fontSize: 12 }}>
                          {p.sku}
                        </code>
                      </td>
                      <td>{p.category || <span style={{ color: 'var(--color-outline)' }}>—</span>}</td>
                      <td>${p.price.toFixed(2)}</td>
                      <td style={{ fontWeight: 700, color: p.quantity === 0 ? 'var(--color-error)' : 'var(--color-warning)' }}>
                        {p.quantity}
                      </td>
                      <td><StockBadge quantity={p.quantity} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
