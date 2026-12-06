import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Store,
  Flag,
  ScrollText,
  ShieldCheck,
  LogOut,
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
    path: '/signalements',
    icon: Flag,
    subtitle: 'Modération et traitement des litiges clients',
  },
  {
    label: "Journal d'audit",
    path: '/audit-logs',
    icon: ScrollText,
    subtitle: 'Traçabilité complète des actions administratives',
  },
]

export default function AdminLayout() {
  const location = useLocation()
  const navigate = useNavigate()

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

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-secondary">
              <ShieldCheck size={14} className="text-brand" />
              Super-Admin
            </span>

            <button
              type="button"
              onClick={handleLogout}
              title="Se déconnecter"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-card text-ink-secondary transition hover:bg-rose-50 hover:text-rose-600 active:scale-95 md:hidden"
              aria-label="Déconnexion"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-3.5 pb-24 sm:p-5 md:p-8">
          <Outlet />
        </main>
      </div>

      {/* Navigation fixe : mobile (barre basse moderne) */}
      <nav
        aria-label="Navigation principale mobile"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface-card/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-lg shadow-[0_-4px_20px_-4px_rgba(15,23,42,0.08)] md:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          {navigationItems.map((item) => {
            const Icon = item.icon

            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition-all active:scale-95 ${
                      isActive
                        ? 'bg-brand-soft text-brand'
                        : 'text-ink-muted hover:text-ink'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        size={19}
                        strokeWidth={isActive ? 2.3 : 1.8}
                      />
                      <span
                        className={`truncate max-w-full text-[10px] leading-tight ${
                          isActive ? 'font-bold' : 'font-medium'
                        }`}
                      >
                        {item.label}
                      </span>
                    </>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
