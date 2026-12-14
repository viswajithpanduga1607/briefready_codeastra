import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileSearch,
  GitCompare,
  Mic,
} from 'lucide-react';

const STEPS = [
  {
    num: '01',
    title: '01 DICTATE, RECORD OR ATTACH',
    accent: '#D4E96F',
    icon: Mic,
    description:
      'Paste client messages, dictate live or record voice notes in en-IN, hi-IN, te-IN, ta-IN, or kn-IN, or attach PNG/JPG/WEBP/PDF specs (≤ 3.0 MB).',
  },
  {
    num: '02',
    title: '02 EXTRACT & VERIFY QUOTES',
    accent: '#F0A0B0',
    icon: FileSearch,
    description:
      'Gemini maps requirements across 5 categories with exact original-script quotes; deterministic verification downgrades any unverified claim from Confirmed to Unclear.',
  },
  {
    num: '03',
    title: '03 RECONCILE LIVING BRIEF',
    accent: '#FFFFFF',
    icon: GitCompare,
    description:
      'Send generated client questions, paste the reply into Living Brief reconciliation, promote "To be confirmed" fields to Confirmed, and review the v1 → v2 diff.',
  },
  {
    num: '04',
    title: '04 EXPORT & SAVE HISTORY',
    accent: '#D4E96F',
    icon: ClipboardList,
    description:
      'Export zero-token .DOCX, .PDF, or .MD briefs directly in the browser, or save versioned briefs to MongoDB Atlas via Sign In or 1-Click Demo Tester.',
  },
];

/**
 * Pipeline explanation section ([ 02 ] // HOW IT WORKS) with 4 numbered workflow
 * cards and an interactive Before vs. After comparison toggle.
 */
export default function HowItWorks() {
  // Interactive toggle between raw client message ("before") and verified brief ("after")
  const [comparisonMode, setComparisonMode] = useState('before');

  return (
    <section
      id="how-it-works"
      className="scroll-mt-16 overflow-x-clip border-b-[1.5px] border-[#142139] bg-[#FFFFFF] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-10 border-b-[1.5px] border-[#142139] pb-6">
          <span className="font-mono-tech text-xs font-bold tracking-[0.12em] text-[#E91C25]">
            [ 02 ] // HOW IT WORKS
          </span>
          <h2 className="font-syne mt-2 text-2xl tracking-tight text-[#142139] sm:text-4xl">
            FOUR GATES FROM CHAOS TO CONTRACT-READY
          </h2>
        </div>

        {/* 4 Numbered Workflow Cards */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.article
                key={step.num}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.3, delay: index * 0.06 }}
                className="brutal-border brutal-shadow flex min-w-0 flex-col justify-between rounded-[4px] bg-[#F1EDE3] p-5"
              >
                <div>
                  <div className="flex items-center justify-between border-b-[1.5px] border-[#142139] pb-3">
                    <span
                      className="rounded-[2px] border-[1.5px] border-[#142139] px-2.5 py-1 font-mono-tech text-xs font-bold text-[#142139]"
                      style={{ backgroundColor: step.accent }}
                    >
                      STEP {step.num}
                    </span>
                    <Icon className="h-5 w-5 shrink-0 text-[#142139]" />
                  </div>
                  <h3 className="font-syne mt-4 break-words text-lg tracking-tight text-[#142139]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#142139]/85">
                    {step.description}
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-1.5 font-mono-tech text-[10px] font-bold tracking-[0.08em] text-[#E91C25]">
                  <span>VERIFICATION GATE {step.num}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* Interactive Before vs. After Toggle */}
        <div className="brutal-border brutal-shadow mt-12 rounded-[4px] bg-[#F1EDE3] p-5 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b-[1.5px] border-[#142139] pb-5 md:flex-row md:items-center">
            <div className="min-w-0">
              <span className="font-mono-tech text-xs font-bold tracking-[0.08em] text-[#E91C25]">
                INTERACTIVE COMPARISON // BEFORE VS. AFTER
              </span>
              <h3 className="font-syne mt-1 text-xl text-[#142139] sm:text-2xl">
                SEE HOW VAGUE REQUESTS BECOME VERIFIED SPECS
              </h3>
            </div>

            {/* Mode Toggle Control */}
            <div className="inline-flex flex-wrap rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-1">
              <button
                type="button"
                onClick={() => setComparisonMode('before')}
                className={`rounded-[2px] px-3 py-2 font-mono-tech text-[11px] font-bold transition-colors sm:px-4 sm:text-xs ${
                  comparisonMode === 'before'
                    ? 'bg-[#F0A0B0] text-[#142139]'
                    : 'bg-[#FFFFFF] text-[#142139]/70 hover:text-[#142139]'
                }`}
              >
                BEFORE: VAGUE MESSAGE
              </button>
              <button
                type="button"
                onClick={() => setComparisonMode('after')}
                className={`rounded-[2px] px-3 py-2 font-mono-tech text-[11px] font-bold transition-colors sm:px-4 sm:text-xs ${
                  comparisonMode === 'after'
                    ? 'bg-[#D4E96F] text-[#142139]'
                    : 'bg-[#FFFFFF] text-[#142139]/70 hover:text-[#142139]'
                }`}
              >
                AFTER: VERIFIED BRIEF
              </button>
            </div>
          </div>

          <div className="mt-6">
            <AnimatePresence mode="wait">
              {comparisonMode === 'before' ? (
                <motion.div
                  key="before"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#F0A0B0] px-2.5 py-0.5 font-mono-tech text-[11px] font-bold text-[#142139]">
                      UNVERIFIED CLIENT MESSAGE
                    </span>
                    <span className="font-mono-tech text-[11px] font-bold text-[#E91C25]">
                      HIGH SCOPE-CREEP RISK
                    </span>
                  </div>
                  <blockquote className="mt-4 border-l-[3px] border-[#E91C25] pl-4 font-editorial text-lg leading-relaxed text-[#142139] sm:text-2xl">
                    &ldquo;Build a modern website quickly for our organic coffee brand. Needs to
                    look clean, work on mobile, and have a store section. Launch ASAP.&rdquo;
                  </blockquote>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {[
                      '4 Vague Adjectives',
                      '0 Calendar Dates',
                      '0 SKU / Gateway Details',
                      '0 Asset Owners',
                    ].map((flag) => (
                      <span
                        key={flag}
                        className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-2.5 py-1 font-mono-tech text-[11px] font-bold text-[#142139]"
                      >
                        {flag}
                      </span>
                    ))}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="after"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#142139] p-5 text-[#F1EDE3] sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-2.5 py-0.5 font-mono-tech text-[11px] font-bold text-[#142139]">
                      BRIEFREADY VERIFIED OUTPUT
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] font-bold text-[#D4E96F]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      100% QUOTE GROUNDED · v1 → v2 READY
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div className="min-w-0 rounded-[2px] border-[1.5px] border-[#FFFFFF]/25 bg-[#1D2E4D] p-3.5">
                      <span className="font-mono-tech text-[10px] font-bold text-[#D4E96F]">
                        CONFIRMED (QUOTED)
                      </span>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#F1EDE3]">
                        Organic coffee brand website, mobile responsiveness, and store section.
                      </p>
                    </div>
                    <div className="min-w-0 rounded-[2px] border-[1.5px] border-[#FFFFFF]/25 bg-[#1D2E4D] p-3.5">
                      <span className="font-mono-tech text-[10px] font-bold text-[#F0A0B0]">
                        MARKED &ldquo;TO BE CONFIRMED&rdquo;
                      </span>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#F1EDE3]">
                        Target launch date, payment gateway, SKU count, visual references, asset owner.
                      </p>
                    </div>
                    <div className="min-w-0 rounded-[2px] border-[1.5px] border-[#FFFFFF]/25 bg-[#1D2E4D] p-3.5">
                      <span className="font-mono-tech text-[10px] font-bold text-[#E91C25]">
                        LIVING BRIEF v1 → v2 DIFF
                      </span>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#F1EDE3]">
                        Paste client reply to auto-promote gaps to Confirmed and save versioned history.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
