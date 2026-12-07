/**
 * Sample client request and pre-populated verified audit output for BriefReady.
 * Mirrors the exact JSON contract returned by POST /api/analyze so the workspace
 * works seamlessly on initial load and after live serverless scans.
 */

export const SAMPLE_REQUEST_TEXT =
  'Build a modern website quickly for our organic coffee brand. Needs to look clean, work on mobile, and have a store section. Launch ASAP.';

export const SAMPLE_EXTRACTED_ATTACHMENT_TEXT =
  'No attachment uploaded yet. Attach a PNG, JPG, WEBP screenshot or PDF brief (<= 3.0 MB) and run a scan to inspect extracted attachment text.';

export const SAMPLE_API_RESPONSE = {
  extractedAttachmentText: '',
  keySource: 'shared',
  verificationStats: {
    totalQuoted: 6,
    verifiedCount: 6,
    downgradedCount: 0,
  },
  analysis: {
    requirements: [
      {
        id: 'req-1',
        category: 'Deliverables',
        title: 'Public Website for Organic Coffee Brand',
        status: 'Confirmed',
        exactQuote: 'Build a modern website quickly for our organic coffee brand.',
        rationale: 'Client explicitly requests a website deliverable tailored to an organic coffee brand.',
        quoteVerified: true,
      },
      {
        id: 'req-2',
        category: 'Features',
        title: 'Mobile-Responsive Layout & Store Section',
        status: 'Confirmed',
        exactQuote: 'work on mobile, and have a store section.',
        rationale: 'Mobile compatibility and a store section are explicitly stated.',
        quoteVerified: true,
      },
      {
        id: 'req-3',
        category: 'Constraints',
        title: 'Visual Aesthetic ("modern", "clean")',
        status: 'Unclear',
        exactQuote: 'Needs to look clean',
        rationale: 'Subjective style adjectives without brand guidelines, typography, color palette, or reference URLs.',
        quoteVerified: true,
      },
      {
        id: 'req-4',
        category: 'Dates',
        title: 'Delivery Timeline ("quickly", "ASAP")',
        status: 'Unclear',
        exactQuote: 'Launch ASAP.',
        rationale: 'Urgency is expressed without a target calendar launch date, milestone schedule, or review window.',
        quoteVerified: true,
      },
      {
        id: 'req-5',
        category: 'Features',
        title: 'Storefront Scope & Checkout Architecture',
        status: 'Unclear',
        exactQuote: 'have a store section.',
        rationale: '"Store section" does not specify SKU count, cart/checkout flow, payment gateway, or shipping zones.',
        quoteVerified: true,
      },
      {
        id: 'req-6',
        category: 'Deliverables',
        title: 'Page Count & Information Architecture',
        status: 'Unclear',
        exactQuote: 'Build a modern website quickly for our organic coffee brand.',
        rationale: 'Exact number of pages (Home, Story, Roasts, Wholesale, Contact) is not enumerated.',
        quoteVerified: true,
      },
      {
        id: 'req-7',
        category: 'Constraints',
        title: 'Budget Band & Hosting Environment',
        status: 'Missing',
        exactQuote: null,
        rationale: 'No budget ceiling, hosting preference (Vercel, Shopify, custom), or domain ownership details provided.',
        quoteVerified: false,
      },
      {
        id: 'req-8',
        category: 'Responsibilities',
        title: 'Copywriting, Product Photography & Brand Assets',
        status: 'Missing',
        exactQuote: null,
        rationale: 'Unstated whether the client supplies roast photos, product descriptions, logo files, and legal policies.',
        quoteVerified: false,
      },
      {
        id: 'req-9',
        category: 'Features',
        title: 'Payment Processor, Tax & Order Fulfillment',
        status: 'Missing',
        exactQuote: null,
        rationale: 'No mention of Stripe/Razorpay integration, GST/tax rules, or order notification workflow.',
        quoteVerified: false,
      },
      {
        id: 'req-10',
        category: 'Dates',
        title: 'Content Handoff & UAT Sign-off Deadline',
        status: 'Missing',
        exactQuote: null,
        rationale: 'No date set for when brand assets will be delivered or who signs off before launch.',
        quoteVerified: false,
      },
    ],
    vagueTerms: [
      {
        term: '"modern"',
        exactQuote: 'Build a modern website quickly for our organic coffee brand.',
        whyVague: 'Subjective visual direction—needs 2–3 reference sites and a brand style guide.',
      },
      {
        term: '"quickly"',
        exactQuote: 'Build a modern website quickly for our organic coffee brand.',
        whyVague: 'Unbounded speed expectation—risks scope conflict without calendar milestones.',
      },
      {
        term: '"clean"',
        exactQuote: 'Needs to look clean',
        whyVague: 'Layout density, imagery style, and whitespace expectations are undefined.',
      },
      {
        term: '"ASAP"',
        exactQuote: 'Launch ASAP.',
        whyVague: 'No hard launch date, blackout window, or phased MVP cutoff.',
      },
    ],
    openDecisions: [
      {
        decision: 'Confirm exact SKU count, payment gateway (Razorpay/Stripe), and shipping zones for the store section.',
        impact: 'High',
      },
      {
        decision: 'Lock calendar target launch date and phased MVP cutoff in place of "quickly" / "ASAP".',
        impact: 'High',
      },
      {
        decision: 'Assign owner for product photography, roast copywriting, and brand visual assets.',
        impact: 'Medium',
      },
    ],
    briefDraft: {
      projectTitle: 'Organic Coffee Brand Website & Store',
      summary:
        'Build a mobile-compatible website with an integrated store section for an organic coffee brand. Visual style, timeline, and commerce integrations remain To be confirmed.',
      confirmedDeliverables: [
        'Public website for organic coffee brand',
        'Integrated online store section',
      ],
      confirmedFeatures: [
        'Mobile-responsive layout across phone and desktop viewports',
        'Store section entry point',
      ],
      constraints: 'To be confirmed',
      timeline: 'To be confirmed',
      responsibilities: 'To be confirmed',
    },
    checklist: [
      {
        id: 'chk-1',
        task: 'Mobile-responsive marketing website for organic coffee brand',
        status: 'Confirmed',
        sourceQuote: 'Build a modern website quickly for our organic coffee brand.',
        done: true,
      },
      {
        id: 'chk-2',
        task: 'Dedicated online store section accessible on mobile devices',
        status: 'Confirmed',
        sourceQuote: 'work on mobile, and have a store section.',
        done: true,
      },
      {
        id: 'chk-3',
        task: 'Exact visual direction, brand colors & typography ("modern", "clean")',
        status: 'To be confirmed',
        sourceQuote: 'Needs to look clean',
        done: false,
      },
      {
        id: 'chk-4',
        task: 'Target calendar launch date & content handoff deadline ("quickly", "ASAP")',
        status: 'To be confirmed',
        sourceQuote: 'Launch ASAP.',
        done: false,
      },
      {
        id: 'chk-5',
        task: 'SKU count, payment gateway, tax rules & shipping regions for store',
        status: 'To be confirmed',
        sourceQuote: 'have a store section.',
        done: false,
      },
      {
        id: 'chk-6',
        task: 'Owner for product photography, roast copywriting & domain/hosting',
        status: 'To be confirmed',
        sourceQuote: '',
        done: false,
      },
    ],
    clientQuestions: [
      {
        priority: 'HIGH',
        question:
          'What is your hard target launch date (calendar date), and are you open to a Phase 1 landing page before the full store if timelines are tight?',
        reason: 'Replaces "quickly" and "ASAP" with verifiable milestone commitments.',
      },
      {
        priority: 'HIGH',
        question:
          'How many coffee products/SKUs will launch in the store section, and which payment gateway (e.g., Razorpay, Stripe, Shopify Checkout) and shipping regions must be supported?',
        reason: 'Defines e-commerce architecture before development begins.',
      },
      {
        priority: 'HIGH',
        question:
          'Who is responsible for delivering the logo files, organic certifications, product photography, and product copy—and by what date will they be ready?',
        reason: 'Prevents launch delays caused by unowned content assets.',
      },
      {
        priority: 'MEDIUM',
        question:
          'What budget band and hosting/CMS platform (custom React/Vercel, Shopify, WooCommerce) should we scope this build within?',
        reason: 'Establishes technical and commercial boundaries.',
      },
      {
        priority: 'MEDIUM',
        question:
          'Can you share 2–3 reference websites that reflect what "modern" and "clean" mean for your coffee brand?',
        reason: 'Translates subjective design adjectives into concrete visual references.',
      },
    ],
  },
};
