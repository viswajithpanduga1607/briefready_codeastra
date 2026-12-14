import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  History,
  Loader2,
  Lock,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';

function formatBriefDate(isoOrDate) {
  if (!isoOrDate) return 'Just now';
  try {
    const d = new Date(isoOrDate);
    return `${d.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    })} · ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  } catch {
    return String(isoOrDate);
  }
}

/**
 * Slide-Over Saved Briefs History Drawer (`HistoryDrawer`).
 * Fetches real saved briefs from `GET /api/history` whenever opened for an
 * authenticated/Tester session, and supports loading or deleting briefs.
 */
export default function HistoryDrawer({
  isOpen,
  session,
  onLoadBrief,
  onBriefsLoaded,
  onSwitchToTester,
  onClose,
}) {
  const [briefs, setBriefs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isGuest = !session || session.mode === 'guest' || !session.token;
  const authToken = session?.token || '';

  useEffect(() => {
    if (!isOpen || isGuest || !authToken) return;
    let cancelled = false;

    const loadHistory = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setIsLoading(true);
      setErrorMsg('');
      try {
        const response = await fetch('/api/history', {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });
        const data = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (!response.ok) {
          setErrorMsg(data?.error || `Failed to load history (HTTP ${response.status}).`);
          return;
        }
        const fetched = Array.isArray(data.briefs) ? data.briefs : [];
        setBriefs(fetched);
        if (onBriefsLoaded) {
          onBriefsLoaded(fetched.length);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Network error loading saved briefs.');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadHistory();
    return () => {
      cancelled = true;
    };
  }, [isOpen, isGuest, authToken, onBriefsLoaded]);

  const handleDeleteBrief = async (briefId) => {
    if (!session?.token || !briefId) return;
    setDeletingId(briefId);
    setErrorMsg('');
    try {
      const response = await fetch(`/api/history?id=${encodeURIComponent(briefId)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session.token}`,
        },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setErrorMsg(data?.error || `Failed to delete brief (HTTP ${response.status}).`);
        return;
      }
      setBriefs((prev) => {
        const next = prev.filter((item) => item._id !== briefId);
        if (onBriefsLoaded) {
          onBriefsLoaded(next.length);
        }
        return next;
      });
    } catch (err) {
      setErrorMsg(err?.message || 'Network error deleting saved brief.');
    } finally {
      setDeletingId('');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[55] flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#142139]/70"
            aria-hidden="true"
          />

          {/* Slide-Over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l-[1.5px] border-[#142139] bg-[#F1EDE3] shadow-[-4px_0px_0px_#142139]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-drawer-title"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b-[1.5px] border-[#142139] bg-[#FFFFFF] p-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-2 py-0.5 font-mono-tech text-[10px] font-bold tracking-[0.08em] text-[#142139]">
                  <History className="h-3 w-3" />
                  MONGODB SAVED BRIEFS
                </span>
                <h2
                  id="history-drawer-title"
                  className="font-syne mt-2 text-xl tracking-tight text-[#142139]"
                >
                  {isGuest
                    ? 'HISTORY LOCKED'
                    : `${session.user?.username || 'ACCOUNT'} ARCHIVE`}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] p-1.5 text-[#142139] hover:bg-[#F0A0B0]"
                aria-label="Close Saved Briefs drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {isGuest ? (
                <div className="brutal-border brutal-shadow rounded-[4px] bg-[#FFFFFF] p-5">
                  <div className="flex items-center gap-2 font-mono-tech text-xs font-bold text-[#E91C25]">
                    <Lock className="h-4 w-4" />
                    <span>GUEST MODE — HISTORY DISABLED</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#142139]/85">
                    Guest Mode keeps your briefs strictly in volatile tab memory and never stores
                    history. Switch to the Demo Tester account (auto-seeded in MongoDB Atlas) or
                    Sign In to save and reload briefs.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      onSwitchToTester();
                      onClose();
                    }}
                    className="brutal-btn mt-5 flex w-full items-center justify-center gap-2 bg-[#E91C25] px-4 py-3 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#FFFFFF]"
                  >
                    <UserCheck className="h-4 w-4" />
                    <span>1-CLICK SWITCH TO DEMO TESTER →</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#E91C25] p-3 font-mono-tech text-[11px] font-bold normal-case text-[#FFFFFF]"
                    >
                      {errorMsg}
                    </div>
                  )}

                  {isLoading ? (
                    <div className="brutal-border flex items-center justify-center gap-2 rounded-[4px] bg-[#FFFFFF] p-6 font-mono-tech text-xs font-bold text-[#142139]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#E91C25]" />
                      <span>LOADING BRIEFS FROM MONGODB...</span>
                    </div>
                  ) : briefs.length === 0 ? (
                    <div className="brutal-border rounded-[4px] bg-[#FFFFFF] p-5 text-center">
                      <p className="font-mono-tech text-xs font-bold text-[#142139]">
                        NO SAVED BRIEFS YET
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#142139]/75">
                        Run an AI verification scan or click &ldquo;SAVE CHANGES&rdquo; in the
                        brief editor to persist your first brief to MongoDB Atlas.
                      </p>
                    </div>
                  ) : (
                    briefs.map((item) => {
                      const reqs = item.analysis?.requirements || [];
                      const confirmedCount = reqs.filter((r) => r.status === 'Confirmed').length;
                      const unclearCount = reqs.filter((r) => r.status === 'Unclear').length;

                      return (
                        <article
                          key={item._id}
                          className="brutal-border brutal-shadow rounded-[4px] bg-[#FFFFFF] p-4"
                        >
                          <div className="flex items-center justify-between gap-2 border-b-[1.5px] border-[#142139] pb-2.5">
                            <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] font-bold text-[#142139]/75">
                              <Clock className="h-3 w-3" />
                              {formatBriefDate(item.updatedAt)}
                            </span>
                            <span className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#142139] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#D4E96F]">
                              v{item.version || 1}
                            </span>
                          </div>

                          <h3 className="font-syne mt-3 text-base tracking-tight text-[#142139]">
                            {item.projectTitle}
                          </h3>

                          <div className="mt-2.5 flex flex-wrap gap-2">
                            <span className="rounded-[2px] border border-[#142139] bg-[#D4E96F] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#142139]">
                              {confirmedCount} Confirmed
                            </span>
                            <span className="rounded-[2px] border border-[#142139] bg-[#F0A0B0] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#142139]">
                              {unclearCount} Unclear
                            </span>
                          </div>

                          <div className="mt-4 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onLoadBrief(item);
                                onClose();
                              }}
                              className="brutal-btn flex flex-1 items-center justify-center gap-1.5 bg-[#F1EDE3] px-3 py-2 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#142139] hover:bg-[#D4E96F]"
                            >
                              <span>LOAD INTO WORKSPACE</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              disabled={deletingId === item._id}
                              onClick={() => handleDeleteBrief(item._id)}
                              className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-2 text-[#E91C25] hover:bg-[#F0A0B0] disabled:opacity-50"
                              aria-label={`Delete ${item.projectTitle}`}
                              title="Delete saved brief"
                            >
                              {deletingId === item._id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
