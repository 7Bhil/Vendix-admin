import { useEffect, useState } from 'react';
import { ShieldCheck, Phone, Clock, LogOut, History } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../api/adminService';
import {
  ADMIN_THEME_PRESETS,
  applyAdminTheme,
  getSavedAdminThemeId,
} from '../utils/adminTheme';

function formatDateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const profile = adminService.getAdminProfile();
  const [loginHistory, setLoginHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [themeId, setThemeId] = useState(() => getSavedAdminThemeId());

  useEffect(() => {
    let active = true;
    adminService
      .getAuditLogs({ action: 'ADMIN_LOGIN' })
      .then((logs) => {
        if (active) {
          setLoginHistory(Array.isArray(logs) ? logs.slice(0, 10) : []);
        }
      })
      .catch(() => {
        if (active) setLoginHistory([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const initials = (profile.name || 'SA')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    adminService.logout();
    navigate('/login', { replace: true });
  };

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
          Profil administrateur
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-ink-muted">
          Informations de votre compte Super-Admin et historique des connexions.
        </p>
      </div>

      {/* Carte identité */}
      <div className="rounded-2xl border border-line bg-surface-card p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-lg font-black text-white shadow-sm">
              {initials}
            </div>
            <div>
              <h2 className="text-lg font-bold text-ink">
                {profile.name || 'Super-Admin'}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand">
                  <ShieldCheck size={12} />
                  {profile.role || 'ADMIN'}
                </span>
                {profile.phone && (
                  <span className="inline-flex items-center gap-1 text-xs text-ink-secondary">
                    <Phone size={12} className="text-ink-muted" />
                    {profile.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
          >
            <LogOut size={14} />
            Se déconnecter
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2">
          <div className="rounded-xl bg-surface-subtle/60 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Dernière connexion
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-ink">
              <Clock size={14} className="text-brand" />
              {profile.lastLogin ? formatDateTime(profile.lastLogin) : 'Session active'}
            </p>
          </div>
          <div className="rounded-xl bg-surface-subtle/60 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Statut de session
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm font-bold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Authentifié (JWT actif)
            </p>
          </div>
        </div>
      </div>

      {/* Personnalisation de la couleur Admin */}
      <div className="rounded-2xl border border-line bg-surface-card p-5 shadow-xs">
        <h3 className="text-sm font-bold text-ink">Couleur de la console</h3>
        <p className="mt-0.5 text-xs text-ink-muted">
          Personnalisez la couleur principale de votre espace administrateur.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          {ADMIN_THEME_PRESETS.map((preset) => {
            const active = themeId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setThemeId(applyAdminTheme(preset.id))}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-brand bg-brand/10 text-brand'
                    : 'border-line bg-surface-card text-ink-secondary hover:bg-surface-subtle'
                }`}
              >
                <span className={`h-3.5 w-3.5 rounded-full ${preset.swatchClass}`} />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Historique des connexions */}
      <div className="rounded-2xl border border-line bg-surface-card p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <History size={16} className="text-brand" />
          <h3 className="text-sm font-bold text-ink">Dernières connexions</h3>
        </div>

        {loading ? (
          <div className="mt-4 space-y-2">
            <div className="h-10 animate-pulse rounded-xl bg-surface-subtle" />
            <div className="h-10 animate-pulse rounded-xl bg-surface-subtle" />
          </div>
        ) : loginHistory.length === 0 ? (
          <p className="mt-3 text-xs text-ink-muted">
            Aucun événement de connexion enregistré dans le journal d&apos;audit.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {loginHistory.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <span className="font-semibold text-ink">{item.adminName}</span>
                <span className="font-mono text-ink-muted">
                  {formatDateTime(item.timestamp)}
                  {item.ipAddress ? ` · ${item.ipAddress}` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
