import { motion } from 'framer-motion';
import { CheckSquare, EyeOff, Quote, ScanSearch } from 'lucide-react';

const CAPABILITIES = [
  {
    code: 'CAP-01',
    title: 'NO-GUESS GUARANTEE',
    badge: 'VERBATIM GROUNDED',
    badgeBg: '#D4E96F',
    variant: 'cream',
    icon: Quote,
    description:
      'Standard AI tools silently invent missing timelines, tech stacks, and deliverables to sound helpful. BriefReady rejects ungrounded claims—every confirmed requirement must point to an exact quote from the client source.',
  },
  {
    code: 'CAP-02',
    title: 'CONFIRMED-ONLY CHECKLIST',
    badge: '"TO BE CONFIRMED" RULE',
    badgeBg: '#F0A0B0',
    variant: 'navy',
    icon: CheckSquare,
    description:
      'In the Editable Brief & Deliverables Checklist, any unstated budget, launch date, payment gateway, or content owner strictly renders as "To be confirmed" until a human signs off.',
  },
  {
    code: 'CAP-03',
    title: 'VAGUE-TERM DETECTOR',
    badge: 'AMBIGUITY QUARANTINE',
    badgeBg: '#E91C25',
    badgeText: '#FFFFFF',
    variant: 'navy',
    icon: ScanSearch,
    description:
      'Automatically flags non-testable adjectives like "modern", "clean", "quickly", and "ASAP", converting each subjective word into an actionable clarification question for the client.',
  },
  {
    code: 'CAP-04',
    title: 'ZERO-STORAGE BYOK PRIVACY',
    badge: 'IN-MEMORY ONLY',
    badgeBg: '#D4E96F',
    variant: 'cream',
    icon: EyeOff,
    description:
      'Client requests, uploaded screenshots/PDFs (max 3.0 MB, 1 file per scan), and personal Gemini API keys stay strictly in volatile memory—zero database writes, zero analytics logs, zero retention.',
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
          <div>
            <span className="font-mono-tech text-xs font-bold tracking-[0.12em] text-[#D4E96F]">
              [ 03 ] // WHAT IT DOES
            </span>
            <h2 className="font-syne mt-2 text-3xl tracking-tight text-[#FFFFFF] sm:text-4xl">
              BUILT TO PREVENT SCOPE CREEP BEFORE KICKOFF
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#F1EDE3]/80">
            Four deterministic guardrails engineered for freelance developers, student builders, and
            boutique product studios.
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
                className={`rounded-[4px] border-[1.5px] p-6 ${
                  isCream
                    ? 'border-[#F1EDE3] bg-[#F1EDE3] text-[#142139] shadow-[4px_4px_0px_#E91C25]'
                    : 'border-[#F1EDE3]/45 bg-[#1D2E4D] text-[#F1EDE3] shadow-[4px_4px_0px_#D4E96F]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-current/20 pb-3.5">
                  <div className="flex items-center gap-2.5">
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
                    className={`h-5 w-5 ${isCream ? 'text-[#E91C25]' : 'text-[#D4E96F]'}`}
                  />
                </div>

                <h3 className="font-syne mt-4 text-xl tracking-tight">{cap.title}</h3>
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
