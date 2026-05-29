import { useState, useEffect, useCallback } from 'react'
import { getCustomers, createCustomer, deleteCustomer } from '../api'

const emptyForm = { full_name: '', email: '', phone: '', address: '' }

function CustomerModal({ onClose, onSave }) {
  const [form, setForm] = useState({ ...emptyForm })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const validate = () => {
    const e = {}
    if (!form.full_name.trim()) e.full_name = 'Full name is required'
    if (!form.email.trim()) e.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address'
    return e
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSaving(true)
    try {
      await onSave(form)
    } finally {
      setSaving(false)
    }
  }

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(ev) => ev.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">➕ Add New Customer</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group full-width">
                <label className="form-label">Full Name <span className="required">*</span></label>
                <input id="customer-name" className={`form-input ${errors.full_name ? 'error' : ''}`} value={form.full_name} onChange={set('full_name')} placeholder="e.g. Jane Doe" />
                {errors.full_name && <span className="form-error">{errors.full_name}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Email Address <span className="required">*</span></label>
                <input id="customer-email" type="email" className={`form-input ${errors.email ? 'error' : ''}`} value={form.email} onChange={set('email')} placeholder="e.g. jane@example.com" />
                {errors.email && <span className="form-error">{errors.email}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input id="customer-phone" type="tel" className="form-input" value={form.phone} onChange={set('phone')} placeholder="e.g. +1 555 000 1234" />
              </div>
              <div className="form-group full-width">
                <label className="form-label">Address</label>
                <textarea id="customer-address" className="form-textarea" value={form.address} onChange={set('address')} placeholder="Optional mailing address..." rows={2} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button id="customer-submit" type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <><span className="spinner"></span> Saving...</> : 'Add Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ConfirmDelete({ customer, onClose, onConfirm, loading }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Delete Customer</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="confirm-icon">🗑️</div>
          <p className="confirm-message">Delete <strong>{customer.full_name}</strong>?</p>
          <p className="confirm-sub">Their order history will be affected. This action cannot be undone.</p>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={loading}>Cancel</button>
          <button id="confirm-delete-customer" className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? <><span className="spinner"></span> Deleting...</> : 'Delete Customer'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function CustomerManagement({ toast }) {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { setCustomers(await getCustomers()) }
    catch (e) { toast.error('Failed to load customers: ' + e.message) }
    finally { setLoading(false) }
  }, [toast])

  useEffect(() => { load() }, [load])

  const handleSave = async (data) => {
    setActionLoading(true)
    try {
      await createCustomer(data)
      toast.success('Customer added successfully!')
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
      await deleteCustomer(modal.customer.id)
      toast.success('Customer deleted.')
      setModal(null)
      load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setActionLoading(false)
    }
  }

  const filtered = customers.filter(
    (c) =>
      c.full_name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      (c.phone || '').includes(search)
  )

  const avatarColor = (name) => {
    const colors = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#db2777', '#0891b2']
    const idx = name.charCodeAt(0) % colors.length
    return colors[idx]
  }

  return (
    <div>
      <div className="section-header">
        <div>
          <h1 className="section-title">Customers</h1>
          <p className="section-desc">{customers.length} registered customers</p>
        </div>
        <button id="add-customer-btn" className="btn btn-primary" onClick={() => setModal({ type: 'add' })}>
          + Add Customer
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="search-wrapper">
            <span className="search-icon">🔍</span>
            <input
              id="customer-search"
              className="search-input"
              placeholder="Search by name, email or phone…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-on-surface-variant)' }}>
            {filtered.length} result{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        {loading ? (
          <div className="loading-center"><div className="spinner spinner-lg"></div></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <div className="empty-state-title">{search ? 'No results found' : 'No customers yet'}</div>
            <div className="empty-state-desc">{search ? 'Try a different search term.' : 'Add your first customer to get started.'}</div>
          </div>
        ) : (
          <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Customer</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Joined</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td style={{ color: 'var(--color-on-surface-variant)', fontSize: 12 }}>{c.id}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: '50%',
                          background: avatarColor(c.full_name),
                          color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontWeight: 700, fontSize: 13, flexShrink: 0
                        }}>
                          {c.full_name.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 500 }}>{c.full_name}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--color-primary)' }}>{c.email}</td>
                    <td>{c.phone || <span style={{ color: 'var(--color-outline)' }}>—</span>}</td>
                    <td style={{ fontSize: 12, color: 'var(--color-on-surface-variant)' }}>
                      {c.created_at ? new Date(c.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="col-actions">
                      <button className="btn btn-ghost btn-sm" title="Delete" onClick={() => setModal({ type: 'delete', customer: c })}>🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal?.type === 'add' && (
        <CustomerModal onClose={() => setModal(null)} onSave={handleSave} />
      )}

      {modal?.type === 'delete' && (
        <ConfirmDelete
          customer={modal.customer}
          onClose={() => setModal(null)}
          onConfirm={handleDelete}
          loading={actionLoading}
        />
      )}
    </div>
  )
}
