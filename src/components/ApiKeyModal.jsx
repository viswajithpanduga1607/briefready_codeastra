import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { KeyRound, ShieldCheck, X } from 'lucide-react';

/**
 * Inner modal form mounted while the modal is open so local draftKey initializes
 * directly from props without needing a syncing useEffect.
 */
function ApiKeyModalContent({ apiKey, onSaveApiKey, onClose }) {
  const [draftKey, setDraftKey] = useState(apiKey || '');

  const handleApplyKey = (e) => {
    e.preventDefault();
    onSaveApiKey(draftKey.trim());
    onClose();
  };

  const handleUseSharedKey = () => {
    setDraftKey('');
    onSaveApiKey('');
    onClose();
  };

  return (
    <motion.div
      initial={{ y: 14, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 10, opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="brutal-border brutal-shadow w-full max-w-lg rounded-[3px] bg-[#F1EDE3] p-6"
    >
      {/* Modal Header */}
      <div className="flex items-start justify-between border-b-[1.5px] border-[#142139] pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-2 py-0.5 font-mono-tech text-[10px] font-bold tracking-[0.08em] text-[#142139]">
            <KeyRound className="h-3 w-3" />
            BRING YOUR OWN KEY // BYOK
          </span>
          <h2
            id="api-key-modal-title"
            className="font-syne mt-2 text-xl tracking-tight text-[#142139]"
          >
            GEMINI API KEY SESSION
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-1.5 text-[#142139] hover:bg-[#F0A0B0]"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Form & Privacy Guarantee */}
      <form onSubmit={handleApplyKey} className="mt-4 space-y-4">
        <div className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-3.5 text-xs leading-relaxed text-[#142139]">
          <div className="flex items-center gap-2 font-mono-tech font-bold">
            <ShieldCheck className="h-4 w-4 text-[#E91C25]" />
            <span>ZERO-STORAGE IN-MEMORY POLICY</span>
          </div>
          <p className="mt-1.5 text-[#142139]/90">
            Stored in browser memory for this tab only. Sent directly to the serverless proxy and
            never logged.
          </p>
        </div>

        <div>
          <label
            htmlFor="byok-input"
            className="block font-mono-tech text-xs font-bold tracking-[0.06em] text-[#142139]"
          >
            PERSONAL GEMINI API KEY
          </label>
          <input
            id="byok-input"
            type="password"
            autoComplete="off"
            value={draftKey}
            onChange={(e) => setDraftKey(e.target.value)}
            placeholder="AIza... (Sent via x-gemini-api-key header)"
            className="mt-2 w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-3 py-2.5 font-mono-tech text-xs normal-case text-[#142139] placeholder:text-[#142139]/45 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handleUseSharedKey}
            className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-3.5 py-2 font-mono-tech text-xs font-bold text-[#142139] hover:bg-[#F0A0B0]"
          >
            USE SHARED DEMO KEY
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-3.5 py-2 font-mono-tech text-xs font-bold text-[#142139]"
            >
              CANCEL
            </button>
            <button
              type="submit"
              className="brutal-btn bg-[#E91C25] px-4 py-2 font-mono-tech text-xs font-bold text-[#FFFFFF]"
            >
              SAVE TO MEMORY
            </button>
          </div>
        </div>
      </form>
    </motion.div>
  );
}

/**
 * Bring Your Own Key (BYOK) modal triggered from Navbar, Workspace status strip,
 * or quota/rate-limit error banners.
 */
export default function ApiKeyModal({ isOpen, apiKey, onSaveApiKey, onClose }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#142139]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="api-key-modal-title"
        >
          <ApiKeyModalContent
            apiKey={apiKey}
            onSaveApiKey={onSaveApiKey}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
