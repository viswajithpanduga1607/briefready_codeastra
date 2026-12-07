/**
 * Sample client request and pre-populated verified audit output for BriefReady.
 * Ensures the live workspace is immediately interactive on first page load.
 */

export const SAMPLE_REQUEST_TEXT =
  'Build a modern website quickly for our organic coffee brand. Needs to look clean, work on mobile, and have a store section. Launch ASAP.';

export const SAMPLE_EXTRACTED_ATTACHMENT_TEXT =
  'No attachment uploaded yet. Drop a PNG, JPG, WEBP screenshot or PDF brief above to inspect extracted in-memory text before running verification.';

export const SAMPLE_AUDIT_RESULT = {
  projectTitle: 'Organic Coffee Brand Website & Store',
  verdictSummary: '2 Confirmed · 4 Unclear · 4 Missing — Do not start build until 4 blockers are confirmed.',
  verifiedQuotesRatio: '100% QUOTES VERIFIED',
  auditItems: [
    {
      id: 'req-1',
      category: 'Deliverables',
      status: 'Confirmed',
      title: 'Public Website for Organic Coffee Brand',
      summary: 'Client explicitly requests a website deliverable tailored to an organic coffee brand.',
      quote: '"Build a modern website quickly for our organic coffee brand."',
    },
    {
      id: 'req-2',
      category: 'Features',
      status: 'Confirmed',
      title: 'Mobile-Responsive Layout & Store Section',
      summary: 'Responsive mobile compatibility and an online store section are explicitly stated.',
      quote: '"work on mobile, and have a store section."',
    },
    {
      id: 'req-3',
      category: 'Constraints',
      status: 'Unclear',
      title: 'Visual Aesthetic ("modern", "clean")',
      summary: 'Subjective style adjectives without brand guidelines, typography, color palette, or reference URLs.',
      quote: '"Build a modern website... Needs to look clean"',
    },
    {
      id: 'req-4',
      category: 'Dates',
      status: 'Unclear',
      title: 'Delivery Timeline ("quickly", "ASAP")',
      summary: 'Urgency is expressed without a target calendar launch date, milestone schedule, or review window.',
      quote: '"Build a modern website quickly... Launch ASAP."',
    },
    {
      id: 'req-5',
      category: 'Features',
      status: 'Unclear',
      title: 'Storefront Scope & Checkout Architecture',
      summary: '"Store section" does not specify SKU count, cart/checkout flow, payment gateway, or shipping zones.',
      quote: '"have a store section."',
    },
    {
      id: 'req-6',
      category: 'Deliverables',
      status: 'Unclear',
      title: 'Page Count & Information Architecture',
      summary: 'Exact number of pages (Home, Story, Roasts, Wholesale, Contact) is not enumerated.',
      quote: '"Build a modern website... for our organic coffee brand."',
    },
    {
      id: 'req-7',
      category: 'Constraints',
      status: 'Missing',
      title: 'Budget Band & Hosting Environment',
      summary: 'No budget ceiling, hosting preference (Vercel, Shopify, custom), or domain ownership details provided.',
      quote: 'NO VERBATIM QUOTE IN SOURCE — FLAGGED AS MISSING',
    },
    {
      id: 'req-8',
      category: 'Responsibilities',
      status: 'Missing',
      title: 'Copywriting, Product Photography & Brand Assets',
      summary: 'Unstated whether the client supplies roast photos, product descriptions, logo files, and legal policies.',
      quote: 'NO VERBATIM QUOTE IN SOURCE — FLAGGED AS MISSING',
    },
    {
      id: 'req-9',
      category: 'Features',
      status: 'Missing',
      title: 'Payment Processor, Tax & Order Fulfillment',
      summary: 'No mention of Stripe/Razorpay integration, GST/tax rules, or order notification workflow.',
      quote: 'NO VERBATIM QUOTE IN SOURCE — FLAGGED AS MISSING',
    },
    {
      id: 'req-10',
      category: 'Dates',
      status: 'Missing',
      title: 'Content Handoff & UAT Sign-off Deadline',
      summary: 'No date set for when brand assets will be delivered or who signs off before launch.',
      quote: 'NO VERBATIM QUOTE IN SOURCE — FLAGGED AS MISSING',
    },
  ],
  vagueTerms: [
    {
      term: '"modern"',
      issue: 'Subjective visual direction—needs 2–3 reference sites and brand style guide.',
    },
    {
      term: '"quickly"',
      issue: 'Unbounded speed expectation—risks scope conflict without sprint dates.',
    },
    {
      term: '"clean"',
      issue: 'Layout density and whitespace preferences are undefined.',
    },
    {
      term: '"ASAP"',
      issue: 'No hard launch date, blackout window, or phased MVP cutoff.',
    },
  ],
  briefFields: {
    projectName: 'Organic Coffee Brand Website & Store',
    clientObjective: 'Launch a mobile-compatible website with an integrated store section for an organic coffee brand.',
    targetLaunchDate: 'To be confirmed',
    budgetAndPlatform: 'To be confirmed',
    designDirection: 'To be confirmed',
    storePaymentAndShipping: 'To be confirmed',
    contentAndAssetOwner: 'To be confirmed',
    acceptanceCriteria: 'Responsive mobile layout verified across viewports; confirmed store checkout flow prior to launch.',
  },
  checklist: [
    {
      id: 'chk-1',
      label: 'Mobile-responsive marketing website for organic coffee brand',
      status: 'Confirmed',
      done: true,
    },
    {
      id: 'chk-2',
      label: 'Dedicated online store section accessible on mobile devices',
      status: 'Confirmed',
      done: true,
    },
    {
      id: 'chk-3',
      label: 'Exact visual direction, brand colors & typography ("modern", "clean")',
      status: 'To be confirmed',
      done: false,
    },
    {
      id: 'chk-4',
      label: 'Target calendar launch date & content handoff deadline ("quickly", "ASAP")',
      status: 'To be confirmed',
      done: false,
    },
    {
      id: 'chk-5',
      label: 'SKU count, payment gateway, tax rules & shipping regions for store',
      status: 'To be confirmed',
      done: false,
    },
    {
      id: 'chk-6',
      label: 'Owner for product photography, roast copywriting & domain/hosting',
      status: 'To be confirmed',
      done: false,
    },
  ],
  clientQuestions: [
    {
      id: 'q-1',
      priority: 'HIGH',
      question:
        'What is your hard target launch date (calendar date), and are you open to a Phase 1 landing page before the full store if timelines are tight?',
    },
    {
      id: 'q-2',
      priority: 'HIGH',
      question:
        'How many coffee products/SKUs will launch in the store section, and which payment gateway (e.g., Razorpay, Stripe, Shopify Checkout) and shipping regions must be supported?',
    },
    {
      id: 'q-3',
      priority: 'HIGH',
      question:
        'Who is responsible for delivering the logo files, organic certifications, product photography, and product copy—and by what date will they be ready?',
    },
    {
      id: 'q-4',
      priority: 'MEDIUM',
      question:
        'What budget band and hosting/CMS platform (custom React/Vercel, Shopify, WooCommerce) should we scope this build within?',
    },
    {
      id: 'q-5',
      priority: 'MEDIUM',
      question:
        'Can you share 2–3 reference websites that reflect what "modern" and "clean" mean for your coffee brand?',
    },
  ],
};
