import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { KeyRound, Menu, ShieldCheck, X } from 'lucide-react';

/**
 * Custom inline SVG wordmark for "WE CODE CODERS" in Signature Red (#E91C25).
 * Row 1: condensed heavy "WE", outlined "C" with subtle arrow-tip stroke, heavy "ODE".
 * Row 2: outlined "C" with arrow-tip, heavy "ODER", thin "S" with arrow-tip.
 */
function WeCodeCodersMark() {
  return (
    <svg
      viewBox="0 0 184 54"
      className="h-9 w-auto shrink-0 select-none"
      role="img"
      aria-label="WE CODE CODERS"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* ROW 1: WE [C↗] ODE */}
      <text
        x="0"
        y="22"
        fill="#E91C25"
        fontFamily="'Syne', sans-serif"
        fontWeight="800"
        fontSize="22"
        letterSpacing="-1.2"
      >
        WE
      </text>

      {/* Outlined C with subtle arrow-tip stroke on Row 1 */}
      <g transform="translate(49, 4)">
        <path
          d="M 17 4.5 A 9.5 9.5 0 1 0 17 15.5"
          fill="none"
          stroke="#E91C25"
          strokeWidth="2.4"
          strokeLinecap="square"
        />
        {/* Arrow-tip accent at upper terminal of C */}
        <polyline
          points="13.5,1.8 18,4.5 14.2,8"
          fill="none"
          stroke="#E91C25"
          strokeWidth="1.9"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      </g>

      <text
        x="71"
        y="22"
        fill="#E91C25"
        fontFamily="'Syne', sans-serif"
        fontWeight="800"
        fontSize="22"
        letterSpacing="-1"
      >
        ODE
      </text>

      {/* ROW 2: [C↗] ODER [S↗] */}
      {/* Outlined C with arrow-tip stroke on Row 2 */}
      <g transform="translate(2, 29)">
        <path
          d="M 17 4.5 A 9.5 9.5 0 1 0 17 15.5"
          fill="none"
          stroke="#E91C25"
          strokeWidth="2.4"
          strokeLinecap="square"
        />
        <polyline
          points="13.5,1.8 18,4.5 14.2,8"
          fill="none"
          stroke="#E91C25"
          strokeWidth="1.9"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      </g>

      <text
        x="24"
        y="47"
        fill="#E91C25"
        fontFamily="'Syne', sans-serif"
        fontWeight="800"
        fontSize="22"
        letterSpacing="-1"
      >
        ODER
      </text>

      {/* Thin S with subtle arrow-tip stroke on Row 2 */}
      <g transform="translate(124, 29)">
        <path
          d="M 13.5 4.2 C 12 2.2 6 2 4.5 5.2 C 3.2 8.2 7.5 9.4 10.5 10.3 C 14.2 11.4 15.5 14.5 13 17 C 10.5 19.4 4.8 18.8 3 16"
          fill="none"
          stroke="#E91C25"
          strokeWidth="1.75"
          strokeLinecap="square"
        />
        <polyline
          points="11,1.6 14.5,4.4 10.6,6.4"
          fill="none"
          stroke="#E91C25"
          strokeWidth="1.65"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      </g>
    </svg>
  );
}

const NAV_LINKS = [
  { href: '#workspace', label: '01 WORKSPACE' },
  { href: '#how-it-works', label: '02 HOW IT WORKS' },
  { href: '#capabilities', label: '03 CAPABILITIES' },
  { href: '#about', label: '04 ABOUT' },
];

/**
 * Sticky editorial top navigation bar with brand wordmark, section anchors,
 * mobile drawer toggle, and BYOK (Bring Your Own Key) modal trigger.
 */
export default function Navbar({ apiKey, onSaveApiKey }) {
  // Controls visibility of the Phase 3 BYOK modal placeholder
  const [isModalOpen, setIsModalOpen] = useState(false);
  // Controls mobile dropdown navigation on small screens
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // Local draft input inside the API key modal
  const [draftKey, setDraftKey] = useState(apiKey || '');

  const handleOpenModal = () => {
    setDraftKey(apiKey || '');
    setIsModalOpen(true);
    setMobileMenuOpen(false);
  };

  const handleApplyKey = (e) => {
    e.preventDefault();
    onSaveApiKey(draftKey.trim());
    setIsModalOpen(false);
  };

  const handleClearKey = () => {
    setDraftKey('');
    onSaveApiKey('');
    setIsModalOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b-[1.5px] border-[#142139] bg-[#F1EDE3]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          {/* Left: WE CODE CODERS wordmark + vertical divider + BRIEFREADY tag */}
          <a
            href="#top"
            className="flex items-center gap-3 focus:outline-none"
            aria-label="BriefReady Home"
          >
            <WeCodeCodersMark />
            <span className="h-8 w-[1.5px] bg-[#142139]" aria-hidden="true" />
            <div className="flex flex-col">
              <span className="font-mono-tech text-xs font-bold tracking-[0.14em] text-[#142139] sm:text-sm">
                BRIEFREADY
              </span>
              <span className="font-mono-tech text-[10px] font-medium tracking-[0.08em] text-[#142139]/75">
                BY TEAM FTS.19
              </span>
            </div>
          </a>

          {/* Center/Right: Desktop monospace anchor links */}
          <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary Navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="font-mono-tech text-xs font-bold tracking-[0.08em] text-[#142139] transition-colors hover:text-[#E91C25]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right: API KEY button + mobile menu trigger */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleOpenModal}
              className="brutal-btn inline-flex items-center gap-2 bg-[#FFFFFF] px-3.5 py-2 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#142139] hover:bg-[#D4E96F]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#E91C25]" />
              <span>{apiKey ? 'API KEY SET' : 'API KEY'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-2 text-[#142139] lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden border-t-[1.5px] border-[#142139] bg-[#FFFFFF] lg:hidden"
            >
              <div className="flex flex-col divide-y-[1.5px] divide-[#142139] px-4 py-2">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-3 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#142139] hover:text-[#E91C25]"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* Phase 3 BYOK API Key Modal Placeholder */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#142139]/75 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="api-key-modal-title"
          >
            <motion.div
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 10, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="brutal-border brutal-shadow w-full max-w-lg rounded-[3px] bg-[#F1EDE3] p-6"
            >
              <div className="flex items-start justify-between border-b-[1.5px] border-[#142139] pb-4">
                <div>
                  <span className="inline-block rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-2 py-0.5 font-mono-tech text-[10px] font-bold tracking-[0.08em] text-[#142139]">
                    PHASE 3 // BYOK ARCHITECTURE
                  </span>
                  <h2
                    id="api-key-modal-title"
                    className="mt-2 font-syne text-xl tracking-tight text-[#142139]"
                  >
                    GEMINI API KEY SESSION
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-1.5 text-[#142139] hover:bg-[#F0A0B0]"
                  aria-label="Close modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleApplyKey} className="mt-4 space-y-4">
                <div className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-3.5 text-xs leading-relaxed text-[#142139]">
                  <div className="flex items-center gap-2 font-mono-tech font-bold">
                    <ShieldCheck className="h-4 w-4 text-[#E91C25]" />
                    <span>ZERO-STORAGE IN-MEMORY POLICY</span>
                  </div>
                  <p className="mt-1.5 text-[#142139]/85">
                    Guest Mode uses the shared demo pipeline. In Phase 3, you can supply a personal
                    Google Gemini API key held exclusively in volatile memory for this browser tab—never
                    written to localStorage, cookies, or server logs.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="byok-input"
                    className="block font-mono-tech text-xs font-bold tracking-[0.06em] text-[#142139]"
                  >
                    TEMPORARY GEMINI API KEY (OPTIONAL)
                  </label>
                  <input
                    id="byok-input"
                    type="password"
                    value={draftKey}
                    onChange={(e) => setDraftKey(e.target.value)}
                    placeholder="AIza... (Placeholder for Phase 3 live serverless route)"
                    className="mt-2 w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-3 py-2.5 font-mono-tech text-xs normal-case text-[#142139] placeholder:text-[#142139]/45 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleClearKey}
                    className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-3.5 py-2 font-mono-tech text-xs font-bold text-[#142139] hover:bg-[#F0A0B0]"
                  >
                    USE GUEST DEMO KEY
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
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
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
