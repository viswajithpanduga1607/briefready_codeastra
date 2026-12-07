import { motion } from 'framer-motion';
import { Code2, Cpu, FileCheck, Users } from 'lucide-react';

const TEAM_MEMBERS = [
  {
    id: 'FTS-01',
    name: 'Viswajith Reddy Panduga',
    role: 'Team Leader, AI & Backend Developer',
    badgeColor: '#D4E96F',
    icon: Cpu,
    contribution:
      'Gemini extraction pipeline, No-Guess quote verifier, BYOK & failover architecture, Vercel deployment',
  },
  {
    id: 'FTS-02',
    name: 'Kanna Vamshi Krishna',
    role: 'Frontend & UX Developer',
    badgeColor: '#F0A0B0',
    icon: Code2,
    contribution:
      'Kinetic editorial UI, split-screen review workspace, inline brief editor, client-side multi-format exports',
  },
  {
    id: 'FTS-03',
    name: 'Charan Teja',
    role: 'Research, Testing & Documentation Lead',
    badgeColor: '#FFFFFF',
    icon: FileCheck,
    contribution:
      'Freelancer user feedback, vague-prompt edge cases, Round 2 technical PDF & disclosures',
  },
];

/**
 * Team & Project Overview section ([ 04 ] // ABOUT & TEAM FTS.19) for
 * CodeAstra India 2026 (We Code Coders) by NIAT 2nd Year builders.
 */
export default function AboutSection() {
  return (
    <section
      id="about"
      className="scroll-mt-16 overflow-x-clip border-b-[1.5px] border-[#142139] bg-[#F1EDE3] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-10 flex flex-col justify-between gap-4 border-b-[1.5px] border-[#142139] pb-6 md:flex-row md:items-end">
          <div>
            <span className="font-mono-tech text-xs font-bold tracking-[0.12em] text-[#E91C25]">
              [ 04 ] // ABOUT &amp; TEAM FTS.19
            </span>
            <h2 className="font-syne mt-2 text-3xl tracking-tight text-[#142139] sm:text-4xl">
              BUILT FOR CODEASTRA INDIA 2026
            </h2>
          </div>

          <div className="inline-flex items-center gap-2 rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-3.5 py-2 font-mono-tech text-xs font-bold text-[#142139]">
            <Users className="h-4 w-4 text-[#E91C25]" />
            <span>TEAM FTS.19 · NIAT · 2ND YEAR</span>
          </div>
        </div>

        {/* Project Overview Banner */}
        <div className="brutal-border brutal-shadow mb-10 rounded-[4px] bg-[#FFFFFF] p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <span className="inline-block rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-2.5 py-0.5 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#142139]">
                WE CODE CODERS · INDEPENDENT BUILDER CULTURE
              </span>
              <h3 className="font-syne mt-3 text-2xl text-[#142139]">
                WHY WE BUILT BRIEFREADY
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#142139]/90 sm:text-base">
                Freelancers and student builders lose days to ambiguous client messages—shipping
                features that were never agreed upon or guessing hidden requirements. BriefReady
                turns raw client prompts and screenshots into a verifiable specification gate: every
                requirement is tied to a verbatim quote, unstated decisions stay strictly marked{' '}
                <strong>&ldquo;To be confirmed&rdquo;</strong>, and nothing is saved on a server.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:col-span-4">
              <div className="min-w-0 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] p-3.5 sm:p-4">
                <span className="font-mono-tech text-[10px] font-bold text-[#142139]/75">
                  TRACK
                </span>
                <p className="font-syne mt-1 text-sm text-[#142139] sm:text-base">
                  CODEASTRA 2026
                </p>
              </div>
              <div className="min-w-0 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] p-3.5 sm:p-4">
                <span className="font-mono-tech text-[10px] font-bold text-[#142139]/75">
                  COHORT
                </span>
                <p className="font-syne mt-1 text-sm text-[#142139] sm:text-base">
                  NIAT · 2ND YR
                </p>
              </div>
              <div className="min-w-0 rounded-[2px] border-[1.5px] border-[#142139] bg-[#142139] p-3.5 text-[#F1EDE3] sm:p-4">
                <span className="font-mono-tech text-[10px] font-bold text-[#D4E96F]">
                  PRIVACY
                </span>
                <p className="font-syne mt-1 text-sm sm:text-base">ZERO STORAGE</p>
              </div>
              <div className="min-w-0 rounded-[2px] border-[1.5px] border-[#142139] bg-[#E91C25] p-3.5 text-[#FFFFFF] sm:p-4">
                <span className="font-mono-tech text-[10px] font-bold text-[#F1EDE3]">
                  RULE
                </span>
                <p className="font-syne mt-1 text-sm sm:text-base">NO GUESSING</p>
              </div>
            </div>
          </div>
        </div>

        {/* Team Member Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {TEAM_MEMBERS.map((member, idx) => {
            const Icon = member.icon;
            return (
              <motion.article
                key={member.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.3, delay: idx * 0.06 }}
                className="brutal-border brutal-shadow flex flex-col justify-between rounded-[4px] bg-[#FFFFFF] p-6"
              >
                <div>
                  <div className="flex items-center justify-between border-b-[1.5px] border-[#142139] pb-3.5">
                    <span
                      className="rounded-[2px] border-[1.5px] border-[#142139] px-2.5 py-0.5 font-mono-tech text-[11px] font-bold text-[#142139]"
                      style={{ backgroundColor: member.badgeColor }}
                    >
                      {member.id}
                    </span>
                    <Icon className="h-5 w-5 text-[#E91C25]" />
                  </div>

                  <h3 className="font-syne mt-4 text-xl tracking-tight text-[#142139]">
                    {member.name}
                  </h3>
                  <p className="mt-1 font-mono-tech text-[11px] font-bold tracking-[0.04em] text-[#E91C25]">
                    {member.role}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#142139]/85">
                    {member.contribution}
                  </p>
                </div>

                <div className="mt-5 border-t-[1.5px] border-[#142139]/20 pt-3 font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]/70">
                  TEAM FTS.19 · NIAT 2ND YEAR
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
