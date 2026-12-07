import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  RefreshCw,
  ScrollText,
  Search,
  ShieldAlert,
  ShieldCheck,
  Flag,
  LogIn,
  LogOut,
  Clock,
} from 'lucide-react';
import { adminService } from '../api/adminService';

const ACTION_CONFIG = {
  SUSPEND_MERCHANT: {
    label: 'Suspension boutique',
    style: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: ShieldAlert,
  },
  REACTIVATE_MERCHANT: {
    label: 'Réactivation boutique',
    style: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: ShieldCheck,
  },
  REPORT_DISMISSED: {
    label: 'Signalement classé',
    style: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: Flag,
  },
  REPORT_WARNING: {
    label: 'Avertissement envoyé',
    style: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Flag,
  },
  ADMIN_LOGIN: {
    label: 'Connexion admin',
    style: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: LogIn,
  },
  ADMIN_LOGOUT: {
    label: 'Déconnexion admin',
    style: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: LogOut,
  },
};

const TARGET_LABELS = {
  SHOP: 'Boutique',
  REPORT: 'Signalement',
  ADMIN: 'Admin',
};

const DATE_RANGES = [
  { id: 'all', label: 'Toutes les dates' },
  { id: 'today', label: "Aujourd'hui" },
  { id: '7d', label: '7 derniers jours' },
  { id: '30d', label: '30 derniers jours' },
];

function formatBeninDateTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';

  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getStartDateForRange(rangeId) {
  if (rangeId === 'all') return undefined;

  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (rangeId === '7d') {
    start.setDate(start.getDate() - 6);
  } else if (rangeId === '30d') {
    start.setDate(start.getDate() - 29);
  }

  return start.toISOString();
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildAuditCsv(logs) {
  const headers = [
    'Date & Heure',
    'Administrateur',
    'Action',
    'Type Cible',
    'Cible',
    'Motif',
    'Adresse IP',
  ];

  const rows = logs.map((log) => [
    formatBeninDateTime(log.timestamp),
    log.adminName,
    log.action,
    log.targetType,
    log.targetName,
    log.reason,
    log.ipAddress || '',
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(';'))
    .join('\n');
}

export default function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [dateRange, setDateRange] = useState('all');

  useEffect(() => {
    let isCurrent = true;

    async function loadLogs() {
      setLoading(true);
      setError('');

      try {
        const data = await adminService.getAuditLogs({
          action: actionFilter !== 'ALL' ? actionFilter : undefined,
          startDate: getStartDateForRange(dateRange),
        });

        if (isCurrent) {
          setLogs(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (isCurrent) {
          setError(err.message || "Impossible de charger le journal d'audit.");
        }
      } finally {
        if (isCurrent) {
          setLoading(false);
        }
      }
    }

    loadLogs();
    return () => {
      isCurrent = false;
    };
  }, [actionFilter, dateRange, reloadKey]);

  const filteredLogs = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return logs;

    return logs.filter(
      (log) =>
        log.targetName?.toLowerCase().includes(query) ||
        log.adminName?.toLowerCase().includes(query) ||
        log.reason?.toLowerCase().includes(query),
    );
  }, [logs, searchTerm]);

  const summary = useMemo(() => {
    const suspensions = filteredLogs.filter(
      (l) => l.action === 'SUSPEND_MERCHANT',
    ).length;
    const warnings = filteredLogs.filter(
      (l) => l.action === 'REPORT_WARNING',
    ).length;
    return { total: filteredLogs.length, suspensions, warnings };
  }, [filteredLogs]);

  const handleExportCsv = () => {
    const csvContent = buildAuditCsv(filteredLogs);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.setAttribute('download', `audit-logs-${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
            Journal d&apos;audit
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            Historique chronologique et traçabilité des actions Super-Admin.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={loading || filteredLogs.length === 0}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download size={15} aria-hidden="true" />
          Exporter CSV
        </button>
      </div>

      {/* Synthèse rapide */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl border border-line bg-surface-card p-3.5 sm:p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted truncate">
            Événements
          </p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold text-ink">
            {summary.total}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-surface-card p-3.5 sm:p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted truncate">
            Suspensions
          </p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold text-rose-600">
            {summary.suspensions}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-surface-card p-3.5 sm:p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted truncate">
            Avertissements
          </p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold text-amber-600">
            {summary.warnings}
          </p>
        </div>
      </div>

      {/* Filtres */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-line bg-surface-card p-3.5 sm:p-4 shadow-xs md:grid-cols-3">
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Rechercher par boutique ou modérateur"
            placeholder="Boutique, modérateur ou motif..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-line bg-surface-subtle/50 py-2.5 pl-9 pr-3 text-sm text-ink transition focus:border-brand focus:bg-surface-card focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <select
          aria-label="Filtrer par type d'action"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-xl border border-line bg-surface-subtle/50 px-3 py-2.5 text-sm text-ink transition focus:border-brand focus:bg-surface-card focus:outline-none focus:ring-2 focus:ring-brand/15"
        >
          <option value="ALL">Toutes les actions</option>
          {Object.entries(ACTION_CONFIG).map(([key, cfg]) => (
            <option key={key} value={key}>
              {cfg.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrer par période"
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="rounded-xl border border-line bg-surface-subtle/50 px-3 py-2.5 text-sm text-ink transition focus:border-brand focus:bg-surface-card focus:outline-none focus:ring-2 focus:ring-brand/15"
        >
          {DATE_RANGES.map((range) => (
            <option key={range.id} value={range.id}>
              {range.label}
            </option>
          ))}
        </select>
      </div>

      {/* État erreur */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm font-medium text-rose-800">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((prev) => prev + 1)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Réessayer
          </button>
        </div>
      )}

      {/* État chargement */}
      {loading && (
        <div
          role="status"
          aria-label="Chargement du journal d'audit"
          className="space-y-3 rounded-2xl border border-line bg-surface-card p-5"
        >
          <div className="h-5 w-44 animate-pulse rounded-lg bg-surface-subtle" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-surface-subtle" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-surface-subtle" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-surface-subtle" />
          <span className="sr-only">Chargement du journal d&apos;audit...</span>
        </div>
      )}

      {/* État nominal / vide */}
      {!loading && !error && (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface-card shadow-xs">
          {filteredLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <ScrollText size={32} className="text-ink-muted/40" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-ink">
                Aucun événement d&apos;audit trouvé
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Modifiez vos filtres ou exécutez une action d&apos;administration.
              </p>
            </div>
          ) : (
            <>
              {/* Cartes : smartphone */}
              <div className="divide-y divide-line md:hidden">
                {filteredLogs.map((log) => {
                  const badge = ACTION_CONFIG[log.action] || {
                    label: log.action,
                    style: 'bg-slate-100 text-slate-700 border-slate-200',
                    icon: ScrollText,
                  };
                  const ActionIcon = badge.icon;

                  return (
                    <article key={log.id} className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.style}`}
                        >
                          <ActionIcon size={12} />
                          {badge.label}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted">
                          <Clock size={11} />
                          {formatBeninDateTime(log.timestamp)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-ink">
                          {log.targetName}
                        </span>
                        <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                          {TARGET_LABELS[log.targetType] || log.targetType}
                        </span>
                      </div>

                      <p className="rounded-lg bg-surface-subtle/60 px-3 py-2 text-xs leading-relaxed text-ink-secondary">
                        {log.reason}
                      </p>

                      <p className="text-[11px] font-medium text-ink-muted">
                        Par <span className="font-semibold text-ink">{log.adminName}</span>
                      </p>
                    </article>
                  );
                })}
              </div>

              {/* Tableau : ordinateur */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead className="border-b border-line bg-surface-subtle/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    <tr>
                      <th scope="col" className="px-4 py-3.5">Date &amp; Heure</th>
                      <th scope="col" className="px-4 py-3.5">Administrateur</th>
                      <th scope="col" className="px-4 py-3.5">Action</th>
                      <th scope="col" className="px-4 py-3.5">Cible</th>
                      <th scope="col" className="px-4 py-3.5">Motif &amp; Justification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredLogs.map((log) => {
                      const badge = ACTION_CONFIG[log.action] || {
                        label: log.action,
                        style: 'bg-slate-100 text-slate-700 border-slate-200',
                        icon: ScrollText,
                      };
                      const ActionIcon = badge.icon;
                      const initials = (log.adminName || 'SA')
                        .split(/\s+/)
                        .map((p) => p[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase();

                      return (
                        <tr key={log.id} className="transition hover:bg-surface-subtle/40">
                          <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-ink-muted">
                            {formatBeninDateTime(log.timestamp)}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-[11px] font-bold text-brand">
                                {initials}
                              </span>
                              <span className="font-semibold text-ink">
                                {log.adminName}
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${badge.style}`}
                            >
                              <ActionIcon size={13} />
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="font-semibold text-ink">
                              {log.targetName}
                            </span>
                            <span className="ml-2 rounded-md bg-surface-subtle px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                              {TARGET_LABELS[log.targetType] || log.targetType}
                            </span>
                          </td>
                          <td className="max-w-md px-4 py-3.5 text-xs leading-relaxed text-ink-secondary">
                            {log.reason}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
