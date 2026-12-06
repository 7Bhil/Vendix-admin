import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";

import { adminService } from "../api/adminService";

const statusConfig = {
  pending: {
    label: "En attente",
    style: "bg-amber-50 text-amber-700",
  },
  dismissed: {
    label: "Classé sans suite",
    style: "bg-slate-100 text-slate-700",
  },
  warning: {
    label: "Avertissement envoyé",
    style: "bg-blue-50 text-blue-700",
  },
  suspended: {
    label: "Boutique suspendue",
    style: "bg-rose-50 text-rose-700",
  },
};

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
    <section className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Gestion des signalements
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          Consultez et traitez les plaintes envoyées par les citoyens.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-5">
          <p className="text-[11px] sm:text-sm text-slate-500 truncate">En attente</p>
          <p className="mt-1 sm:mt-2 text-lg sm:text-2xl font-bold text-slate-900">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-5">
          <p className="text-[11px] sm:text-sm text-slate-500 truncate">Classés</p>
          <p className="mt-1 sm:mt-2 text-lg sm:text-2xl font-bold text-slate-900">
            {dismissedCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-5">
          <p className="text-[11px] sm:text-sm text-slate-500 truncate">Avertis</p>
          <p className="mt-1 sm:mt-2 text-lg sm:text-2xl font-bold text-slate-900">
            {warningCount}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-5 space-y-3 sm:space-y-4">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Rechercher une boutique, un motif..."
            className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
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
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                activeFilter === filter.value
                  ? "bg-teal-700 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <div className="text-sm text-slate-500">
        {filteredReports.length} signalement(s) trouvé(s)
      </div>

      <div className="space-y-4">
        {filteredReports.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-medium text-slate-700">
              Aucun signalement trouvé
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Essayez de modifier votre recherche ou votre filtre.
            </p>
          </div>
        ) : (
          filteredReports.map((report) => {
            const status = statusConfig[report.status];

            return (
              <article
                key={report.id}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-slate-900">
                        {report.reason}
                      </h2>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${status.style}`}
                      >
                        {status.label}
                      </span>
                    </div>

                    <p className="text-sm text-slate-600">
                      Boutique : <strong>{report.shopName}</strong>
                    </p>

                    <p className="text-sm text-slate-500">
                      Signalé par {report.reporter}
                    </p>

                    <p className="text-sm text-slate-500">
                      Date :{" "}
                      {new Date(report.submittedAt).toLocaleString("fr-FR")}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedReport(report)}
                    disabled={isProcessing}
                    className="rounded-lg border border-teal-700 px-4 py-2 text-sm font-medium text-teal-700 transition hover:bg-teal-50"
                  >
                    Voir les détails
                  </button>
                </div>

                <p className="mt-4 text-sm leading-6 text-slate-600">
                  {report.description}
                </p>
              </article>
            );
          })
        )}
      </div>

      {selectedReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={closeReportModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-modal-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">
                  Signalement #{selectedReport.id}
                </p>

                <h2
                  id="report-modal-title"
                  className="mt-1 text-xl font-bold text-slate-900"
                >
                  {selectedReport.reason}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeReportModal}
                aria-label="Fermer"
                className="rounded-lg px-3 py-1 text-xl text-slate-500 hover:bg-slate-100"
              >
                &times;
              </button>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <p className="text-xs font-medium uppercase text-slate-400">
                  Boutique concernée
                </p>
                <p className="mt-1 font-medium text-slate-800">
                  {selectedReport.shopName}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase text-slate-400">
                  Déclarant
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  {selectedReport.reporter}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase text-slate-400">
                  Description
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-700">
                  {selectedReport.description}
                </p>
              </div>

              {selectedReport.resolution && (
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium uppercase text-slate-400">
                    Résolution
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {selectedReport.resolution}
                  </p>
                </div>
              )}

              {selectedReport.status === "pending" && (
                <div className="border-t border-slate-200 pt-5">
                  <label
                    htmlFor="resolutionNote"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Motif ou commentaire de traitement
                  </label>

                  <textarea
                    id="resolutionNote"
                    value={resolutionNote}
                    onChange={(event) => setResolutionNote(event.target.value)}
                    rows={3}
                    placeholder="Expliquez votre décision..."
                    className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />

                  {actionError && (
                    <p role="alert" className="mt-2 text-sm text-red-600">
                      {actionError}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleReportAction("dismissed")}
                      disabled={isProcessing}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {isProcessing
                        ? "Traitement en cours..."
                        : "Classer sans suite"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleReportAction("warning")}
                      disabled={isProcessing}
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                      {isProcessing
                        ? "Traitement en cours..."
                        : "Envoyer un avertissement"}
                    </button>

                    <button
                      type="button"
                      disabled={!resolutionNote.trim() || isProcessing}
                      onClick={() => handleReportAction("suspended")}
                      className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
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
