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

function AppContent() {
  const location = useLocation()
  const isAuth = adminService.isAuthenticated()

  const [shops, setShops] = useState([])
  const [reports, setReports] = useState([])
  const [dashboardStats, setDashboardStats] = useState({})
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

  if (isAuth && loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-canvas">
        <p className="text-sm font-medium text-ink-secondary">
          Chargement des données administrateur...
        </p>
      </div>
    )
  }

  if (isAuth && error) {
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
