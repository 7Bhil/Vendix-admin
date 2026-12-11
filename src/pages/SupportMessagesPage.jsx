import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  Send,
  RefreshCw,
  Store,
  Phone,
  ArrowLeft,
  Megaphone,
  X,
} from 'lucide-react';
import { adminService } from '../api/adminService';

function formatTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export default function SupportMessagesPage() {
  const [threads, setThreads] = useState([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [threadsError, setThreadsError] = useState('');

  const [selectedId, setSelectedId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [isBroadcastOpen, setIsBroadcastOpen] = useState(false);
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastSending, setBroadcastSending] = useState(false);
  const [broadcastFeedback, setBroadcastFeedback] = useState('');
  const bottomRef = useRef(null);

  const loadThreads = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoadingThreads(true);
      setThreadsError('');
      const data = await adminService.getSupportThreads();
      setThreads(Array.isArray(data) ? data : []);
    } catch (err) {
      if (!silent) {
        setThreadsError(err?.message || 'Impossible de charger les conversations.');
      }
    } finally {
      if (!silent) setLoadingThreads(false);
    }
  }, []);

  const loadThreadMessages = useCallback(async (commerceId, silent = false) => {
    if (!commerceId) return;
    try {
      if (!silent) setLoadingMessages(true);
      const data = await adminService.getSupportMessages(commerceId);
      setMessages(Array.isArray(data?.messages) ? data.messages : []);
      setThreads((prev) =>
        prev.map((t) =>
          t.commerceId === commerceId ? { ...t, unreadCount: 0 } : t,
        ),
      );
    } catch {
      // Erreur gérée silencieusement lors du rafraîchissement
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    void loadThreads(false);
    const handleRealtimeUpdate = () => {
      void loadThreads(true);
    };
    window.addEventListener('vendix:admin-support-update', handleRealtimeUpdate);
    return () => {
      window.removeEventListener('vendix:admin-support-update', handleRealtimeUpdate);
    };
  }, [loadThreads]);

  useEffect(() => {
    if (!selectedId) return;
    void loadThreadMessages(selectedId, false);
    const handleRealtimeUpdate = (event) => {
      const targetCommerceId = event?.detail?.commerceId;
      if (!targetCommerceId || targetCommerceId === selectedId) {
        void loadThreadMessages(selectedId, true);
      }
    };
    window.addEventListener('vendix:admin-support-update', handleRealtimeUpdate);
    return () => {
      window.removeEventListener('vendix:admin-support-update', handleRealtimeUpdate);
    };
  }, [selectedId, loadThreadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const selectedThread = threads.find((t) => t.commerceId === selectedId) || null;

  const handleReply = async (event) => {
    event.preventDefault();
    const content = replyText.trim();
    if (!selectedId || !content || sending) return;

    try {
      setSending(true);
      setSendError('');
      const created = await adminService.replySupportMessage(selectedId, content);
      setMessages((prev) => [...prev, created]);
      setReplyText('');
      setThreads((prev) =>
        prev.map((t) =>
          t.commerceId === selectedId
            ? {
                ...t,
                lastMessage: content,
                lastSenderRole: 'ADMIN',
                lastMessageAt: created.created_at || new Date().toISOString(),
              }
            : t,
        ),
      );
    } catch (err) {
      setSendError(err?.message || "Impossible d'envoyer la réponse.");
    } finally {
      setSending(false);
    }
  };

  const handleBroadcast = async (event) => {
    event.preventDefault();
    const content = broadcastText.trim();
    if (!content || broadcastSending) return;
    try {
      setBroadcastSending(true);
      setBroadcastFeedback('');
      const res = await adminService.broadcastSupportMessage(content);
      setBroadcastFeedback(`Annonce envoyée à ${res?.sentCount ?? 0} boutique(s).`);
      setBroadcastText('');
      void loadThreads(true);
    } catch (err) {
      setBroadcastFeedback(err?.message || "Erreur lors de l'envoi groupé.");
    } finally {
      setBroadcastSending(false);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
            Messages commerçants
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            Répondez directement aux demandes d&apos;assistance des vendeurs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsBroadcastOpen(true);
              setBroadcastFeedback('');
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-brand-hover"
          >
            <Megaphone size={14} />
            <span>Annonce groupée</span>
          </button>

          <button
            type="button"
            onClick={() => void loadThreads(false)}
            disabled={loadingThreads}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface-card px-3.5 py-2 text-xs font-semibold text-ink-secondary transition hover:bg-surface-subtle"
          >
            <RefreshCw size={14} className={loadingThreads ? 'animate-spin' : ''} />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {isBroadcastOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
          onClick={() => !broadcastSending && setIsBroadcastOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-line bg-surface-card p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div className="flex items-center gap-2">
                <Megaphone size={16} className="text-brand" />
                <h2 className="text-base font-bold text-ink">
                  Envoyer une annonce à tous les vendeurs
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsBroadcastOpen(false)}
                className="rounded-lg p-1 text-ink-muted hover:bg-surface-subtle"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleBroadcast} className="mt-4 space-y-3">
              <textarea
                value={broadcastText}
                onChange={(e) => setBroadcastText(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder="Ex : Nouvelle mise à jour Vendix disponible ! Partagez vos produits directement sur WhatsApp..."
                className="w-full rounded-xl border border-line bg-surface-subtle/40 p-3 text-sm text-ink outline-none focus:border-brand focus:bg-surface-card focus:ring-2 focus:ring-brand/15"
              />
              {broadcastFeedback && (
                <p className="text-xs font-semibold text-brand">{broadcastFeedback}</p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsBroadcastOpen(false)}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-ink-secondary hover:bg-surface-subtle"
                >
                  Fermer
                </button>
                <button
                  type="submit"
                  disabled={!broadcastText.trim() || broadcastSending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-hover disabled:opacity-50"
                >
                  <Send size={13} />
                  <span>{broadcastSending ? 'Envoi...' : 'Diffuser à tous'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {threadsError && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700"
        >
          {threadsError}
        </div>
      )}

      <div className="grid h-[calc(100vh-14rem)] min-h-[420px] grid-cols-1 overflow-hidden rounded-2xl border border-line bg-surface-card shadow-xs md:grid-cols-12">
        {/* Liste des conversations */}
        <div
          className={`flex flex-col border-r border-line md:col-span-4 ${
            selectedId ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="border-b border-line px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Conversations ({threads.length})
            </p>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-line">
            {loadingThreads && threads.length === 0 ? (
              <div className="space-y-3 p-4">
                <div className="h-14 animate-pulse rounded-xl bg-surface-subtle" />
                <div className="h-14 animate-pulse rounded-xl bg-surface-subtle" />
              </div>
            ) : threads.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <MessageSquare size={28} className="text-ink-muted/40" />
                <p className="mt-3 text-sm font-semibold text-ink">
                  Aucun message reçu
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Les messages envoyés par les vendeurs apparaîtront ici.
                </p>
              </div>
            ) : (
              threads.map((thread) => {
                const active = thread.commerceId === selectedId;
                return (
                  <button
                    key={thread.commerceId}
                    type="button"
                    onClick={() => setSelectedId(thread.commerceId)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition ${
                      active ? 'bg-brand/5' : 'hover:bg-surface-subtle/60'
                    }`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                      <Store size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-ink">
                          {thread.shopName}
                        </p>
                        {thread.unreadCount > 0 && (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[10px] font-bold text-white">
                            {thread.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-ink-secondary">
                        {thread.lastSenderRole === 'ADMIN' ? 'Vous : ' : ''}
                        {thread.lastMessage}
                      </p>
                      <p className="mt-1 text-[10px] text-ink-muted">
                        {formatTime(thread.lastMessageAt)}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Fil de discussion */}
        <div
          className={`flex min-h-0 flex-col md:col-span-8 ${
            selectedId ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!selectedThread ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
              <MessageSquare size={36} className="text-ink-muted/30" />
              <p className="mt-3 text-sm font-semibold text-ink">
                Sélectionnez une conversation
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Choisissez un commerçant dans la liste pour lire ses messages et répondre.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle md:hidden"
                    aria-label="Retour aux conversations"
                  >
                    <ArrowLeft size={16} />
                  </button>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">
                      {selectedThread.shopName}
                    </p>
                    {selectedThread.phone && (
                      <p className="inline-flex items-center gap-1 text-xs text-ink-muted">
                        <Phone size={11} />
                        {selectedThread.phone}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loadingMessages && messages.length === 0 ? (
                  <div className="space-y-3">
                    <div className="h-12 w-2/3 animate-pulse rounded-2xl bg-surface-subtle" />
                    <div className="ml-auto h-12 w-1/2 animate-pulse rounded-2xl bg-surface-subtle" />
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isAdmin = msg.sender_role === 'ADMIN';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                            isAdmin
                              ? 'rounded-br-sm bg-brand text-white'
                              : 'rounded-bl-sm border border-line bg-surface-subtle text-ink'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                        </div>
                        <span className="mt-1 px-1 text-[10px] text-ink-muted">
                          {formatTime(msg.created_at)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {sendError && (
                <div className="border-t border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700">
                  {sendError}
                </div>
              )}

              <form
                onSubmit={handleReply}
                className="flex items-end gap-2 border-t border-line bg-surface-subtle/50 p-3"
              >
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleReply(e);
                    }
                  }}
                  rows={1}
                  maxLength={2000}
                  placeholder="Répondre au commerçant..."
                  className="max-h-28 flex-1 resize-none rounded-xl border border-line bg-surface-card px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || sending}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white shadow-xs transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send size={15} />
                  <span>{sending ? 'Envoi...' : 'Envoyer'}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
