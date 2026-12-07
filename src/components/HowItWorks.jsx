import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, ClipboardList, FileSearch, ShieldAlert, Upload } from 'lucide-react';

const STEPS = [
  {
    num: '01',
    title: '01 PASTE OR ATTACH',
    accent: '#D4E96F',
    icon: Upload,
    description:
      'Drop messy client emails, WhatsApp messages, or a single PNG/JPG/WEBP/PDF screenshot up to 3.0 MB. Processed strictly in browser memory.',
  },
  {
    num: '02',
    title: '02 EXTRACT & QUOTE',
    accent: '#F0A0B0',
    icon: FileSearch,
    description:
      'Every requirement across Deliverables, Features, Constraints, Dates, and Responsibilities is paired with an exact verbatim quote from the source.',
  },
  {
    num: '03',
    title: '03 NO-GUESS AUDIT',
    accent: '#FFFFFF',
    icon: ShieldAlert,
    description:
      'Subjective words ("modern", "quickly", "ASAP") are quarantined as Unclear, while unstated decisions are flagged Missing—never invented.',
  },
  {
    num: '04',
    title: '04 EXPORT & CLARIFY',
    accent: '#D4E96F',
    icon: ClipboardList,
    description:
      'Edit the Confirmed-Only Brief, export to .DOCX / .PDF / .MD, and copy prioritised plain-text client questions in one click.',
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
          <h2 className="font-syne mt-2 text-3xl tracking-tight text-[#142139] sm:text-4xl">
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
                className="brutal-border brutal-shadow flex flex-col justify-between rounded-[4px] bg-[#F1EDE3] p-5"
              >
                <div>
                  <div className="flex items-center justify-between border-b-[1.5px] border-[#142139] pb-3">
                    <span
                      className="rounded-[2px] border-[1.5px] border-[#142139] px-2.5 py-1 font-mono-tech text-xs font-bold text-[#142139]"
                      style={{ backgroundColor: step.accent }}
                    >
                      STEP {step.num}
                    </span>
                    <Icon className="h-5 w-5 text-[#142139]" />
                  </div>
                  <h3 className="font-syne mt-4 text-lg tracking-tight text-[#142139]">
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
        <div className="brutal-border brutal-shadow mt-12 rounded-[4px] bg-[#F1EDE3] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b-[1.5px] border-[#142139] pb-5 md:flex-row md:items-center">
            <div>
              <span className="font-mono-tech text-xs font-bold tracking-[0.08em] text-[#E91C25]">
                INTERACTIVE COMPARISON // BEFORE VS. AFTER
              </span>
              <h3 className="font-syne mt-1 text-2xl text-[#142139]">
                SEE HOW VAGUE REQUESTS BECOME VERIFIED SPECS
              </h3>
            </div>

            {/* Mode Toggle Control */}
            <div className="inline-flex rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-1">
              <button
                type="button"
                onClick={() => setComparisonMode('before')}
                className={`rounded-[2px] px-4 py-2 font-mono-tech text-xs font-bold transition-colors ${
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
                className={`rounded-[2px] px-4 py-2 font-mono-tech text-xs font-bold transition-colors ${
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
                  <blockquote className="mt-4 border-l-[3px] border-[#E91C25] pl-4 font-editorial text-xl leading-relaxed text-[#142139] sm:text-2xl">
                    &ldquo;Build a modern website quickly for our organic coffee brand. Needs to
                    look clean, work on mobile, and have a store section. Launch ASAP.&rdquo;
                  </blockquote>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {['4 Vague Adjectives', '0 Calendar Dates', '0 SKU / Gateway Details', '0 Asset Owners'].map(
                      (flag) => (
                        <span
                          key={flag}
                          className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-2.5 py-1 font-mono-tech text-[11px] font-bold text-[#142139]"
                        >
                          {flag}
                        </span>
                      )
                    )}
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
                      100% QUOTE GROUNDED
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div className="rounded-[2px] border-[1.5px] border-[#FFFFFF]/25 bg-[#1D2E4D] p-3.5">
                      <span className="font-mono-tech text-[10px] font-bold text-[#D4E96F]">
                        CONFIRMED (QUOTED)
                      </span>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#F1EDE3]">
                        Organic coffee brand website, mobile responsiveness, and store section.
                      </p>
                    </div>
                    <div className="rounded-[2px] border-[1.5px] border-[#FFFFFF]/25 bg-[#1D2E4D] p-3.5">
                      <span className="font-mono-tech text-[10px] font-bold text-[#F0A0B0]">
                        MARKED &ldquo;TO BE CONFIRMED&rdquo;
                      </span>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#F1EDE3]">
                        Target launch date, payment gateway, SKU count, visual references, asset owner.
                      </p>
                    </div>
                    <div className="rounded-[2px] border-[1.5px] border-[#FFFFFF]/25 bg-[#1D2E4D] p-3.5">
                      <span className="font-mono-tech text-[10px] font-bold text-[#E91C25]">
                        CLIENT CLARIFICATION PACK
                      </span>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#F1EDE3]">
                        5 prioritised HIGH / MEDIUM plain-text questions ready to send before coding.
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
