import { ShieldCheck } from 'lucide-react';

/**
 * Editorial Footer with CodeAstra India 2026 attribution and explicit
 * API, open-source package, and AI-assisted development disclosures.
 */
export default function Footer() {
  return (
    <footer className="overflow-x-hidden bg-[#142139] py-12 text-[#F1EDE3]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 border-b-[1.5px] border-[#F1EDE3]/25 pb-8 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-3">
              <span className="rounded-[2px] border-[1.5px] border-[#F1EDE3] bg-[#E91C25] px-2.5 py-1 font-mono-tech text-xs font-bold text-[#FFFFFF]">
                BRIEFREADY
              </span>
              <span className="font-mono-tech text-xs font-bold text-[#D4E96F]">
                TEAM FTS.19 // NIAT
              </span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#F1EDE3]/80">
              Built for CodeAstra India 2026 by We Code Coders. Quote-verified client scope
              auditing with strict zero-storage memory handling.
            </p>
          </div>

          {/* Disclosures Block */}
          <div className="rounded-[4px] border-[1.5px] border-[#F1EDE3]/35 bg-[#1D2E4D] p-5 lg:col-span-7">
            <div className="flex items-center gap-2 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#D4E96F]">
              <ShieldCheck className="h-4 w-4" />
              <span>TECHNICAL &amp; AI TOOLING DISCLOSURES</span>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#F1EDE3]/90">
              <li>
                <strong className="text-[#FFFFFF]">Model &amp; Extraction API:</strong> Designed for
                the Google Gemini API via <code className="font-mono-tech text-[#D4E96F]">@google/genai</code>{' '}
                with BYOK (Bring Your Own Key) and shared guest demo failover.
              </li>
              <li>
                <strong className="text-[#FFFFFF]">Open-Source Packages:</strong> Built with React,
                Vite, Tailwind CSS, Framer Motion (<code className="font-mono-tech text-[#F0A0B0]">framer-motion</code>),
                and Lucide Icons (<code className="font-mono-tech text-[#F0A0B0]">lucide-react</code>).
              </li>
              <li>
                <strong className="text-[#FFFFFF]">AI Development Tools Disclosure:</strong> Google
                Antigravity, Claude, and Gemini were used during architecture planning, UI iteration,
                and code verification.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-3 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#F1EDE3]/70 sm:flex-row sm:items-center">
          <span>BRIEFREADY · CODEASTRA INDIA 2026 · WE CODE CODERS</span>
          <span>NO ASSUMPTIONS · QUOTE VERIFIED · ZERO DATA STORED</span>
        </div>
      </div>
    </footer>
  );
}
