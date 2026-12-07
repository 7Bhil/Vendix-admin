import { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { adminService } from '../api/adminService';

export default function TrafficChartCard({ shops = [] }) {
  const [days, setDays] = useState(14);
  const [selectedShopId, setSelectedShopId] = useState('ALL');
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminService
      .getTraffic(days, selectedShopId)
      .then((res) => {
        if (active) {
          setSeries(Array.isArray(res?.series) ? res.series : []);
        }
      })
      .catch(() => {
        if (active) setSeries([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days, selectedShopId]);

  const maxViews = Math.max(1, ...series.map((p) => p.views));
  const totalPeriodViews = series.reduce((sum, p) => sum + p.views, 0);

  return (
    <div className="rounded-2xl border border-line bg-surface-card p-5 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-brand" />
            <h2 className="text-sm font-bold text-ink">Évolution du trafic</h2>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            {totalPeriodViews.toLocaleString('fr-FR')} visite(s) sur les {days} derniers jours
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrer le trafic par boutique"
            value={selectedShopId}
            onChange={(e) => setSelectedShopId(e.target.value)}
            className="rounded-xl border border-line bg-surface-subtle/60 px-3 py-1.5 text-xs font-semibold text-ink outline-none focus:border-brand"
          >
            <option value="ALL">Toutes les boutiques</option>
            {shops.map((shop) => (
              <option key={shop.id} value={shop.id}>
                {shop.name}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border border-line bg-surface-subtle p-0.5">
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  days === d
                    ? 'bg-brand text-white shadow-2xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {d}j
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5">
        {loading && series.length === 0 ? (
          <div className="h-36 animate-pulse rounded-xl bg-surface-subtle" />
        ) : series.length === 0 ? (
          <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-line text-xs text-ink-muted">
            Aucune donnée de trafic sur cette période.
          </div>
        ) : (
          <div className="flex h-36 items-end gap-1 pt-4">
            {series.map((point) => {
              const heightPct = Math.max(4, Math.round((point.views / maxViews) * 100));
              const shortDate = point.date.slice(5).split('-').reverse().join('/');
              return (
                <div
                  key={point.date}
                  className="group relative flex flex-1 flex-col items-center justify-end h-full"
                  title={`${shortDate} : ${point.views} visite(s)`}
                >
                  <div
                    className="w-full max-w-[26px] rounded-t-md bg-brand/80 transition-all group-hover:bg-brand"
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              );
            })}
          </div>
        )}
        {series.length > 0 && (
          <div className="mt-2 flex justify-between text-[10px] font-mono text-ink-muted">
            <span>{series[0]?.date.slice(5).split('-').reverse().join('/')}</span>
            <span>{series[series.length - 1]?.date.slice(5).split('-').reverse().join('/')}</span>
          </div>
        )}
      </div>
    </div>
  );
}
