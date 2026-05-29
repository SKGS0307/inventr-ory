import { useState } from 'react'
import Dashboard from './components/Dashboard'
import ProductManagement from './components/ProductManagement'
import CustomerManagement from './components/CustomerManagement'
import OrderManagement from './components/OrderManagement'
import { useToast, ToastContainer } from './components/Toast'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊', section: 'Overview' },
  { id: 'products', label: 'Products', icon: '📦', section: 'Management' },
  { id: 'customers', label: 'Customers', icon: '👥', section: 'Management' },
  { id: 'orders', label: 'Orders', icon: '🛒', section: 'Management' },
]

const PAGE_TITLES = {
  dashboard: { title: 'Dashboard', subtitle: 'Overview of your business metrics' },
  products:  { title: 'Products',  subtitle: 'Manage your product catalog and inventory' },
  customers: { title: 'Customers', subtitle: 'Manage your customer database' },
  orders:    { title: 'Orders',    subtitle: 'Create and track customer orders' },
}

export default function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { toasts, toast } = useToast()

  const renderPage = () => {
    const props = { toast }
    switch (activePage) {
      case 'dashboard': return <Dashboard {...props} />
      case 'products':  return <ProductManagement {...props} />
      case 'customers': return <CustomerManagement {...props} />
      case 'orders':    return <OrderManagement {...props} />
      default:          return <Dashboard {...props} />
    }
  }

  const navigate = (id) => {
    setActivePage(id)
    setSidebarOpen(false)
  }

  // Group nav items by section
  const sections = [...new Set(NAV_ITEMS.map((i) => i.section))]

  const pageInfo = PAGE_TITLES[activePage]

  return (
    <div className="app-layout">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 99 }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">📦</div>
          <div>
            <div className="sidebar-logo-text">InventoryPro</div>
            <div className="sidebar-logo-sub">Management System</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {sections.map((section) => (
            <div key={section}>
              <div className="sidebar-section-label">{section}</div>
              {NAV_ITEMS.filter((i) => i.section === section).map((item) => (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  className={`sidebar-nav-item ${activePage === item.id ? 'active' : ''}`}
                  onClick={() => navigate(item.id)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-text">InventoryPro v1.0.0</div>
          <div className="sidebar-footer-text">© 2025 All rights reserved</div>
        </div>
      </aside>

      {/* Main content */}
      <div className="main-content">
        <header className="topbar">
          {/* Mobile hamburger */}
          <button
            id="sidebar-toggle"
            className="btn btn-ghost"
            style={{ display: 'none', '@media (max-width: 768px)': { display: 'flex' } }}
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            ☰
          </button>
          <div>
            <div className="topbar-title">{pageInfo.title}</div>
            <div className="topbar-subtitle">{pageInfo.subtitle}</div>
          </div>
          <div className="topbar-actions">
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--color-primary-container), var(--color-primary))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontWeight: 700, fontSize: 14
            }}>
              A
            </div>
          </div>
        </header>

        <main className="page-content">
          {renderPage()}
        </main>
      </div>

      <ToastContainer toasts={toasts} />
    </div>
  )
}
