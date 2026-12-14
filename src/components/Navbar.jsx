import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, KeyRound, Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { href: '#how-it-works', label: '01 HOW IT WORKS' },
  { href: '#capabilities', label: '02 CAPABILITIES' },
  { href: '#about', label: '03 ABOUT' },
];

/**
 * Sticky editorial top navigation bar for the Homepage (`/`) with BriefReady brand wordmark,
 * landing section anchors, mobile drawer toggle, BYOK modal button, and OPEN WORKSPACE CTA.
 */
export default function Navbar({ apiKey, onOpenApiKeyModal, onOpenWorkspace, onLogoClick }) {
  // Controls mobile dropdown navigation on small viewports
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleOpenModal = () => {
    setMobileMenuOpen(false);
    onOpenApiKeyModal();
  };

  const handleOpenWorkspace = () => {
    setMobileMenuOpen(false);
    onOpenWorkspace();
  };

  return (
    <header className="sticky top-0 z-50 border-b-[1.5px] border-[#142139] bg-[#F1EDE3]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Clickable BriefReady Signature Red wordmark + divider + by FTS.19 tag */}
        <button
          type="button"
          onClick={onLogoClick}
          className="flex min-w-0 cursor-pointer items-center gap-2.5 text-left focus:outline-none sm:gap-3"
          aria-label="BriefReady Home"
        >
          <span
            className="shrink-0 text-xl font-extrabold tracking-tight text-[#E91C25] sm:text-2xl"
            style={{ fontFamily: "'Syne', sans-serif" }}
          >
            BriefReady
          </span>
          <span className="h-7 w-[1.5px] shrink-0 bg-[#142139] sm:h-8" aria-hidden="true" />
          <div className="flex min-w-0 flex-col">
            <span
              className="truncate text-xs font-bold tracking-[0.04em] text-[#142139] sm:text-sm"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              by FTS.19
            </span>
          </div>
        </button>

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

        {/* Right: API KEY button + OPEN WORKSPACE button + mobile menu trigger */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleOpenModal}
            className={`brutal-btn hidden items-center gap-1.5 px-3 py-2 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#142139] sm:inline-flex ${
              apiKey ? 'bg-[#D4E96F]' : 'bg-[#FFFFFF] hover:bg-[#D4E96F]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5 text-[#E91C25]" />
            <span>{apiKey ? 'API KEY ACTIVE' : 'API KEY'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenWorkspace}
            className="brutal-btn inline-flex items-center gap-1.5 bg-[#E91C25] px-3 py-1.5 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#FFFFFF] sm:px-3.5 sm:py-2 sm:text-xs sm:tracking-[0.08em]"
          >
            <span>OPEN WORKSPACE</span>
            <ArrowRight className="h-3.5 w-3.5" />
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
              <button
                type="button"
                onClick={handleOpenModal}
                className="flex items-center gap-2 py-3 text-left font-mono-tech text-xs font-bold tracking-[0.08em] text-[#142139] hover:text-[#E91C25]"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#E91C25]" />
                <span>{apiKey ? 'API KEY ACTIVE' : 'API KEY'}</span>
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
