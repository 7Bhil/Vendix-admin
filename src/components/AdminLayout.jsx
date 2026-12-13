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
  ChevronUp,
  X,
  Bell,
} from 'lucide-react'
import { adminService } from '../api/adminService'
import { connectAdminSseStream } from '../utils/sseClient'
import {
  enableAdminWebPushNotifications,
  isAdminWebPushSupported,
  isIosWithoutPwa,
} from '../utils/pushNotifications'
import { applyAdminTheme, getSavedAdminThemeId } from '../utils/adminTheme'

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
  const [isNotifOpen, setIsNotifOpen] = useState(false)
  const [isModerationOpen, setIsModerationOpen] = useState(false)
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [pushStatus, setPushStatus] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  )
  const [pushBusy, setPushBusy] = useState(false)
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
    applyAdminTheme(getSavedAdminThemeId())
  }, [])

  useEffect(() => {
    setIsModerationOpen(false)
  }, [location.pathname])

  useEffect(() => {
    let active = true
    const loadUnread = () => {
      adminService
        .getSupportUnreadCount()
        .then((res) => {
          if (active) {
            setUnreadMessages(Number(res?.unreadMessages) || 0)
          }
        })
        .catch(() => {})
    }

    loadUnread()
    const closeSse = connectAdminSseStream('/admin/support/stream', {
      onEvent: (payload) => {
        loadUnread()
        window.dispatchEvent(
          new CustomEvent('vendix:admin-support-update', { detail: payload }),
        )
      },
    })

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadUnread()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('online', loadUnread)

    return () => {
      active = false
      closeSse()
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('online', loadUnread)
    }
  }, [location.pathname])

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileOpen(false)
        setIsNotifOpen(false)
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

    const handleEnablePush = async () => {
    if (pushBusy) return
    setPushBusy(true)
    try {
      const res = await enableAdminWebPushNotifications()
      if (res?.status === 'subscribed') {
        setPushStatus('granted')
      } else if (res?.status) {
        setPushStatus(res.status)
      }
    } catch {
      // Erreur silencieuse si l'utilisateur annule ou bloque
    } finally {
      setPushBusy(false)
    }
  }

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
                        {item.path === '/messages' && unreadMessages > 0 && (
                          <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                            {unreadMessages}
                          </span>
                        )}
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
              onClick={() => {
                setIsNotifOpen((prev) => !prev)
                setIsProfileOpen(false)
              }}
              aria-label="Notifications administrateur"
              aria-expanded={isNotifOpen}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-card text-ink-secondary transition hover:bg-surface-subtle hover:text-brand active:scale-95"
            >
              <Bell size={17} />
              {unreadMessages > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-xs">
                  <span className="absolute inset-0 rounded-full bg-rose-400 animate-ping opacity-60" />
                  <span className="relative">{unreadMessages}</span>
                </span>
              )}
            </button>

            {isNotifOpen && (
              <div className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-line bg-surface-card p-3 shadow-xl">
                <div className="flex items-center justify-between border-b border-line pb-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                    Notifications
                  </p>
                  {isAdminWebPushSupported() && (
                    pushStatus === 'granted' ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Hors-app actif
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleEnablePush()}
                        disabled={pushBusy}
                        className="rounded-lg bg-brand/10 px-2 py-1 text-[11px] font-bold text-brand transition hover:bg-brand/20 disabled:opacity-50"
                      >
                        {pushBusy ? 'Activation...' : 'Activer hors-app'}
                      </button>
                    )
                  )}
                </div>

                <div className="py-3">
                  <p className="text-sm font-semibold text-ink">
                    {unreadMessages > 0
                      ? `${unreadMessages} message(s) non lu(s)`
                      : 'Aucun message non lu'}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {pushStatus === 'granted'
                      ? 'Vous recevrez les alertes même lorsque l’application est fermée.'
                      : pushStatus === 'denied'
                        ? 'Notifications bloquées dans les réglages de votre navigateur.'
                        : isIosWithoutPwa()
                          ? 'Sur iOS, ajoutez Vendix à l’écran d’accueil pour activer les alertes hors-app.'
                          : 'Activez les alertes hors-app pour être prévenu même app fermée.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsNotifOpen(false)
                    navigate('/messages')
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-hover"
                >
                  <MessageSquare size={14} />
                  <span>Ouvrir les messages</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setIsProfileOpen((prev) => !prev)
                setIsNotifOpen(false)
              }}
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

      {/* Dropup mobile déployable ancré au-dessus de la barre */}
      <div
        aria-hidden={!isModerationOpen}
        className={`fixed inset-0 z-40 transition-opacity duration-200 md:hidden ${
          isModerationOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setIsModerationOpen(false)}
      >
        <div className="absolute inset-0 bg-slate-950/25 backdrop-blur-[2px]" />
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ transformOrigin: 'bottom center' }}
          className={`fixed bottom-[5.25rem] left-4 right-4 mx-auto max-w-sm rounded-3xl border border-line bg-surface-card/95 p-2 shadow-2xl shadow-slate-900/15 backdrop-blur-xl transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
            isModerationOpen
              ? 'translate-y-0 scale-100 opacity-100'
              : 'translate-y-4 scale-95 opacity-0'
          }`}
        >
          <div className="mb-1 flex items-center justify-between px-3 pt-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Modération &amp; Support
            </p>
            <button
              type="button"
              onClick={() => setIsModerationOpen(false)}
              aria-label="Fermer le menu modération"
              className="rounded-full p-1 text-ink-muted hover:bg-surface-subtle hover:text-ink"
            >
              <X size={14} />
            </button>
          </div>
          <div className="space-y-1">
            {navigationItems
              .filter((item) => ['/signalements', '/messages'].includes(item.path))
              .map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsModerationOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-bold transition ${
                        isActive
                          ? 'bg-brand/10 text-brand'
                          : 'text-ink hover:bg-surface-subtle'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            isActive
                              ? 'bg-brand text-white shadow-xs'
                              : 'bg-surface-subtle text-ink-muted'
                          }`}
                        >
                          <Icon size={16} />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                )
              })}
          </div>
        </div>
      </div>

      {/* Navigation flottante en pilule : mobile avec Liquid Tab et icône surélevée */}
      {(() => {
        const mobileTabs = [
          { id: 'dashboard', label: 'Accueil', path: '/', icon: LayoutDashboard, end: true },
          { id: 'commercants', label: 'Boutiques', path: '/commercants', icon: Store },
          { id: 'moderation', label: 'Modération', icon: Flag, isGroup: true },
          { id: 'audit', label: 'Audit', path: '/audit-logs', icon: ScrollText },
        ]
        const activeIndex = isModerationOpen
          ? 2
          : location.pathname.startsWith('/commercants')
            ? 1
            : location.pathname.startsWith('/signalements') ||
                location.pathname.startsWith('/messages')
              ? 2
              : location.pathname.startsWith('/audit-logs')
                ? 3
                : 0

        return (
          <div className="pointer-events-none fixed bottom-3 left-0 right-0 z-50 px-4 md:hidden">
            <nav
              aria-label="Navigation principale mobile"
              className="pointer-events-auto relative mx-auto grid h-16 max-w-sm grid-cols-4 items-center rounded-full border border-line bg-surface-card/95 px-2 shadow-xl shadow-slate-900/10 backdrop-blur-xl"
            >
              {/* Liquid Tab Pill */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 bottom-1.5 left-2 w-[calc((100%-1rem)/4)] rounded-full bg-brand/10 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                style={{ transform: `translateX(${activeIndex * 100}%)` }}
              />

              {mobileTabs.map((tab, idx) => {
                const Icon = tab.icon
                const isActive = activeIndex === idx

                const tabBody = (
                  <div
                    className={`flex flex-col items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isActive ? '-translate-y-2.5' : 'translate-y-0'
                    }`}
                  >
                    <div
                      className={`flex items-center justify-center rounded-full transition-all duration-300 ${
                        isActive
                          ? 'h-11 w-11 bg-brand text-white shadow-lg shadow-brand/30 ring-4 ring-white'
                          : 'h-8 w-8 text-ink-muted'
                      }`}
                    >
                      <Icon size={isActive ? 19 : 18} />
                    </div>
                    <div className="mt-0.5 flex items-center gap-0.5">
                      <span
                        className={`text-[10px] tracking-tight transition-colors ${
                          isActive ? 'font-extrabold text-brand' : 'font-medium text-ink-muted'
                        }`}
                      >
                        {tab.label}
                      </span>
                      {tab.isGroup && (
                        <ChevronUp
                          size={10}
                          className={`transition-transform duration-300 ${
                            isModerationOpen ? 'rotate-180' : 'rotate-0'
                          } ${isActive ? 'text-brand' : 'text-ink-muted'}`}
                        />
                      )}
                    </div>
                  </div>
                )

                if (tab.isGroup) {
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setIsModerationOpen((prev) => !prev)}
                      aria-expanded={isModerationOpen}
                      aria-label="Ouvrir le menu Modération"
                      className="relative z-10 flex h-full w-full items-center justify-center rounded-full active:scale-95 transition-transform"
                    >
                      {tabBody}
                    </button>
                  )
                }

                return (
                  <NavLink
                    key={tab.id}
                    to={tab.path}
                    end={tab.end}
                    onClick={() => setIsModerationOpen(false)}
                    className="relative z-10 flex h-full w-full items-center justify-center rounded-full active:scale-95 transition-transform"
                  >
                    {tabBody}
                  </NavLink>
                )
              })}
            </nav>
          </div>
        )
      })()}
    </div>
  )
}
