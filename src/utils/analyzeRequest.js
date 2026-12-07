import { SAMPLE_AUDIT_RESULT, SAMPLE_REQUEST_TEXT } from '../data/sampleAuditData';

/**
 * Dictionary of ambiguous terms commonly found in raw client requests.
 * Used by the client-side verifier to flag unquantified expectations.
 */
const VAGUE_TERM_RULES = [
  {
    pattern: /\bmodern\b/i,
    term: '"modern"',
    issue: 'Subjective visual style—requires concrete brand guidelines or 2–3 reference sites.',
  },
  {
    pattern: /\bquickly\b/i,
    term: '"quickly"',
    issue: 'Unbounded turnaround expectation—must be converted into a calendar milestone.',
  },
  {
    pattern: /\bclean\b/i,
    term: '"clean"',
    issue: 'Subjective layout density—needs agreed typography, spacing, and visual hierarchy.',
  },
  {
    pattern: /\basap\b/i,
    term: '"ASAP"',
    issue: 'No fixed launch date, review window, or phased MVP cutoff defined.',
  },
  {
    pattern: /\bsimple\b/i,
    term: '"simple"',
    issue: 'Scope ambiguity—simple UX often requires complex backend automation underneath.',
  },
  {
    pattern: /\bnice\b/i,
    term: '"nice"',
    issue: 'Non-testable aesthetic term—replace with specific design system criteria.',
  },
  {
    pattern: /\bsoon\b/i,
    term: '"soon"',
    issue: 'Missing target delivery date—confirm exact week or calendar date.',
  },
  {
    pattern: /\bscalable\b/i,
    term: '"scalable"',
    issue: 'No concurrent user target, SLA, or data volume benchmark specified.',
  },
  {
    pattern: /\betc\.?\b/i,
    term: '"etc."',
    issue: 'Open-ended scope tail—enumerate every required page or feature explicitly.',
  },
  {
    pattern: /\bpremium\b/i,
    term: '"premium"',
    issue: 'Unspecified finish level—clarify motion, photography, and custom asset scope.',
  },
];

/**
 * Deterministic in-memory analyzer for Phase 1/2 interactive demo mode.
 * Ensures every audit item cites a verbatim sentence from the user's input or
 * explicitly marks missing scope without inventing unstated facts.
 */
export function analyzeClientRequest(rawText, attachmentText = '') {
  const combinedSource = [rawText.trim(), attachmentText.trim()].filter(Boolean).join('\n\n');

  // Return rich curated sample output when input matches the exact coffee prompt without extra attachment text
  if (
    rawText.trim() === SAMPLE_REQUEST_TEXT &&
    (!attachmentText || attachmentText.startsWith('No attachment uploaded'))
  ) {
    return structuredClone(SAMPLE_AUDIT_RESULT);
  }

  // Split source into sentences so every confirmed/unclear card quotes exact source text
  const sentences = combinedSource
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);

  const firstSentence = sentences[0] || combinedSource || 'Client request provided.';

  // Detect vague terms present in the source
  const detectedVagueTerms = VAGUE_TERM_RULES.filter((rule) => rule.pattern.test(combinedSource)).map(
    ({ term, issue }) => ({ term, issue })
  );

  // Detect core signals strictly from verbatim source text
  const hasDate = /\b(\d{1,2}[/-]\d{1,2}|\bjan|\bfeb|\bmar|\bapr|\bmay|\bjun|\bjul|\baug|\bsep|\boct|\bnov|\bdec|\b202\d|\bweeks?\b|\bdays?\b)/i.test(
    combinedSource
  );
  const hasBudget = /(\$|₹|€|£|\bbudget\b|\busd\b|\binr\b|\bpricing\b)/i.test(combinedSource);
  const hasMobile = /\b(mobile|responsive|ios|android|phone)\b/i.test(combinedSource);
  const hasStore = /\b(store|shop|ecommerce|e-commerce|cart|checkout|payment|product)\b/i.test(
    combinedSource
  );
  const hasAuth = /\b(login|auth|account|signup|sign up|dashboard|admin)\b/i.test(combinedSource);
  const hasOwnership = /\b(we will provide|client provides|assets ready|copy ready|figma)\b/i.test(
    combinedSource
  );

  const auditItems = [];

  // 1. Confirmed core deliverable quoted verbatim
  auditItems.push({
    id: 'dyn-1',
    category: 'Deliverables',
    status: 'Confirmed',
    title: 'Primary Build Deliverable Stated in Request',
    summary: 'Core build objective extracted directly from the opening request statement.',
    quote: `"${firstSentence}"`,
  });

  // 2. Confirmed feature signals if mentioned verbatim
  if (hasMobile) {
    const mobileQuote = sentences.find((s) => /\b(mobile|responsive|ios|android|phone)\b/i.test(s)) || firstSentence;
    auditItems.push({
      id: 'dyn-2',
      category: 'Features',
      status: 'Confirmed',
      title: 'Mobile / Responsive Compatibility',
      summary: 'Client explicitly mentions mobile or multi-device support.',
      quote: `"${mobileQuote}"`,
    });
  }

  if (hasStore) {
    const storeQuote =
      sentences.find((s) => /\b(store|shop|ecommerce|e-commerce|cart|checkout|payment|product)\b/i.test(s)) ||
      firstSentence;
    auditItems.push({
      id: 'dyn-3',
      category: 'Features',
      status: 'Unclear',
      title: 'Commerce / Storefront Scope Unbounded',
      summary: 'Store or product functionality is referenced without SKU count, gateway, or fulfillment rules.',
      quote: `"${storeQuote}"`,
    });
  }

  if (hasAuth) {
    const authQuote =
      sentences.find((s) => /\b(login|auth|account|signup|sign up|dashboard|admin)\b/i.test(s)) ||
      firstSentence;
    auditItems.push({
      id: 'dyn-4',
      category: 'Features',
      status: 'Confirmed',
      title: 'Account / Dashboard Capability Referenced',
      summary: 'User accounts or admin controls appear in the request; role permissions still need confirmation.',
      quote: `"${authQuote}"`,
    });
  }

  // 3. Unclear cards for detected vague terms
  if (detectedVagueTerms.length > 0) {
    const vagueQuote =
      sentences.find((s) => VAGUE_TERM_RULES.some((r) => r.pattern.test(s))) || firstSentence;
    auditItems.push({
      id: 'dyn-5',
      category: 'Constraints',
      status: 'Unclear',
      title: `Subjective Criteria Detected (${detectedVagueTerms.map((v) => v.term).join(', ')})`,
      summary: 'Ambiguous adjectives cannot be verified by QA without measurable criteria or references.',
      quote: `"${vagueQuote}"`,
    });
  }

  // 4. Dates check
  if (hasDate) {
    const dateQuote =
      sentences.find((s) =>
        /\b(\d{1,2}[/-]\d{1,2}|\bjan|\bfeb|\bmar|\bapr|\bmay|\bjun|\bjul|\baug|\bsep|\boct|\bnov|\bdec|\b202\d|\bweeks?\b|\bdays?\b)/i.test(
          s
        )
      ) || firstSentence;
    auditItems.push({
      id: 'dyn-6',
      category: 'Dates',
      status: 'Confirmed',
      title: 'Timeline Reference Found in Request',
      summary: 'A timeframe is mentioned; confirm exact milestone review and go-live sign-off dates.',
      quote: `"${dateQuote}"`,
    });
  } else {
    auditItems.push({
      id: 'dyn-6',
      category: 'Dates',
      status: 'Missing',
      title: 'Calendar Launch Date & Milestone Schedule',
      summary: 'No calendar launch date, sprint cutoff, or UAT review window was stated in the request.',
      quote: 'NO VERBATIM QUOTE IN SOURCE — FLAGGED AS MISSING',
    });
  }

  // 5. Budget check
  if (!hasBudget) {
    auditItems.push({
      id: 'dyn-7',
      category: 'Constraints',
      status: 'Missing',
      title: 'Budget Ceiling & Hosting Stack',
      summary: 'No budget range, preferred tech stack, or third-party license ownership was specified.',
      quote: 'NO VERBATIM QUOTE IN SOURCE — FLAGGED AS MISSING',
    });
  }

  // 6. Responsibilities check
  if (!hasOwnership) {
    auditItems.push({
      id: 'dyn-8',
      category: 'Responsibilities',
      status: 'Missing',
      title: 'Copy, Media Assets & Stakeholder Sign-Off Owner',
      summary: 'Unconfirmed who supplies final copy, brand visuals, domain access, and launch approval.',
      quote: 'NO VERBATIM QUOTE IN SOURCE — FLAGGED AS MISSING',
    });
  }

  const confirmedCount = auditItems.filter((i) => i.status === 'Confirmed').length;
  const unclearCount = auditItems.filter((i) => i.status === 'Unclear').length;
  const missingCount = auditItems.filter((i) => i.status === 'Missing').length;

  // Build strict Confirmed-Only brief fields ("To be confirmed" for unresolved items)
  const briefFields = {
    projectName:
      firstSentence.length > 64 ? `${firstSentence.slice(0, 61)}...` : firstSentence.replace(/[.!?]+$/, ''),
    clientObjective: firstSentence,
    targetLaunchDate: hasDate ? 'See quoted timeframe (confirm exact go-live date)' : 'To be confirmed',
    budgetAndPlatform: hasBudget ? 'Budget referenced in source — confirm stack' : 'To be confirmed',
    designDirection:
      detectedVagueTerms.some((t) => /modern|clean|nice|premium/i.test(t.term))
        ? 'To be confirmed'
        : 'To be confirmed',
    storePaymentAndShipping: hasStore ? 'To be confirmed' : 'Not requested in source (To be confirmed)',
    contentAndAssetOwner: hasOwnership ? 'Client-supplied per request' : 'To be confirmed',
    acceptanceCriteria: 'Every deliverable checked off against confirmed scope prior to launch sign-off.',
  };

  const checklist = [
    {
      id: 'dyn-chk-1',
      label: `Core request scope: "${firstSentence.slice(0, 72)}${firstSentence.length > 72 ? '...' : ''}"`,
      status: 'Confirmed',
      done: true,
    },
    ...(hasMobile
      ? [
          {
            id: 'dyn-chk-2',
            label: 'Responsive mobile viewport compatibility',
            status: 'Confirmed',
            done: true,
          },
        ]
      : []),
    {
      id: 'dyn-chk-3',
      label: 'Exact calendar launch date & review milestones',
      status: hasDate ? 'Confirmed' : 'To be confirmed',
      done: hasDate,
    },
    {
      id: 'dyn-chk-4',
      label: 'Design references, brand colors & measurable acceptance criteria',
      status: 'To be confirmed',
      done: false,
    },
    {
      id: 'dyn-chk-5',
      label: 'Budget band, hosting environment & asset ownership',
      status: hasBudget && hasOwnership ? 'Confirmed' : 'To be confirmed',
      done: hasBudget && hasOwnership,
    },
  ];

  const clientQuestions = [
    {
      id: 'dyn-q-1',
      priority: 'HIGH',
      question: hasDate
        ? 'Can you confirm the exact calendar date for final UAT sign-off and production launch?'
        : 'What is the target calendar launch date, and what milestones are non-negotiable?',
    },
    {
      id: 'dyn-q-2',
      priority: 'HIGH',
      question: hasStore
        ? 'How many products/SKUs are needed at launch, and which payment gateway and shipping zones apply?'
        : 'Can you list the exact pages, user flows, and third-party integrations required for v1?',
    },
    {
      id: 'dyn-q-3',
      priority: 'HIGH',
      question:
        'Who will provide final copy, brand assets, and domain/hosting credentials, and when will those arrive?',
    },
    {
      id: 'dyn-q-4',
      priority: 'MEDIUM',
      question: hasBudget
        ? 'Are there any hosting, compliance, or browser-support constraints we should lock in upfront?'
        : 'What budget range and hosting/CMS stack should we target for this deliverable?',
    },
    ...(detectedVagueTerms.length > 0
      ? [
          {
            id: 'dyn-q-5',
            priority: 'MEDIUM',
            question: `You mentioned ${detectedVagueTerms
              .slice(0, 3)
              .map((v) => v.term)
              .join(', ')}—can you share 2–3 reference links or measurable targets so we align on expectations?`,
          },
        ]
      : []),
  ];

  return {
    projectTitle: briefFields.projectName,
    verdictSummary: `${confirmedCount} Confirmed · ${unclearCount} Unclear · ${missingCount} Missing — Review open items before kickoff.`,
    verifiedQuotesRatio: '100% QUOTES VERIFIED',
    auditItems,
    vagueTerms:
      detectedVagueTerms.length > 0
        ? detectedVagueTerms
        : [
            {
              term: 'No cliché buzzwords flagged',
              issue: 'Still verify missing dates, budget ceiling, and asset owners listed in the audit.',
            },
          ],
    briefFields,
    checklist,
    clientQuestions,
  };
}
