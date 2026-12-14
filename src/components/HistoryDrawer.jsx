import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Clock, History, Lock, UserCheck, X } from 'lucide-react';

/**
 * Slide-Over Saved Briefs History Drawer (`HistoryDrawer`).
 * - When logged in as Demo Tester or registered User: lists saved briefs with
 *   title, date, version tag (v1/v2), Confirmed/Unclear counts, and "LOAD INTO WORKSPACE".
 * - When in Guest Mode: shows a locked empty state with a 1-click Demo Tester switch.
 */
export default function HistoryDrawer({
  isOpen,
  session,
  savedBriefs,
  onLoadBrief,
  onSwitchToTester,
  onClose,
}) {
  const isGuest = session?.mode === 'guest';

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
                  SAVED BRIEFS HISTORY
                </span>
                <h2
                  id="history-drawer-title"
                  className="font-syne mt-2 text-xl tracking-tight text-[#142139]"
                >
                  {isGuest ? 'HISTORY LOCKED' : `${session?.label || 'ACCOUNT'} ARCHIVE`}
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
                    history. Switch to the Demo Tester account (3 preloaded projects) or Sign In to
                    save and reload briefs.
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
              ) : savedBriefs.length === 0 ? (
                <div className="brutal-border rounded-[4px] bg-[#FFFFFF] p-5 text-center">
                  <p className="font-mono-tech text-xs font-bold text-[#142139]">
                    NO SAVED BRIEFS YET
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#142139]/75">
                    Run a scan or click &ldquo;Save to History&rdquo; in the workspace to store
                    verified brief snapshots in this session.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {savedBriefs.map((item) => (
                    <article
                      key={item.id}
                      className="brutal-border brutal-shadow rounded-[4px] bg-[#FFFFFF] p-4"
                    >
                      <div className="flex items-center justify-between gap-2 border-b-[1.5px] border-[#142139] pb-2.5">
                        <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] font-bold text-[#142139]/75">
                          <Clock className="h-3 w-3" />
                          {item.updatedAt}
                        </span>
                        <span className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#142139] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#D4E96F]">
                          {item.version}
                        </span>
                      </div>

                      <h3 className="font-syne mt-3 text-base tracking-tight text-[#142139]">
                        {item.title}
                      </h3>

                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <span className="rounded-[2px] border border-[#142139] bg-[#D4E96F] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#142139]">
                          {item.confirmedCount} Confirmed
                        </span>
                        <span className="rounded-[2px] border border-[#142139] bg-[#F0A0B0] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#142139]">
                          {item.unclearCount} Unclear
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onLoadBrief(item);
                          onClose();
                        }}
                        className="brutal-btn mt-4 flex w-full items-center justify-center gap-1.5 bg-[#F1EDE3] px-3 py-2 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#142139] hover:bg-[#D4E96F]"
                      >
                        <span>LOAD INTO WORKSPACE</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
