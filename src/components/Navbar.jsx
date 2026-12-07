import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { KeyRound, Menu, X } from 'lucide-react';

/**
 * Custom inline SVG wordmark for "WE CODE CODERS" in Signature Red (#E91C25).
 * Row 1: condensed heavy "WE", outlined "C" with subtle arrow-tip stroke, heavy "ODE".
 * Row 2: outlined "C" with arrow-tip, heavy "ODER", thin "S" with arrow-tip.
 */
function WeCodeCodersMark() {
  return (
    <svg
      viewBox="0 0 184 54"
      className="h-7 w-auto shrink-0 select-none sm:h-9"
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
 * mobile drawer toggle, and BYOK modal trigger.
 */
export default function Navbar({ apiKey, onOpenApiKeyModal }) {
  // Controls mobile dropdown navigation on small viewports
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleOpenModal = () => {
    setMobileMenuOpen(false);
    onOpenApiKeyModal();
  };

  return (
    <header className="sticky top-0 z-40 border-b-[1.5px] border-[#142139] bg-[#F1EDE3]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: WE CODE CODERS wordmark + vertical divider + BRIEFREADY tag */}
        <a
          href="#top"
          className="flex min-w-0 items-center gap-2 focus:outline-none sm:gap-3"
          aria-label="BriefReady Home"
        >
          <WeCodeCodersMark />
          <span className="h-7 w-[1.5px] shrink-0 bg-[#142139] sm:h-8" aria-hidden="true" />
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-mono-tech text-[11px] font-bold tracking-[0.12em] text-[#142139] sm:text-sm sm:tracking-[0.14em]">
              BRIEFREADY
            </span>
            <span className="hidden font-mono-tech text-[10px] font-medium tracking-[0.08em] text-[#142139]/75 sm:block">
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
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleOpenModal}
            className={`brutal-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#142139] sm:gap-2 sm:px-3.5 sm:py-2 sm:text-xs sm:tracking-[0.08em] ${
              apiKey ? 'bg-[#D4E96F]' : 'bg-[#FFFFFF] hover:bg-[#D4E96F]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5 text-[#E91C25]" />
            <span>{apiKey ? 'API KEY ACTIVE' : 'API KEY'}</span>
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
  );
}
