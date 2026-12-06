import { Component, useCallback, useEffect, useState } from 'react'
import { BrowserRouter, useLocation } from 'react-router-dom'

import AppRoutes from './routes/AppRoutes'
import { adminService } from './api/adminService'

class AdminErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface-canvas px-4 text-center">
          <h1 className="text-lg font-bold text-ink">
            Une erreur d&apos;affichage est survenue
          </h1>
          <p className="max-w-md text-xs text-red-600">
            {this.state.error?.message || 'Erreur inattendue.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="admin-btn-primary"
          >
            Recharger la page
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

const ADMIN_CACHE_KEY = 'vendix_admin_cache_v1'

function readAdminCache() {
  try {
    const raw = sessionStorage.getItem(ADMIN_CACHE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function writeAdminCache(payload) {
  try {
    sessionStorage.setItem(ADMIN_CACHE_KEY, JSON.stringify(payload))
  } catch {
    // Ignoré si le stockage est indisponible
  }
}

function AppContent() {
  const location = useLocation()
  const isAuth = adminService.isAuthenticated()
  const initialCache = isAuth ? readAdminCache() : null

  const [shops, setShops] = useState(() => initialCache?.shops ?? [])
  const [reports, setReports] = useState(() => initialCache?.reports ?? [])
  const [dashboardStats, setDashboardStats] = useState(
    () => initialCache?.dashboardStats ?? {},
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)

  const loadAdminData = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const [merchantsData, reportsData, statsData] = await Promise.all([
        adminService.getMerchants(),
        adminService.getReports(),
        adminService.getDashboardStats(),
      ])

      setShops(merchantsData)
      setReports(reportsData)
      setDashboardStats(statsData)
      setLoaded(true)
      writeAdminCache({
        shops: merchantsData,
        reports: reportsData,
        dashboardStats: statsData,
      })
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        setLoaded(false)
        setError('')
        return
      }
      setError(
        err.message || 'Impossible de charger les données administrateur.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isAuth || loaded) return
    void loadAdminData()
  }, [isAuth, loaded, location.pathname, loadAdminData])

  if (isAuth && error && !loaded && shops.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface-canvas px-4 text-center">
        <p className="text-sm font-medium text-red-600">{error}</p>
        <button
          type="button"
          onClick={() => void loadAdminData()}
          className="admin-btn-primary"
        >
          Réessayer
        </button>
      </div>
    )
  }

  return (
    <AppRoutes
      shops={shops}
      setShops={setShops}
      reports={reports}
      setReports={setReports}
      dashboardStats={dashboardStats}
      loading={loading}
    />
  )
}

export default function App() {
  return (
    <AdminErrorBoundary>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AdminErrorBoundary>
  )
}
