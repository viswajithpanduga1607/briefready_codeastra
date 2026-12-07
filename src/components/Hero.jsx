import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, FileText, ShieldAlert } from 'lucide-react';

/**
 * Repeats ticker text so full-bleed angled ribbons stay filled edge-to-edge
 * while translating horizontally on scroll.
 */
function TickerTrack({ phrase }) {
  const items = Array.from({ length: 10 }, (_, idx) => idx);
  return (
    <div className="flex w-max items-center gap-8 whitespace-nowrap py-2.5 font-mono-tech text-xs font-bold tracking-[0.12em] sm:text-sm">
      {items.map((idx) => (
        <span key={idx} className="inline-flex items-center gap-8">
          <span>{phrase}</span>
          <span aria-hidden="true">///</span>
        </span>
      ))}
    </div>
  );
}

/**
 * Editorial Hero section featuring 3 full-bleed angled ticker ribbons driven by
 * Framer Motion scroll progress, mixed serif/Syne display typography, and primary CTAs.
 */
export default function Hero({ onLoadSampleAndScroll }) {
  // Ref attached to the hero container so scroll progress tracks only the hero band
  const heroRef = useRef(null);

  // Track vertical scroll progress through the hero section (0 at top -> 1 past hero)
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  // Transform scroll progress into opposing horizontal ribbon translations
  const navyRibbonX = useTransform(scrollYProgress, [0, 1], ['-4%', '-24%']);
  const pinkRibbonX = useTransform(scrollYProgress, [0, 1], ['-18%', '6%']);
  const limeRibbonX = useTransform(scrollYProgress, [0, 1], ['-2%', '-20%']);

  const scrollToWorkspace = () => {
    const el = document.getElementById('workspace');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="top"
      ref={heroRef}
      className="bg-editorial-grid relative overflow-hidden border-b-[1.5px] border-[#142139] bg-[#F1EDE3] py-20 sm:py-28 lg:py-32"
    >
      {/* Background Diagonal Ticker Ribbons (z-0, crossing behind the headline) */}
      <div
        className="pointer-events-none absolute inset-0 z-0 flex flex-col justify-between py-6 sm:py-10"
        aria-hidden="true"
      >
        {/* Ribbon 1: Deep Navy with Cream text */}
        <div className="-mx-24 -rotate-[4deg] border-y-[1.5px] border-[#142139] bg-[#142139] text-[#F1EDE3]">
          <motion.div style={{ x: navyRibbonX }}>
            <TickerTrack phrase="WE CODE CODERS — INDEPENDENT BUILDER CULTURE" />
          </motion.div>
        </div>

        {/* Ribbon 2: Ribbon Pink with Deep Navy text */}
        <div className="-mx-24 rotate-[3deg] border-y-[1.5px] border-[#142139] bg-[#F0A0B0] text-[#142139]">
          <motion.div style={{ x: pinkRibbonX }}>
            <TickerTrack phrase="NO ASSUMPTIONS — QUOTE VERIFIED" />
          </motion.div>
        </div>

        {/* Ribbon 3: Ribbon Lime with Deep Navy text */}
        <div className="-mx-24 -rotate-[2.5deg] border-y-[1.5px] border-[#142139] bg-[#D4E96F] text-[#142139]">
          <motion.div style={{ x: limeRibbonX }}>
            <TickerTrack phrase="CONFIRMED · UNCLEAR · MISSING — READY TO BUILD" />
          </motion.div>
        </div>
      </div>

      {/* Foreground Editorial Headline Frame (z-10) */}
      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="brutal-border brutal-shadow rounded-[4px] bg-[#F1EDE3] p-6 sm:p-10 lg:p-14"
        >
          {/* Top micro metadata bar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[#142139] pb-4">
            <span className="inline-flex items-center gap-2 rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-3 py-1 font-mono-tech text-[11px] font-bold tracking-[0.08em] text-[#142139]">
              <ShieldAlert className="h-3.5 w-3.5" />
              CODEASTRA INDIA 2026 // WE CODE CODERS
            </span>
            <span className="font-mono-tech text-[11px] font-bold tracking-[0.08em] text-[#142139]">
              TEAM FTS.19 · ZERO HALLUCINATION SPEC GATE
            </span>
          </div>

          {/* Mixed Editorial Headline: Playfair Italic + Solid Syne + Outlined Syne */}
          <h1 className="leading-[1.06] tracking-tight text-[#142139]">
            <span className="font-editorial block text-2xl sm:text-5xl lg:text-[3.5rem]">
              Turn vague requests into
            </span>
            <span className="font-syne mt-2 block text-[1.95rem] sm:text-6xl lg:text-[4.25rem]">
              VERIFIED{' '}
              <span className="display-outline">BRIEFS.</span>
            </span>
          </h1>

          {/* Supporting copy */}
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#142139]/90 sm:text-lg">
            Stop building from ambiguous client messages. BriefReady audits messy emails, chat
            notes, and attached specs against verbatim quotes—separating{' '}
            <strong className="font-semibold text-[#142139]">Confirmed</strong> facts from{' '}
            <strong className="font-semibold text-[#142139]">Unclear</strong> assumptions and{' '}
            <strong className="font-semibold text-[#142139]">Missing</strong> decisions before you
            write a single line of code.
          </p>

          {/* Primary & Secondary CTA Buttons */}
          <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <button
              type="button"
              onClick={scrollToWorkspace}
              className="brutal-btn inline-flex w-full items-center justify-center gap-2.5 bg-[#E91C25] px-6 py-3.5 font-mono-tech text-xs font-bold tracking-[0.1em] text-[#FFFFFF] sm:w-auto sm:text-sm"
            >
              <span>START REVIEWING</span>
              <ArrowDown className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onLoadSampleAndScroll}
              className="brutal-btn inline-flex w-full items-center justify-center gap-2.5 bg-[#FFFFFF] px-6 py-3.5 font-mono-tech text-xs font-bold tracking-[0.1em] text-[#142139] hover:bg-[#F0A0B0] sm:w-auto sm:text-sm"
            >
              <FileText className="h-4 w-4" />
              <span>LOAD VAGUE SAMPLE</span>
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
