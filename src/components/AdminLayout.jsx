import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Store,
  Flag,
  ScrollText,
  ShieldCheck,
  LogOut,
  Clock,
  MessageSquare,
  Phone,
} from 'lucide-react'
import { adminService } from '../api/adminService'

const navigationItems = [
  {
    label: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
    end: true,
    subtitle: 'Indicateurs clés et activité de la plateforme',
  },
  {
    label: 'Commerçants',
    path: '/commercants',
    icon: Store,
    subtitle: 'Gestion des boutiques et statuts opérationnels',
  },
  {
    label: 'Signalements',
    shortLabel: 'Plaintes',
    path: '/signalements',
    icon: Flag,
    subtitle: 'Modération et traitement des litiges clients',
  },
  {
    label: 'Messages',
    shortLabel: 'Messages',
    path: '/messages',
    icon: MessageSquare,
    subtitle: 'Échanges directs et assistance aux commerçants',
  },
  {
    label: "Journal d'audit",
    shortLabel: 'Audit',
    path: '/audit-logs',
    icon: ScrollText,
    subtitle: 'Traçabilité complète des actions administratives',
  },
]

export default function AdminLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const profileRef = useRef(null)

  const adminProfile = adminService.getAdminProfile()
  const adminInitials = (adminProfile.name || 'SA')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const lastLogin = (() => {
    try {
      const rawDate = adminProfile.lastLogin || localStorage.getItem('vendix_admin_last_login')
      if (rawDate) {
        const parsed = new Date(rawDate)
        if (!Number.isNaN(parsed.getTime())) {
          return new Intl.DateTimeFormat('fr-FR', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }).format(parsed)
        }
        return rawDate
      }
      const now = new Intl.DateTimeFormat('fr-FR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date())
      localStorage.setItem('vendix_admin_last_login', now)
      return now
    } catch {
      return 'Aujourd’hui'
    }
  })()

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const currentNav =
    navigationItems.find((item) =>
      item.end
        ? location.pathname === item.path
        : location.pathname.startsWith(item.path),
    ) || navigationItems[0]

  const handleLogout = () => {
    adminService.logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-surface-canvas text-ink md:flex">
      {/* Barre latérale : ordinateur */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar-bg text-white md:flex md:min-h-screen">
        <div className="flex items-center gap-3 border-b border-sidebar-border/80 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white shadow-sm">
            <ShieldCheck size={20} strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold tracking-tight text-white">
              VENDIX
            </h1>
            <p className="truncate text-[11px] font-medium text-slate-400">
              Console Super-Admin
            </p>
          </div>
        </div>

        <nav aria-label="Navigation principale" className="flex-1 px-3 py-5">
          <p className="mb-2.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Supervision
          </p>

          <ul className="space-y-1">
            {navigationItems.map((item) => {
              const Icon = item.icon

              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    end={item.end}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-sidebar-surface text-white'
                          : 'text-slate-400 hover:bg-sidebar-surface/60 hover:text-slate-100'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-brand"
                          />
                        )}
                        <Icon
                          size={18}
                          strokeWidth={isActive ? 2.2 : 1.8}
                          className={
                            isActive
                              ? 'text-teal-400'
                              : 'text-slate-400 group-hover:text-slate-200'
                          }
                        />
                        <span>{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="border-t border-sidebar-border/80 p-3">
          <div className="mb-2 rounded-lg bg-sidebar-surface/70 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-xs font-semibold text-slate-200">
                Super-Admin
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Session authentifiée
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-sidebar-surface hover:text-white"
          >
            <LogOut size={15} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Zone principale */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface-card/95 px-3.5 backdrop-blur-md md:h-16 md:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand text-white shadow-xs md:hidden">
              <ShieldCheck size={17} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">
                {currentNav.label}
              </p>
              <p className="hidden truncate text-xs text-ink-muted sm:block">
                {currentNav.subtitle}
              </p>
            </div>
          </div>

          <div ref={profileRef} className="relative flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setIsProfileOpen((prev) => !prev)}
              aria-expanded={isProfileOpen}
              aria-label="Profil administrateur"
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-surface-card px-2.5 text-xs font-bold text-ink transition hover:bg-surface-subtle active:scale-95"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand text-[11px] font-black text-white">
                {adminInitials}
              </span>
              <span className="hidden sm:inline">{adminProfile.name || 'Super-Admin'}</span>
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-line bg-surface-card p-2 shadow-xl">
                <div className="border-b border-line px-3 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-xs font-black text-white">
                      {adminInitials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">
                        {adminProfile.name || 'Super-Admin'}
                      </p>
                      <p className="truncate text-xs text-ink-muted">
                        Rôle : {adminProfile.role || 'ADMIN'}
                      </p>
                    </div>
                  </div>
                  {adminProfile.phone && (
                    <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                      <Phone size={12} className="text-ink-muted" />
                      <span>{adminProfile.phone}</span>
                    </p>
                  )}
                  <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-surface-subtle px-2.5 py-1.5 text-[11px] font-medium text-ink-secondary">
                    <Clock size={12} className="shrink-0 text-brand" />
                    <span>Dernière connexion : {lastLogin}</span>
                  </p>
                </div>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false)
                      navigate('/profil')
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-ink transition hover:bg-surface-subtle"
                  >
                    <ShieldCheck size={15} className="text-brand" />
                    <span>Voir mon profil</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                  >
                    <LogOut size={15} />
                    <span>Se déconnecter</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-3.5 pb-24 sm:p-5 md:p-8">
          <Outlet />
        </main>
      </div>

      {/* Navigation flottante : mobile (Floating Pill Nav identique au client) */}
      <div className="pointer-events-none fixed bottom-3 left-0 right-0 z-50 px-3 md:hidden">
        <nav
          aria-label="Navigation principale mobile"
          className="pointer-events-auto mx-auto flex h-16 max-w-md items-center justify-around rounded-2xl border border-line bg-surface-card/95 px-2 shadow-xl shadow-slate-900/10 backdrop-blur-xl"
        >
          {navigationItems.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center transition-all duration-300 ${
                    isActive ? '-translate-y-1.5 scale-105' : 'text-ink-muted hover:text-ink'
                  } active:scale-95`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`flex items-center justify-center rounded-2xl transition-all duration-300 ${
                        isActive
                          ? 'h-11 w-11 bg-brand text-white shadow-lg shadow-slate-900/20 ring-4 ring-slate-100'
                          : 'h-9 w-9 text-ink-muted'
                      }`}
                    >
                      <Icon size={isActive ? 20 : 18} strokeWidth={isActive ? 2.3 : 1.8} />
                    </div>
                    <span
                      className={`mt-0.5 text-[10px] tracking-tight ${
                        isActive ? 'font-black text-brand' : 'font-medium text-ink-muted'
                      }`}
                    >
                      {item.shortLabel || item.label}
                    </span>
                    {isActive && (
                      <span className="absolute -bottom-1 h-1 w-3 rounded-full bg-brand" />
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
