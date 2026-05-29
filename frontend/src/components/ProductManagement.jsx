import { useState, useEffect, useCallback } from 'react'
import { getProducts, createProduct, updateProduct, deleteProduct } from '../api'

function StockBadge({ quantity }) {
  if (quantity === 0) return <span className="badge badge-danger">Out of Stock</span>
  if (quantity < 10) return <span className="badge badge-warning">Low Stock</span>
  return <span className="badge badge-success">In Stock</span>
}

const emptyForm = { name: '', sku: '', description: '', price: '', quantity: '', category: '' }

function ProductModal({ product, onClose, onSave }) {
  const isEdit = Boolean(product?.id)
  const [form, setForm] = useState(
    isEdit ? { ...product, price: product.price.toString(), quantity: product.quantity.toString() } : { ...emptyForm }
  )
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Product name is required'
    if (!form.sku.trim()) e.sku = 'SKU is required'
    if (!form.price || isNaN(form.price) || Number(form.price) <= 0) e.price = 'Price must be greater than 0'
    if (form.quantity === '' || isNaN(form.quantity) || Number(form.quantity) < 0) e.quantity = 'Quantity cannot be negative'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSaving(true)
    try {
      const payload = { ...form, price: Number(form.price), quantity: Number(form.quantity) }
      if (isEdit) {
        const { sku, ...updatePayload } = payload
        await onSave('update', updatePayload, product.id)
      } else {
        await onSave('create', payload)
      }
    } finally {
      setSaving(false)
    }
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? '✏️ Edit Product' : '➕ Add New Product'}</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Product Name <span className="required">*</span></label>
                <input id="product-name" className={`form-input ${errors.name ? 'error' : ''}`} value={form.name} onChange={set('name')} placeholder="e.g. Wireless Mouse" />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">SKU / Code <span className="required">*</span></label>
                <input id="product-sku" className={`form-input ${errors.sku ? 'error' : ''}`} value={form.sku} onChange={set('sku')} placeholder="e.g. WM-001" disabled={isEdit} style={isEdit ? { opacity: 0.6 } : {}} />
                {errors.sku && <span className="form-error">{errors.sku}</span>}
                {isEdit && <span className="form-error" style={{ color: 'var(--color-on-surface-variant)' }}>SKU cannot be changed after creation</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Price ($) <span className="required">*</span></label>
                <input id="product-price" type="number" min="0.01" step="0.01" className={`form-input ${errors.price ? 'error' : ''}`} value={form.price} onChange={set('price')} placeholder="0.00" />
                {errors.price && <span className="form-error">{errors.price}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Quantity in Stock <span className="required">*</span></label>
                <input id="product-quantity" type="number" min="0" step="1" className={`form-input ${errors.quantity ? 'error' : ''}`} value={form.quantity} onChange={set('quantity')} placeholder="0" />
                {errors.quantity && <span className="form-error">{errors.quantity}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <input id="product-category" className="form-input" value={form.category} onChange={set('category')} placeholder="e.g. Electronics" />
              </div>
              <div className="form-group full-width">
                <label className="form-label">Description</label>
                <textarea id="product-desc" className="form-textarea" value={form.description} onChange={set('description')} placeholder="Optional product description..." rows={3} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button id="product-submit" type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <><span className="spinner"></span> Saving...</> : isEdit ? 'Update Product' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ConfirmDelete({ product, onClose, onConfirm, loading }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Delete Product</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="confirm-icon">🗑️</div>
          <p className="confirm-message">Are you sure you want to delete <strong>{product.name}</strong>?</p>
          <p className="confirm-sub">This action cannot be undone. All associated order items will also be removed.</p>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={loading}>Cancel</button>
          <button id="confirm-delete-product" className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? <><span className="spinner"></span> Deleting...</> : 'Delete Product'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function ProductManagement({ toast }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null) // null | { type: 'add'|'edit'|'delete', product? }
  const [actionLoading, setActionLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { setProducts(await getProducts()) }
    catch (e) { toast.error('Failed to load products: ' + e.message) }
    finally { setLoading(false) }
  }, [toast])

  useEffect(() => { load() }, [load])

  const handleSave = async (type, data, id) => {
    setActionLoading(true)
    try {
      if (type === 'create') {
        await createProduct(data)
        toast.success('Product added successfully!')
      } else {
        await updateProduct(id, data)
        toast.success('Product updated successfully!')
      }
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
      await deleteProduct(modal.product.id)
      toast.success('Product deleted.')
      setModal(null)
      load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setActionLoading(false)
    }
  }

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      (p.category || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <div className="section-header">
        <div>
          <h1 className="section-title">Products</h1>
          <p className="section-desc">{products.length} products in inventory</p>
        </div>
        <button id="add-product-btn" className="btn btn-primary" onClick={() => setModal({ type: 'add' })}>
          + Add Product
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="search-wrapper">
            <span className="search-icon">🔍</span>
            <input
              id="product-search"
              className="search-input"
              placeholder="Search by name, SKU or category…"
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
            <div className="empty-state-icon">📦</div>
            <div className="empty-state-title">{search ? 'No results found' : 'No products yet'}</div>
            <div className="empty-state-desc">{search ? 'Try a different search term.' : 'Add your first product to get started.'}</div>
          </div>
        ) : (
          <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Qty</th>
                  <th>Status</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td style={{ color: 'var(--color-on-surface-variant)', fontSize: 12 }}>{p.id}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{p.name}</div>
                      {p.description && (
                        <div style={{ fontSize: 12, color: 'var(--color-on-surface-variant)', marginTop: 2 }}>
                          {p.description.slice(0, 60)}{p.description.length > 60 ? '…' : ''}
                        </div>
                      )}
                    </td>
                    <td>
                      <code style={{ background: 'var(--color-surface-container)', padding: '2px 6px', borderRadius: 4, fontSize: 12 }}>
                        {p.sku}
                      </code>
                    </td>
                    <td>{p.category || <span style={{ color: 'var(--color-outline)' }}>—</span>}</td>
                    <td style={{ fontWeight: 600 }}>${p.price.toFixed(2)}</td>
                    <td style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{p.quantity}</td>
                    <td><StockBadge quantity={p.quantity} /></td>
                    <td className="col-actions">
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button className="btn btn-ghost btn-sm" title="Edit" onClick={() => setModal({ type: 'edit', product: p })}>✏️</button>
                        <button className="btn btn-ghost btn-sm" title="Delete" onClick={() => setModal({ type: 'delete', product: p })}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {(modal?.type === 'add' || modal?.type === 'edit') && (
        <ProductModal
          product={modal.product}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}

      {modal?.type === 'delete' && (
        <ConfirmDelete
          product={modal.product}
          onClose={() => setModal(null)}
          onConfirm={handleDelete}
          loading={actionLoading}
        />
      )}
    </div>
  )
}
