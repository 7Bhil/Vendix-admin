import {
  Store,
  CircleDollarSign,
  Flag,
  Activity,
  Eye,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react'
import TrafficChartCard from '../components/TrafficChartCard'

const formatCurrency = (amount) =>
  new Intl.NumberFormat('fr-FR').format(amount) + ' FCFA'

const formatDate = (date) => {
  if (!date) return '-'
  const parsed = new Date(date)
  if (isNaN(parsed.getTime())) return '-'
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed)
}

const reportStatus = {
  pending: {
    label: 'En attente',
    icon: Clock3,
    style: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  dismissed: {
    label: 'Classé',
    icon: CheckCircle2,
    style: 'border-line bg-surface-subtle text-ink-secondary',
  },
  warning: {
    label: 'Avertissement',
    icon: AlertTriangle,
    style: 'border-blue-200 bg-blue-50 text-blue-700',
  },
  suspended: {
    label: 'Suspendu',
    icon: XCircle,
    style: 'border-rose-200 bg-rose-50 text-rose-700',
  },
}

function DashboardPage({ shops = [], reports = [], dashboardStats = {} }) {
  const totalShops = shops.length

  const activeShops = shops.filter(
    (shop) => shop.status === 'active',
  ).length

  const suspendedShops = shops.filter(
    (shop) => shop.status === 'suspended',
  ).length

  const pendingReports = reports.filter(
    (report) => report.status === 'pending',
  ).length

  const activePct = totalShops ? Math.round((activeShops / totalShops) * 100) : 0
  const suspendedPct = totalShops
    ? Math.round((suspendedShops / totalShops) * 100)
    : 0

  const recentReports = [...reports]
    .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))
    .slice(0, 4)

  const totalShopViews =
    dashboardStats?.totalShopViews ??
    shops.reduce((sum, shop) => sum + Number(shop.viewsCount ?? 0), 0)

  const totalProductViews =
    dashboardStats?.totalProductViews ??
    shops.reduce((sum, shop) => sum + Number(shop.productViewsCount ?? 0), 0)

  const stats = [
    {
      label: 'Boutiques enregistrées',
      value: totalShops,
      description: 'Nombre total de boutiques',
      icon: Store,
      iconStyle: 'bg-brand-soft text-brand',
    },
    {
      label: 'Boutiques actives',
      value: activeShops,
      description: `${suspendedShops} boutiques suspendues`,
      icon: Activity,
      iconStyle: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Consultations boutiques',
      value: new Intl.NumberFormat('fr-FR').format(totalShopViews),
      description: `${new Intl.NumberFormat('fr-FR').format(totalProductViews)} vues sur les articles`,
      icon: Eye,
      iconStyle: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'Volume des transactions',
      value: formatCurrency(
        dashboardStats?.transactionVolumeXof ??
          dashboardStats?.totalVolumeFCFA ??
          0,
      ),
      description: 'Volume global enregistré',
      icon: CircleDollarSign,
      iconStyle: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'Signalements en attente',
      value: pendingReports,
      description: 'Demandent une vérification',
      icon: Flag,
      iconStyle: 'bg-amber-50 text-amber-700',
    },
  ]

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div className="flex flex-col gap-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">
          Vue générale
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Tableau de bord
        </h1>
        <p className="text-sm text-ink-secondary">
          Suivez les indicateurs essentiels de la plateforme Vendix.
        </p>
      </div>

      {/* Cartes statistiques */}
      <section
        aria-label="Indicateurs de la plateforme"
        className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-5"
      >
        {stats.map((stat, idx) => {
          const Icon = stat.icon

          return (
            <article
              key={stat.label}
              className={`admin-card p-3.5 sm:p-5 hover:shadow-card-hover ${
                idx === stats.length - 1 ? 'col-span-2 xl:col-span-1' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2 sm:gap-3">
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  {stat.label}
                </p>

                <div
                  className={`flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg ${stat.iconStyle}`}
                >
                  <Icon size={17} strokeWidth={2} />
                </div>
              </div>

              <p className="mt-3 sm:mt-4 text-lg sm:text-2xl font-bold tracking-tight text-ink tabular-nums truncate">
                {stat.value}
              </p>

              <p className="mt-1.5 text-xs text-ink-muted">
                {stat.description}
              </p>
            </article>
          )
        })}
      </section>

      {/* Répartition des boutiques et signalements */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <article className="admin-card p-6 lg:col-span-1">
          <h2 className="text-base font-semibold text-ink">
            État des boutiques
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Répartition selon leur statut
          </p>

          <div className="mt-6 space-y-5">
            <div>
              <div className="mb-2 flex items-baseline justify-between text-sm">
                <span className="font-medium text-ink-secondary">Actives</span>
                <span className="font-semibold text-ink tabular-nums">
                  {activeShops}{' '}
                  <span className="text-xs font-normal text-ink-muted">
                    ({activePct}%)
                  </span>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-subtle">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${activePct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-baseline justify-between text-sm">
                <span className="font-medium text-ink-secondary">
                  Suspendues
                </span>
                <span className="font-semibold text-ink tabular-nums">
                  {suspendedShops}{' '}
                  <span className="text-xs font-normal text-ink-muted">
                    ({suspendedPct}%)
                  </span>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-subtle">
                <div
                  className="h-full rounded-full bg-rose-500 transition-all duration-300"
                  style={{ width: `${suspendedPct}%` }}
                />
              </div>
            </div>
          </div>
        </article>

        <article className="admin-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Signalements récents
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Dernières réclamations reçues
              </p>
            </div>

            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 tabular-nums">
              {pendingReports} en attente
            </span>
          </div>

          {recentReports.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-lg border border-dashed border-line py-10 text-center">
              <CheckCircle2 size={24} className="text-emerald-600" />
              <p className="mt-2 text-sm font-medium text-ink">
                Aucun signalement récent
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Toutes les boutiques respectent actuellement les règles.
              </p>
            </div>
          ) : (
            <div className="mt-5 divide-y divide-line">
              {recentReports.map((report) => {
                const status = reportStatus[report.status]
                const StatusIcon = status?.icon || XCircle

                return (
                  <div
                    key={report.id}
                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {report.reason}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        {report.shopName} · {report.reporter}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                        {formatDate(report.submittedAt)}
                      </p>
                    </div>

                    <span
                      className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${status?.style || 'border-line bg-surface-subtle text-ink-secondary'}`}
                    >
                      <StatusIcon size={13} />
                      {status?.label || 'Inconnu'}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </article>
      </section>

      <TrafficChartCard shops={shops} />
    </div>
  )
}

export default DashboardPage
