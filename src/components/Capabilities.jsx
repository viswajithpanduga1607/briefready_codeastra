import { motion } from 'framer-motion';
import { GitCompare, History, Mic, Quote } from 'lucide-react';

const CAPABILITIES = [
  {
    code: 'CAP-01',
    title: 'NO-GUESS GUARANTEE',
    badge: 'DETERMINISTIC AUDIT',
    badgeBg: '#D4E96F',
    variant: 'cream',
    icon: Quote,
    description:
      'Deterministic substring verification checks every AI claim against the raw source text—automatically downgrading any unverified quote from Confirmed to Unclear and locking unstated gaps to "To be confirmed".',
  },
  {
    code: 'CAP-02',
    title: 'LIVING BRIEF (v1 → v2 DIFF)',
    badge: 'REPLY RECONCILIATION',
    badgeBg: '#F0A0B0',
    variant: 'navy',
    icon: GitCompare,
    description:
      'Paste client replies to your clarification questions to reconcile open gaps, promote "To be confirmed" fields to Confirmed with new verbatim quotes, and inspect a clear v1 → v2 changelog.',
  },
  {
    code: 'CAP-03',
    title: 'MULTILINGUAL & DUAL VOICE CAPTURE',
    badge: 'REGIONAL + ATTACHMENTS',
    badgeBg: '#E91C25',
    badgeText: '#FFFFFF',
    variant: 'navy',
    icon: Mic,
    description:
      'Supports Indian regional languages (en-IN, hi-IN, te-IN, ta-IN, kn-IN) via live browser dictation or recorded voice notes alongside image/PDF attachments (≤ 3.0 MB)—outputting English briefs with original-script quotes.',
  },
  {
    code: 'CAP-04',
    title: 'PERSISTENT BRIEF HISTORY & 1-CLICK TESTER',
    badge: 'MONGODB ATLAS + GUEST',
    badgeBg: '#D4E96F',
    variant: 'cream',
    icon: History,
    description:
      'Optional MongoDB Atlas accounts save versioned briefs alongside instant zero-storage Guest Mode and a pre-seeded 1-click Demo Tester account (tester@briefready.demo / BriefReady@2026).',
  },
];

/**
 * Dark Navy capability showcase ([ 03 ] // WHAT IT DOES) alternating Cream (#F1EDE3)
 * and Card Navy (#1D2E4D) editorial cards with solid offset borders.
 */
export default function Capabilities() {
  return (
    <section
      id="capabilities"
      className="scroll-mt-16 overflow-x-clip border-b-[1.5px] border-[#142139] bg-[#142139] py-16 text-[#F1EDE3] sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mb-10 flex flex-col justify-between gap-4 border-b-[1.5px] border-[#F1EDE3]/30 pb-6 md:flex-row md:items-end">
          <div className="min-w-0">
            <span className="font-mono-tech text-xs font-bold tracking-[0.12em] text-[#D4E96F]">
              [ 03 ] // WHAT IT DOES
            </span>
            <h2 className="font-syne mt-2 text-2xl tracking-tight text-[#FFFFFF] sm:text-4xl">
              BUILT TO PREVENT SCOPE CREEP BEFORE KICKOFF
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#F1EDE3]/80">
            Four Round 3 guardrails combining deterministic quote auditing, multilingual voice
            intake, Living Brief diffs, and persistent MongoDB Atlas history.
          </p>
        </div>

        {/* Capability Cards Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {CAPABILITIES.map((cap, idx) => {
            const Icon = cap.icon;
            const isCream = cap.variant === 'cream';
            return (
              <motion.article
                key={cap.code}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.3, delay: idx * 0.06 }}
                className={`min-w-0 rounded-[4px] border-[1.5px] p-6 ${
                  isCream
                    ? 'border-[#F1EDE3] bg-[#F1EDE3] text-[#142139] shadow-[4px_4px_0px_#E91C25]'
                    : 'border-[#F1EDE3]/45 bg-[#1D2E4D] text-[#F1EDE3] shadow-[4px_4px_0px_#D4E96F]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-current/20 pb-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className="rounded-[2px] border-[1.5px] border-[#142139] px-2.5 py-0.5 font-mono-tech text-[11px] font-bold"
                      style={{
                        backgroundColor: cap.badgeBg,
                        color: cap.badgeText || '#142139',
                      }}
                    >
                      {cap.badge}
                    </span>
                    <span className="font-mono-tech text-[11px] font-bold opacity-75">
                      {cap.code}
                    </span>
                  </div>
                  <Icon
                    className={`h-5 w-5 shrink-0 ${isCream ? 'text-[#E91C25]' : 'text-[#D4E96F]'}`}
                  />
                </div>

                <h3 className="font-syne mt-4 break-words text-lg tracking-tight sm:text-xl">
                  {cap.title}
                </h3>
                <p
                  className={`mt-2.5 text-sm leading-relaxed ${
                    isCream ? 'text-[#142139]/85' : 'text-[#F1EDE3]/85'
                  }`}
                >
                  {cap.description}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
