/**
 * Three realistic pre-seeded Brief documents inserted into MongoDB Atlas for
 * the Demo Tester account (`tester@briefready.demo`) when its brief count is 0.
 * Prefixed with `_` so Vercel excludes it from serverless route endpoints.
 */

export function buildTesterSeedBriefs(testerUserId) {
  const now = Date.now();

  return [
    {
      userId: testerUserId,
      projectTitle: 'Roast & Root Organic Coffee E-Commerce',
      requestText:
        'Build an organic coffee e-commerce website with single-origin product pages, mobile checkout, and Razorpay integration. Target soft launch: Jan 20, 2027. Need it to look modern and clean.',
      extractedAttachmentText: '',
      version: 2,
      versionHistory: [
        {
          version: 1,
          savedAt: new Date(now - 1000 * 60 * 60 * 24).toISOString(),
          note: 'Initial vague request audit before client confirmed Razorpay & Jan 20 soft launch.',
        },
      ],
      updatedAt: new Date(now - 1000 * 60 * 30),
      analysis: {
        verificationStats: { totalQuoted: 6, verifiedCount: 6, downgradedCount: 0 },
        requirements: [
          {
            id: 'rr-1',
            category: 'Deliverables',
            title: 'Organic Coffee E-Commerce Website',
            status: 'Confirmed',
            exactQuote: 'Build an organic coffee e-commerce website',
            rationale: 'Primary storefront deliverable explicitly stated.',
            quoteVerified: true,
          },
          {
            id: 'rr-2',
            category: 'Features',
            title: 'Single-Origin Product Pages & Mobile Checkout',
            status: 'Confirmed',
            exactQuote: 'with single-origin product pages, mobile checkout,',
            rationale: 'Product page structure and mobile checkout flow are confirmed.',
            quoteVerified: true,
          },
          {
            id: 'rr-3',
            category: 'Features',
            title: 'Razorpay Payment Gateway Integration',
            status: 'Confirmed',
            exactQuote: 'and Razorpay integration.',
            rationale: 'Payment gateway explicitly confirmed in v2 follow-up.',
            quoteVerified: true,
          },
          {
            id: 'rr-4',
            category: 'Dates',
            title: 'Target Soft Launch (Jan 20, 2027)',
            status: 'Confirmed',
            exactQuote: 'Target soft launch: Jan 20, 2027.',
            rationale: 'Concrete calendar launch target provided.',
            quoteVerified: true,
          },
          {
            id: 'rr-5',
            category: 'Constraints',
            title: 'Subjective Visual Direction ("modern", "clean")',
            status: 'Unclear',
            exactQuote: 'Need it to look modern and clean.',
            rationale: 'Visual references, typography, and brand color tokens remain unverified.',
            quoteVerified: true,
          },
          {
            id: 'rr-6',
            category: 'Responsibilities',
            title: 'Product Photography & Roast Copywriting Owner',
            status: 'Missing',
            exactQuote: null,
            rationale: 'Unstated who delivers product photos, roast descriptions, and legal policies.',
            quoteVerified: false,
          },
        ],
        vagueTerms: [
          {
            term: '"modern"',
            exactQuote: 'Need it to look modern and clean.',
            whyVague: 'Subjective style adjective without brand guidelines or 2–3 reference URLs.',
          },
          {
            term: '"clean"',
            exactQuote: 'Need it to look modern and clean.',
            whyVague: 'Layout density and whitespace expectations are undefined.',
          },
        ],
        openDecisions: [
          {
            decision: 'Confirm total initial SKU count and shipping zone rates.',
            impact: 'High',
          },
          {
            decision: 'Assign owner for coffee photography and roast copywriting before Jan 10.',
            impact: 'Medium',
          },
        ],
        briefDraft: {
          projectTitle: 'Roast & Root Organic Coffee E-Commerce',
          summary:
            'Organic coffee e-commerce website featuring single-origin product pages, mobile checkout, and Razorpay integration targeting a Jan 20, 2027 soft launch.',
          confirmedDeliverables: ['Organic coffee e-commerce website'],
          confirmedFeatures: [
            'Single-origin product pages',
            'Mobile checkout',
            'Razorpay integration',
          ],
          constraints: 'To be confirmed',
          timeline: 'Target soft launch: Jan 20, 2027',
          responsibilities: 'To be confirmed',
        },
        checklist: [
          {
            id: 'rr-chk-1',
            task: 'Build organic coffee e-commerce storefront',
            status: 'Confirmed',
            sourceQuote: 'Build an organic coffee e-commerce website',
            done: true,
          },
          {
            id: 'rr-chk-2',
            task: 'Single-origin product pages + mobile checkout + Razorpay',
            status: 'Confirmed',
            sourceQuote: 'with single-origin product pages, mobile checkout, and Razorpay integration.',
            done: true,
          },
          {
            id: 'rr-chk-3',
            task: 'Visual brand guide & layout references ("modern", "clean")',
            status: 'To be confirmed',
            sourceQuote: 'Need it to look modern and clean.',
            done: false,
          },
          {
            id: 'rr-chk-4',
            task: 'Owner for product photography & roast copywriting',
            status: 'To be confirmed',
            sourceQuote: '',
            done: false,
          },
        ],
        clientQuestions: [
          {
            priority: 'HIGH',
            question: 'Who will supply the single-origin photography, roast descriptions, and shipping rate table, and by what date?',
            reason: 'Prevents checkout and catalog launch delays.',
          },
          {
            priority: 'MEDIUM',
            question: 'Can you share 2–3 reference stores that capture what "modern and clean" means for Roast & Root?',
            reason: 'Resolves subjective visual expectations.',
          },
        ],
      },
    },
    {
      userId: testerUserId,
      projectTitle: 'FinTrack Student Budget Mobile App',
      requestText:
        'Build a cross-platform student expense tracker app with UPI SMS parsing, monthly category caps, and a clean UI with fast sync across devices.',
      extractedAttachmentText: '',
      version: 1,
      versionHistory: [],
      updatedAt: new Date(now - 1000 * 60 * 60 * 14),
      analysis: {
        verificationStats: { totalQuoted: 5, verifiedCount: 5, downgradedCount: 0 },
        requirements: [
          {
            id: 'ft-1',
            category: 'Deliverables',
            title: 'Cross-Platform Student Expense Tracker App',
            status: 'Confirmed',
            exactQuote: 'Build a cross-platform student expense tracker app',
            rationale: 'Cross-platform mobile app deliverable is stated.',
            quoteVerified: true,
          },
          {
            id: 'ft-2',
            category: 'Features',
            title: 'UPI SMS Parsing & Monthly Category Caps',
            status: 'Confirmed',
            exactQuote: 'with UPI SMS parsing, monthly category caps,',
            rationale: 'Core budgeting and automated parsing features are named.',
            quoteVerified: true,
          },
          {
            id: 'ft-3',
            category: 'Constraints',
            title: 'Subjective Design ("clean UI")',
            status: 'Unclear',
            exactQuote: 'and a clean UI',
            rationale: 'No Figma file, component density spec, or dark/light mode preference stated.',
            quoteVerified: true,
          },
          {
            id: 'ft-4',
            category: 'Constraints',
            title: 'Unquantified Sync SLA ("fast sync")',
            status: 'Unclear',
            exactQuote: 'with fast sync across devices.',
            rationale: 'No sync latency target, offline-first conflict rule, or backend stack specified.',
            quoteVerified: true,
          },
          {
            id: 'ft-5',
            category: 'Dates',
            title: 'Release Timeline & App Store Review Cutoff',
            status: 'Missing',
            exactQuote: null,
            rationale: 'No target beta date or Play Store / App Store submission schedule provided.',
            quoteVerified: false,
          },
          {
            id: 'ft-6',
            category: 'Constraints',
            title: 'iOS SMS Permission Restrictions',
            status: 'Missing',
            exactQuote: null,
            rationale: 'Apple iOS blocks background SMS inbox reading—alternative manual/CSV flow unaddressed.',
            quoteVerified: false,
          },
        ],
        vagueTerms: [
          {
            term: '"clean UI"',
            exactQuote: 'and a clean UI',
            whyVague: 'Subjective UI expectation without wireframes or design tokens.',
          },
          {
            term: '"fast sync"',
            exactQuote: 'with fast sync across devices.',
            whyVague: 'No measurable latency SLA or offline conflict resolution strategy.',
          },
        ],
        openDecisions: [
          {
            decision: 'Clarify iOS fallback for UPI SMS parsing (since iOS prohibits reading SMS inbox).',
            impact: 'High',
          },
          {
            decision: 'Confirm target launch date and Play Store / App Store developer account ownership.',
            impact: 'High',
          },
        ],
        briefDraft: {
          projectTitle: 'FinTrack Student Budget Mobile App',
          summary:
            'Cross-platform student expense tracker featuring UPI SMS parsing and monthly category caps. UI spec, sync SLA, and launch dates remain To be confirmed.',
          confirmedDeliverables: ['Cross-platform student expense tracker mobile app'],
          confirmedFeatures: ['UPI SMS parsing', 'Monthly category caps'],
          constraints: 'To be confirmed',
          timeline: 'To be confirmed',
          responsibilities: 'To be confirmed',
        },
        checklist: [
          {
            id: 'ft-chk-1',
            task: 'Cross-platform student expense tracker mobile shell',
            status: 'Confirmed',
            sourceQuote: 'Build a cross-platform student expense tracker app',
            done: true,
          },
          {
            id: 'ft-chk-2',
            task: 'Monthly category budget caps & alert thresholds',
            status: 'Confirmed',
            sourceQuote: 'monthly category caps,',
            done: true,
          },
          {
            id: 'ft-chk-3',
            task: 'Confirm iOS alternative for UPI SMS parsing',
            status: 'To be confirmed',
            sourceQuote: 'with UPI SMS parsing,',
            done: false,
          },
          {
            id: 'ft-chk-4',
            task: 'Sync SLA benchmark & target release date',
            status: 'To be confirmed',
            sourceQuote: 'with fast sync across devices.',
            done: false,
          },
        ],
        clientQuestions: [
          {
            priority: 'HIGH',
            question: 'Because iOS restricts automated SMS reading, should iOS users import UPI statements via PDF/notification share or target Android-first for v1?',
            reason: 'Directly impacts feasibility of "cross-platform" + "UPI SMS parsing".',
          },
          {
            priority: 'MEDIUM',
            question: 'What sync latency and offline conflict behavior do you expect for "fast sync", and when is your target beta launch?',
            reason: 'Replaces vague terms with testable engineering criteria.',
          },
        ],
      },
    },
    {
      userId: testerUserId,
      projectTitle: 'MedClinic Appointment Booking Portal',
      requestText:
        'Create a clinic appointment booking portal where patients pick a doctor, choose a slot, and upload past prescriptions before their visit.',
      extractedAttachmentText: '',
      version: 1,
      versionHistory: [],
      updatedAt: new Date(now - 1000 * 60 * 60 * 48),
      analysis: {
        verificationStats: { totalQuoted: 3, verifiedCount: 3, downgradedCount: 0 },
        requirements: [
          {
            id: 'mc-1',
            category: 'Deliverables',
            title: 'Clinic Appointment Booking Portal',
            status: 'Confirmed',
            exactQuote: 'Create a clinic appointment booking portal',
            rationale: 'Core web portal deliverable is explicitly requested.',
            quoteVerified: true,
          },
          {
            id: 'mc-2',
            category: 'Features',
            title: 'Doctor Selection, Slot Picking & Prescription Upload',
            status: 'Confirmed',
            exactQuote: 'where patients pick a doctor, choose a slot, and upload past prescriptions before their visit.',
            rationale: 'Three patient booking workflow steps are clearly stated.',
            quoteVerified: true,
          },
          {
            id: 'mc-3',
            category: 'Constraints',
            title: 'HIPAA / Patient Data Privacy & Encryption Standards',
            status: 'Missing',
            exactQuote: null,
            rationale: 'Prescription uploads involve sensitive medical records; compliance, retention, and encryption rules are missing.',
            quoteVerified: false,
          },
          {
            id: 'mc-4',
            category: 'Responsibilities',
            title: 'Cloud Hosting, Medical Storage Bucket & Admin Moderation',
            status: 'Missing',
            exactQuote: null,
            rationale: 'Unassigned who provisions compliant file storage, clinic staff accounts, and backups.',
            quoteVerified: false,
          },
          {
            id: 'mc-5',
            category: 'Dates',
            title: 'Clinic Go-Live & Staff Training Schedule',
            status: 'Missing',
            exactQuote: null,
            rationale: 'No launch date or doctor calendar onboarding timeline provided.',
            quoteVerified: false,
          },
        ],
        vagueTerms: [
          {
            term: '"upload past prescriptions"',
            exactQuote: 'and upload past prescriptions before their visit.',
            whyVague: 'Missing max file size, allowed formats (PDF/JPEG), retention window, and access control rules.',
          },
        ],
        openDecisions: [
          {
            decision: 'Define healthcare data privacy compliance (HIPAA / DISHA / encrypted S3 retention) for prescription files.',
            impact: 'High',
          },
          {
            decision: 'Confirm hosting account ownership and clinic admin staff responsibilities.',
            impact: 'High',
          },
        ],
        briefDraft: {
          projectTitle: 'MedClinic Appointment Booking Portal',
          summary:
            'Patient appointment booking portal supporting doctor selection, time-slot booking, and pre-visit prescription uploads. Privacy compliance, hosting ownership, and launch timeline remain To be confirmed.',
          confirmedDeliverables: ['Clinic appointment booking portal'],
          confirmedFeatures: [
            'Doctor selection',
            'Appointment time-slot booking',
            'Pre-visit prescription upload',
          ],
          constraints: 'To be confirmed',
          timeline: 'To be confirmed',
          responsibilities: 'To be confirmed',
        },
        checklist: [
          {
            id: 'mc-chk-1',
            task: 'Doctor directory & appointment slot booking flow',
            status: 'Confirmed',
            sourceQuote: 'where patients pick a doctor, choose a slot,',
            done: true,
          },
          {
            id: 'mc-chk-2',
            task: 'Pre-visit prescription file upload endpoint',
            status: 'Confirmed',
            sourceQuote: 'and upload past prescriptions before their visit.',
            done: false,
          },
          {
            id: 'mc-chk-3',
            task: 'HIPAA / medical privacy & file retention policy',
            status: 'To be confirmed',
            sourceQuote: '',
            done: false,
          },
          {
            id: 'mc-chk-4',
            task: 'Hosting infrastructure & clinic admin ownership',
            status: 'To be confirmed',
            sourceQuote: '',
            done: false,
          },
        ],
        clientQuestions: [
          {
            priority: 'HIGH',
            question: 'What patient data privacy/compliance standard (e.g., HIPAA, regional healthcare rules) and retention period govern uploaded prescriptions?',
            reason: 'Essential legal and encryption requirement for medical document storage.',
          },
          {
            priority: 'HIGH',
            question: 'Who owns the cloud hosting/storage accounts, and who manages doctor schedules and clinic admin credentials?',
            reason: 'Clarifies infrastructure and operational responsibilities.',
          },
          {
            priority: 'MEDIUM',
            question: 'Do patients pay a consultation fee during booking or pay at the clinic, and what is your target launch date?',
            reason: 'Determines payment scope and release calendar.',
          },
        ],
      },
    },
  ];
}
