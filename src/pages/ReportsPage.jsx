import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Flag,
  Store,
  User,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  X,
  FileText,
} from "lucide-react";

import { adminService } from "../api/adminService";

const statusConfig = {
  pending: {
    label: "En attente",
    style: "bg-amber-50 text-amber-700 border-amber-200",
    dot: "bg-amber-500",
  },
  dismissed: {
    label: "Classé sans suite",
    style: "bg-slate-100 text-slate-700 border-slate-200",
    dot: "bg-slate-400",
  },
  warning: {
    label: "Avertissement envoyé",
    style: "bg-blue-50 text-blue-700 border-blue-200",
    dot: "bg-blue-500",
  },
  suspended: {
    label: "Boutique suspendue",
    style: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
  },
};

const QUICK_REASONS = [
  "Preuves insuffisantes après vérification",
  "Avertissement formel transmis au commerçant",
  "Non-respect répété des conditions Vendix",
];

export default function ReportsPage({ setShops, reports = [], setReports }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedReport, setSelectedReport] = useState(null);
  const [resolutionNote, setResolutionNote] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState("");

  const closeReportModal = useCallback(() => {
    if (isProcessing) return;

    setSelectedReport(null);
    setResolutionNote("");
    setActionError("");
  }, [isProcessing]);

  useEffect(() => {
    if (!selectedReport) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        closeReportModal();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [selectedReport, closeReportModal]);

  const filteredReports = reports.filter((report) => {
    const matchesSearch =
      report.shopName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.reporter.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter =
      activeFilter === "all" || report.status === activeFilter;

    return matchesSearch && matchesFilter;
  });

  const handleReportAction = async (action) => {
    if (!selectedReport || isProcessing) return;

    const reason = resolutionNote.trim();

    if (action === "suspended" && !reason) return;

    const resolution =
      reason ||
      (action === "dismissed"
        ? "Signalement classé sans suite."
        : "Un avertissement a été adressé au commerçant.");

    try {
      setIsProcessing(true);
      setActionError("");

      if (action === "suspended") {
        await adminService.suspendMerchant(selectedReport.shopId, reason);

        setShops((currentShops) =>
          currentShops.map((shop) =>
            shop.id === selectedReport.shopId
              ? {
                  ...shop,
                  status: "suspended",
                  suspensionReason: reason,
                }
              : shop,
          ),
        );
      }

      await adminService.updateReportStatus(
        selectedReport.id,
        action,
        resolution,
      );

      setReports((currentReports) =>
        currentReports.map((report) =>
          report.id === selectedReport.id
            ? { ...report, status: action, resolution }
            : report,
        ),
      );

      setSelectedReport(null);
      setResolutionNote("");
      setActionError("");
    } catch (error) {
      setActionError(error.message || "Impossible de traiter ce signalement.");
    } finally {
      setIsProcessing(false);
    }
  };

  const pendingCount = reports.filter(
    (report) => report.status === "pending",
  ).length;

  const dismissedCount = reports.filter(
    (report) => report.status === "dismissed",
  ).length;

  const warningCount = reports.filter(
    (report) => report.status === "warning",
  ).length;

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
          Gestion des signalements
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-ink-muted">
          Consultez et traitez les plaintes envoyées par les citoyens.
        </p>
      </div>

      {/* Synthèse KPI */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl border border-line bg-surface-card p-3.5 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-ink-muted truncate">
              En attente
            </p>
            <span className="hidden sm:flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <AlertTriangle size={15} />
            </span>
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-ink">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface-card p-3.5 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-ink-muted truncate">
              Classés
            </p>
            <span className="hidden sm:flex h-7 w-7 items-center justify-center rounded-lg bg-surface-subtle text-ink-secondary">
              <CheckCircle2 size={15} />
            </span>
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-ink">
            {dismissedCount}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface-card p-3.5 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-ink-muted truncate">
              Avertis
            </p>
            <span className="hidden sm:flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <ShieldAlert size={15} />
            </span>
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-ink">
            {warningCount}
          </p>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="rounded-2xl border border-line bg-surface-card p-3.5 sm:p-4 space-y-3 shadow-xs">
        <div className="relative">
          <Search
            size={17}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Rechercher une boutique, un motif..."
            className="w-full rounded-xl border border-line bg-surface-subtle/50 py-2.5 pl-10 pr-4 text-sm text-ink outline-none transition focus:border-brand focus:bg-surface-card focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
          {[
            { value: "all", label: "Tous" },
            { value: "pending", label: "En attente" },
            { value: "dismissed", label: "Classés sans suite" },
            { value: "warning", label: "Avertissements" },
            { value: "suspended", label: "Boutiques suspendues" },
          ].map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setActiveFilter(filter.value)}
              disabled={isProcessing}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                activeFilter === filter.value
                  ? "bg-brand text-white shadow-xs"
                  : "bg-surface-subtle text-ink-secondary hover:bg-line/50 hover:text-ink"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <div className="text-xs font-medium text-ink-muted">
        {filteredReports.length} signalement(s) trouvé(s)
      </div>

      {/* Liste des signalements */}
      <div className="space-y-3.5">
        {filteredReports.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface-card p-10 text-center">
            <Flag size={28} className="text-ink-muted/50" />
            <p className="mt-3 text-sm font-semibold text-ink">
              Aucun signalement trouvé
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Essayez de modifier votre recherche ou votre filtre.
            </p>
          </div>
        ) : (
          filteredReports.map((report) => {
            const status = statusConfig[report.status] || statusConfig.pending;

            return (
              <article
                key={report.id}
                className="rounded-2xl border border-line bg-surface-card p-4 sm:p-5 shadow-xs transition hover:border-brand/30"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface-subtle px-2.5 py-1 text-xs font-bold text-ink">
                        <Flag size={13} className="text-brand" />
                        <span>{report.reason}</span>
                      </span>

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${status.style}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                        {status.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                        <Store size={13} className="text-ink-muted" />
                        {report.shopName}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <User size={13} />
                        Signalé par {report.reporter}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={13} />
                        {new Date(report.submittedAt).toLocaleString("fr-FR")}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedReport(report)}
                    disabled={isProcessing}
                    className="shrink-0 rounded-xl border border-brand/30 bg-brand/5 px-4 py-2 text-xs font-bold text-brand transition hover:bg-brand hover:text-white"
                  >
                    Voir les détails
                  </button>
                </div>

                {report.description && (
                  <div className="mt-3.5 rounded-xl border-l-2 border-brand/40 bg-surface-subtle/70 px-3.5 py-2.5 text-sm leading-relaxed text-ink-secondary">
                    {report.description}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Modale de détail & décision */}
      {selectedReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
          onClick={closeReportModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-modal-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-surface-card p-5 sm:p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-muted">
                    #{selectedReport.id}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      (statusConfig[selectedReport.status] || statusConfig.pending).style
                    }`}
                  >
                    {(statusConfig[selectedReport.status] || statusConfig.pending).label}
                  </span>
                </div>

                <h2
                  id="report-modal-title"
                  className="text-lg sm:text-xl font-bold text-ink"
                >
                  {selectedReport.reason}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeReportModal}
                aria-label="Fermer"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Métadonnées structurées */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-surface-subtle/50 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                    Boutique concernée
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-ink">
                    <Store size={14} className="text-brand" />
                    {selectedReport.shopName}
                  </p>
                </div>

                <div className="rounded-xl border border-line bg-surface-subtle/50 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                    Déclarant
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <User size={14} className="text-ink-muted" />
                    {selectedReport.reporter}
                  </p>
                </div>
              </div>

              {/* Description du signalement */}
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  <FileText size={13} />
                  Description de la plainte
                </p>
                <div className="rounded-xl border border-line bg-surface-subtle/40 p-3.5 text-sm leading-relaxed text-ink">
                  {selectedReport.description || "Aucune description complémentaire."}
                </div>
              </div>

              {selectedReport.resolution && (
                <div className="rounded-xl border border-brand/20 bg-brand/5 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-brand">
                    Résolution enregistrée
                  </p>
                  <p className="mt-1 text-sm text-ink">
                    {selectedReport.resolution}
                  </p>
                </div>
              )}

              {selectedReport.status === "pending" && (
                <div className="rounded-2xl border border-line bg-surface-subtle/40 p-4 space-y-3.5">
                  <div>
                    <label
                      htmlFor="resolutionNote"
                      className="block text-sm font-bold text-ink"
                    >
                      Motif ou commentaire de traitement
                    </label>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Sélectionnez un motif rapide ou rédigez votre décision (obligatoire pour une suspension).
                    </p>
                  </div>

                  {/* Motifs rapides */}
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_REASONS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setResolutionNote(preset)}
                        className="rounded-lg border border-line bg-surface-card px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition hover:border-brand hover:text-brand"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <textarea
                    id="resolutionNote"
                    value={resolutionNote}
                    onChange={(event) => setResolutionNote(event.target.value)}
                    rows={3}
                    placeholder="Expliquez votre décision..."
                    className="w-full rounded-xl border border-line bg-surface-card p-3 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                  />

                  {actionError && (
                    <p role="alert" className="text-xs font-semibold text-rose-600">
                      {actionError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleReportAction("dismissed")}
                      disabled={isProcessing}
                      className="rounded-xl border border-line bg-surface-card px-4 py-2.5 text-xs font-bold text-ink-secondary transition hover:bg-surface-subtle"
                    >
                      {isProcessing
                        ? "Traitement en cours..."
                        : "Classer sans suite"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleReportAction("warning")}
                      disabled={isProcessing}
                      className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700"
                    >
                      {isProcessing
                        ? "Traitement en cours..."
                        : "Envoyer un avertissement"}
                    </button>

                    <button
                      type="button"
                      disabled={!resolutionNote.trim() || isProcessing}
                      onClick={() => handleReportAction("suspended")}
                      className="rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isProcessing
                        ? "Suspension en cours..."
                        : "Suspendre la boutique"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
