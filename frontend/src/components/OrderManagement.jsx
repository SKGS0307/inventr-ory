import { useState, useEffect, useCallback } from 'react'
import { getOrders, createOrder, deleteOrder, getProducts, getCustomers } from '../api'

function OrderDetailModal({ order, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Order #{order.id}</h2>
            <div style={{ fontSize: 12, color: 'var(--color-on-surface-variant)', marginTop: 4 }}>
              Placed {order.created_at ? new Date(order.created_at).toLocaleString() : '—'}
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          {/* Customer Info */}
          <div style={{ background: 'var(--color-surface-low)', borderRadius: 'var(--radius)', padding: 'var(--space-4)', marginBottom: 'var(--space-5)' }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-on-surface-variant)', marginBottom: 6 }}>Customer</div>
            <div style={{ fontWeight: 600 }}>{order.customer.full_name}</div>
            <div style={{ fontSize: 13, color: 'var(--color-primary)' }}>{order.customer.email}</div>
            {order.customer.phone && <div style={{ fontSize: 13, color: 'var(--color-on-surface-variant)' }}>{order.customer.phone}</div>}
          </div>
          {/* Order Items */}
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-on-surface-variant)', marginBottom: 10 }}>Items</div>
          <div className="table-wrapper" style={{ marginBottom: 'var(--space-5)' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Unit Price</th>
                  <th>Qty</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {order.order_items.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 500 }}>{item.product.name}</td>
                    <td><code style={{ background: 'var(--color-surface-container)', padding: '2px 6px', borderRadius: 4, fontSize: 12 }}>{item.product.sku}</code></td>
                    <td>${item.unit_price.toFixed(2)}</td>
                    <td>{item.quantity}</td>
                    <td style={{ fontWeight: 600 }}>${(item.unit_price * item.quantity).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {order.notes && (
            <div style={{ background: 'var(--color-surface-low)', borderRadius: 'var(--radius)', padding: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-on-surface-variant)' }}>Notes: </span>
              <span style={{ fontSize: 14 }}>{order.notes}</span>
            </div>
          )}
          <div style={{ borderTop: '2px solid var(--color-primary-container)', paddingTop: 'var(--space-4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, fontSize: 16 }}>Order Total</span>
            <span className="order-summary-total">${order.total_amount.toFixed(2)}</span>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-primary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

function CreateOrderModal({ onClose, onSave }) {
  const [customers, setCustomers] = useState([])
  const [products, setProducts] = useState([])
  const [customerId, setCustomerId] = useState('')
  const [items, setItems] = useState([{ product_id: '', quantity: 1 }])
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [loadingData, setLoadingData] = useState(true)

  useEffect(() => {
    Promise.all([getCustomers(), getProducts()])
      .then(([c, p]) => { setCustomers(c); setProducts(p) })
      .finally(() => setLoadingData(false))
  }, [])

  const addItem = () => setItems((prev) => [...prev, { product_id: '', quantity: 1 }])
  const removeItem = (idx) => setItems((prev) => prev.filter((_, i) => i !== idx))
  const setItem = (idx, key, val) => setItems((prev) => {
    const updated = [...prev]
    updated[idx] = { ...updated[idx], [key]: val }
    return updated
  })

  const calcTotal = () => {
    return items.reduce((sum, item) => {
      const prod = products.find((p) => String(p.id) === String(item.product_id))
      if (!prod) return sum
      return sum + prod.price * (Number(item.quantity) || 0)
    }, 0)
  }

  const validate = () => {
    const e = {}
    if (!customerId) e.customer = 'Select a customer'
    items.forEach((item, idx) => {
      if (!item.product_id) e[`item_${idx}_product`] = 'Select a product'
      if (!item.quantity || Number(item.quantity) < 1) e[`item_${idx}_qty`] = 'Min 1'
      else {
        const prod = products.find((p) => String(p.id) === String(item.product_id))
        if (prod && Number(item.quantity) > prod.quantity) {
          e[`item_${idx}_qty`] = `Max: ${prod.quantity} in stock`
        }
      }
    })
    // Check duplicate products
    const ids = items.map((i) => i.product_id).filter(Boolean)
    if (new Set(ids).size !== ids.length) e.items = 'Duplicate products detected'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSaving(true)
    try {
      await onSave({
        customer_id: Number(customerId),
        items: items.map((i) => ({ product_id: Number(i.product_id), quantity: Number(i.quantity) })),
        notes: notes.trim() || undefined,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">🛒 Create New Order</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        {loadingData ? (
          <div className="loading-center"><div className="spinner spinner-lg"></div></div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {/* Customer Selection */}
              <div className="form-group" style={{ marginBottom: 'var(--space-5)' }}>
                <label className="form-label">Customer <span className="required">*</span></label>
                <select
                  id="order-customer"
                  className={`form-select ${errors.customer ? 'error' : ''}`}
                  value={customerId}
                  onChange={(e) => { setCustomerId(e.target.value); setErrors((er) => ({ ...er, customer: undefined })) }}
                >
                  <option value="">— Select a customer —</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>
                  ))}
                </select>
                {errors.customer && <span className="form-error">{errors.customer}</span>}
              </div>

              {/* Order Items */}
              <div style={{ marginBottom: 'var(--space-4)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
                  <div className="form-label" style={{ marginBottom: 0 }}>Order Items <span className="required">*</span></div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}>+ Add Item</button>
                </div>
                {errors.items && <div className="form-error" style={{ marginBottom: 8 }}>{errors.items}</div>}

                {/* Column Headers */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 90px 32px', gap: 'var(--space-2)', marginBottom: 'var(--space-2)', padding: '0 2px' }}>
                  <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-on-surface-variant)' }}>Product</div>
                  <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-on-surface-variant)' }}>Qty</div>
                  <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-on-surface-variant)' }}>Subtotal</div>
                  <div></div>
                </div>

                {items.map((item, idx) => {
                  const prod = products.find((p) => String(p.id) === String(item.product_id))
                  return (
                    <div key={idx} className="order-item-row">
                      <div>
                        <select
                          id={`order-item-product-${idx}`}
                          className={`form-select ${errors[`item_${idx}_product`] ? 'error' : ''}`}
                          value={item.product_id}
                          onChange={(e) => { setItem(idx, 'product_id', e.target.value); setErrors((er) => ({ ...er, [`item_${idx}_product`]: undefined })) }}
                        >
                          <option value="">— Select product —</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id} disabled={p.quantity === 0}>
                              {p.name} ({p.sku}) – ${p.price.toFixed(2)} [Stock: {p.quantity}]
                            </option>
                          ))}
                        </select>
                        {errors[`item_${idx}_product`] && <div className="form-error">{errors[`item_${idx}_product`]}</div>}
                      </div>
                      <div>
                        <input
                          id={`order-item-qty-${idx}`}
                          type="number"
                          min="1"
                          max={prod?.quantity}
                          className={`form-input ${errors[`item_${idx}_qty`] ? 'error' : ''}`}
                          value={item.quantity}
                          onChange={(e) => { setItem(idx, 'quantity', e.target.value); setErrors((er) => ({ ...er, [`item_${idx}_qty`]: undefined })) }}
                        />
                        {errors[`item_${idx}_qty`] && <div className="form-error" style={{ fontSize: 11 }}>{errors[`item_${idx}_qty`]}</div>}
                      </div>
                      <div style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', paddingTop: 8 }}>
                        {prod ? `$${(prod.price * (Number(item.quantity) || 0)).toFixed(2)}` : '—'}
                      </div>
                      <div>
                        {items.length > 1 && (
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeItem(idx)} style={{ color: 'var(--color-error)', padding: '6px' }}>✕</button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Notes */}
              <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                <label className="form-label">Order Notes (optional)</label>
                <textarea id="order-notes" className="form-textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery instructions, special requests..." rows={2} />
              </div>

              {/* Total */}
              <div style={{ background: 'var(--color-primary-fixed)', borderRadius: 'var(--radius)', padding: 'var(--space-4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600, color: 'var(--color-on-primary-fixed)' }}>Estimated Total</span>
                <span className="order-summary-total">${calcTotal().toFixed(2)}</span>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
              <button id="create-order-submit" type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <><span className="spinner"></span> Placing Order...</> : '🛒 Place Order'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

function ConfirmDelete({ order, onClose, onConfirm, loading }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Cancel Order</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="confirm-icon">🚫</div>
          <p className="confirm-message">Cancel Order <strong>#{order.id}</strong>?</p>
          <p className="confirm-sub">Stock will be automatically restored for all items in this order.</p>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={loading}>Keep Order</button>
          <button id="confirm-delete-order" className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? <><span className="spinner"></span> Cancelling...</> : 'Cancel Order'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function OrderManagement({ toast }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { setOrders(await getOrders()) }
    catch (e) { toast.error('Failed to load orders: ' + e.message) }
    finally { setLoading(false) }
  }, [toast])

  useEffect(() => { load() }, [load])

  const handleCreate = async (data) => {
    setActionLoading(true)
    try {
      await createOrder(data)
      toast.success('Order placed successfully!')
      setModal(null)
      load()
    } catch (e) {
      toast.error(e.message)
      throw e
    } finally {
      setActionLoading(false)
    }
  }

  const handleDelete = async () => {
    setActionLoading(true)
    try {
      await deleteOrder(modal.order.id)
      toast.success('Order cancelled. Stock restored.')
      setModal(null)
      load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div>
      <div className="section-header">
        <div>
          <h1 className="section-title">Orders</h1>
          <p className="section-desc">{orders.length} orders in the system</p>
        </div>
        <button id="create-order-btn" className="btn btn-primary" onClick={() => setModal({ type: 'create' })}>
          + Create Order
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title">Order History</div>
          <button className="btn btn-ghost btn-sm" onClick={load}>⟳ Refresh</button>
        </div>

        {loading ? (
          <div className="loading-center"><div className="spinner spinner-lg"></div></div>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🛒</div>
            <div className="empty-state-title">No orders yet</div>
            <div className="empty-state-desc">Create your first order to get started.</div>
          </div>
        ) : (
          <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <span style={{ fontWeight: 700, color: 'var(--color-primary)', fontVariantNumeric: 'tabular-nums' }}>
                        #{o.id}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{o.customer.full_name}</div>
                      <div style={{ fontSize: 12, color: 'var(--color-on-surface-variant)' }}>{o.customer.email}</div>
                    </td>
                    <td>
                      <span className="badge badge-info">{o.order_items.length} item{o.order_items.length !== 1 ? 's' : ''}</span>
                    </td>
                    <td style={{ fontWeight: 700, fontSize: 15, fontVariantNumeric: 'tabular-nums' }}>${o.total_amount.toFixed(2)}</td>
                    <td>
                      <span className={`badge ${o.status === 'pending' ? 'badge-warning' : o.status === 'completed' ? 'badge-success' : 'badge-neutral'}`}>
                        {o.status}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--color-on-surface-variant)' }}>
                      {o.created_at ? new Date(o.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="col-actions">
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button className="btn btn-ghost btn-sm" title="View Details" onClick={() => setModal({ type: 'view', order: o })}>👁️</button>
                        <button className="btn btn-ghost btn-sm" title="Cancel Order" onClick={() => setModal({ type: 'delete', order: o })} style={{ color: 'var(--color-error)' }}>✕</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal?.type === 'create' && (
        <CreateOrderModal onClose={() => setModal(null)} onSave={handleCreate} />
      )}
      {modal?.type === 'view' && (
        <OrderDetailModal order={modal.order} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'delete' && (
        <ConfirmDelete order={modal.order} onClose={() => setModal(null)} onConfirm={handleDelete} loading={actionLoading} />
      )}
    </div>
  )
}
