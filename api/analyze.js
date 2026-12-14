import { GoogleGenAI } from '@google/genai';

/**
 * BriefReady Serverless Pipeline — /api/analyze (Pure ES Module)
 * Team FTS.19 (CodeAstra India 2026)
 *
 * Supports two modes in a single Vercel serverless function:
 *   1. Standard Audit (`mode !== "reconcile"`):
 *      - Stage 0: Validate text + optional attachment (<= 3.0 MB: PNG/JPG/WEBP/PDF/Audio)
 *      - Stage 1: Multimodal extraction/transcription via @google/genai inlineData
 *      - Stage 2: Structured JSON extraction via gemini-3.5-flash-lite -> gemini-3.1-flash-lite -> gemini-3.8-flash
 *      - Stage 3: Deterministic non-AI "No-Guess Guarantee" quote audit
 *   2. Living Brief Reconciliation (`mode === "reconcile"`):
 *      - Merges originalSourceText + clientReplyText against previousAnalysis
 *      - Promotes resolved Unclear/Missing items to Confirmed with verbatim quotes
 *      - Runs deterministic quote verification and computes a v1 -> v2 changeLog diff
 */

const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024; // 3.0 MB strict decoded binary cap
const MAX_CANONICAL_SOURCE_CHARS = 40000; // ~10,000 token cap to protect TPM & 30s timeout

const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
]);

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  ...ALLOWED_AUDIO_MIME_TYPES,
]);

const EXTRACTION_OCR_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
const ANALYSIS_MODEL_CASCADE = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
];

/**
 * Locked system instruction governing BriefReady's Stage 2 structured extraction,
 * including multilingual / regional-language quote preservation.
 */
export const BRIEFREADY_SYSTEM_INSTRUCTION = `
You are BriefReady's Requirements & Scope Auditor. Your sole job is to analyze a raw client project request (and any extracted text from a reference attachment) and convert it into a strictly grounded, zero-assumption project brief.

NON-NEGOTIABLE RULES:
1. NEVER GUESS OR INVENT FACTS: Do not assume page counts, tech stacks, budgets, deadlines, content ownership, or features unless explicitly stated in the source text.
2. EXACT VERBATIM QUOTES ONLY: For every item labeled "Confirmed" or "Unclear", "exactQuote" MUST be an exact, character-for-character substring copied directly from the provided source text. Never paraphrase a quote. For "Missing" items, set "exactQuote" to null.
3. FIVE REQUIRED AUDIT CATEGORIES: Evaluate the request across "Deliverables", "Features", "Constraints", "Dates", and "Responsibilities".
4. STRICT STATUS DEFINITIONS:
   - "Confirmed": Explicitly and unambiguously stated in the source text with a verbatim quote.
   - "Unclear": Mentioned in the source text, but relies on subjective/vague wording or lacks actionable specifics (must include the verbatim quote).
   - "Missing": An essential project decision not mentioned anywhere in the source text (exactQuote must be null).
5. VAGUE-TERM & OPEN-DECISION FLAGGING: Flag subjective words (e.g., "modern", "simple", "clean", "fast", "quickly", "ASAP", "user-friendly") with their exact quote and why they create scope risk, plus list unsettled decisions.
6. CONFIRMED-ONLY BRIEF & CHECKLIST: Build "briefDraft" and "checklist" using ONLY items verified as "Confirmed". Every unclear or missing field MUST read strictly "To be confirmed".
7. PRIORITISED CLIENT QUESTIONS: Generate a short, prioritised list of plain-text questions ("HIGH" then "MEDIUM") to copy and send to the client to resolve every Unclear and Missing item.
8. MULTILINGUAL & REGIONAL-LANGUAGE RULE: If the source text or voice transcript contains Indian regional languages or mixed scripts (e.g., Hinglish, Hindi, Telugu, Tamil, Kannada), write all analysis fields ("title", "rationale", "whyVague", "decision", "briefDraft", "checklist" tasks, and "clientQuestions") in clear English, while keeping "exactQuote" and "sourceQuote" as the EXACT original-script / verbatim substring from the source text so deterministic quote verification succeeds without translation mismatch.
`;

/**
 * Standard JSON responseSchema using plain OBJECT/ARRAY/STRING types
 * (no `nullable` flags that can trigger Gemini schema validation errors).
 */
const ANALYSIS_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: [
    'requirements',
    'vagueTerms',
    'openDecisions',
    'briefDraft',
    'checklist',
    'clientQuestions',
  ],
  properties: {
    requirements: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['id', 'category', 'title', 'status', 'exactQuote', 'rationale'],
        properties: {
          id: { type: 'STRING' },
          category: {
            type: 'STRING',
            enum: ['Deliverables', 'Features', 'Constraints', 'Dates', 'Responsibilities'],
          },
          title: { type: 'STRING' },
          status: {
            type: 'STRING',
            enum: ['Confirmed', 'Unclear', 'Missing'],
          },
          exactQuote: { type: 'STRING' },
          rationale: { type: 'STRING' },
        },
      },
    },
    vagueTerms: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['term', 'exactQuote', 'whyVague'],
        properties: {
          term: { type: 'STRING' },
          exactQuote: { type: 'STRING' },
          whyVague: { type: 'STRING' },
        },
      },
    },
    openDecisions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['decision', 'impact'],
        properties: {
          decision: { type: 'STRING' },
          impact: {
            type: 'STRING',
            enum: ['High', 'Medium'],
          },
        },
      },
    },
    briefDraft: {
      type: 'OBJECT',
      required: [
        'projectTitle',
        'summary',
        'confirmedDeliverables',
        'confirmedFeatures',
        'constraints',
        'timeline',
        'responsibilities',
      ],
      properties: {
        projectTitle: { type: 'STRING' },
        summary: { type: 'STRING' },
        confirmedDeliverables: {
          type: 'ARRAY',
          items: { type: 'STRING' },
        },
        confirmedFeatures: {
          type: 'ARRAY',
          items: { type: 'STRING' },
        },
        constraints: { type: 'STRING' },
        timeline: { type: 'STRING' },
        responsibilities: { type: 'STRING' },
      },
    },
    checklist: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['id', 'task', 'status', 'sourceQuote'],
        properties: {
          id: { type: 'STRING' },
          task: { type: 'STRING' },
          status: {
            type: 'STRING',
            enum: ['Confirmed', 'To be confirmed'],
          },
          sourceQuote: { type: 'STRING' },
        },
      },
    },
    clientQuestions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['priority', 'question', 'reason'],
        properties: {
          priority: {
            type: 'STRING',
            enum: ['HIGH', 'MEDIUM'],
          },
          question: { type: 'STRING' },
          reason: { type: 'STRING' },
        },
      },
    },
  },
};

function createHttpError(statusCode, code, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.errorCode = code;
  return err;
}

/**
 * Strips codec parameters (e.g. "audio/webm;codecs=opus" -> "audio/webm") and validates MIME type.
 */
function normalizeMimeType(rawMime) {
  return String(rawMime || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
}

/**
 * Strips optional Data URI prefix and decodes a base64 attachment strictly in memory.
 * Accepts PNG, JPG, WEBP, PDF, and audio (WEBM, MP4, MPEG, WAV, OGG) up to 3.0 MB.
 */
function decodeAndValidateAttachment(attachment) {
  if (!attachment || typeof attachment !== 'object') {
    throw createHttpError(
      400,
      'INVALID_ATTACHMENT_PAYLOAD',
      'Attachment must be an object with { name, mimeType, base64Data }.'
    );
  }

  const { name, mimeType, base64Data } = attachment;
  const cleanMime = normalizeMimeType(mimeType);

  if (!cleanMime || !ALLOWED_MIME_TYPES.has(cleanMime)) {
    throw createHttpError(
      400,
      'UNSUPPORTED_MIME_TYPE',
      `Unsupported attachment MIME type "${mimeType || 'unknown'}". Allowed: PNG, JPG/JPEG, WEBP, PDF, or Audio (WEBM, MP4, MPEG, WAV, OGG).`
    );
  }

  if (typeof base64Data !== 'string' || base64Data.trim().length === 0) {
    throw createHttpError(
      400,
      'EMPTY_ATTACHMENT_DATA',
      'Attachment base64Data is required and must be a non-empty string.'
    );
  }

  const rawBase64 = base64Data.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(rawBase64)) {
    throw createHttpError(
      400,
      'INVALID_BASE64',
      'Attachment base64Data contains invalid base64 characters.'
    );
  }

  const buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.byteLength === 0) {
    throw createHttpError(
      400,
      'EMPTY_ATTACHMENT_BUFFER',
      'Decoded attachment is empty (0 bytes).'
    );
  }

  if (buffer.byteLength > MAX_ATTACHMENT_BYTES) {
    const sizeMb = (buffer.byteLength / (1024 * 1024)).toFixed(2);
    throw createHttpError(
      400,
      'ATTACHMENT_TOO_LARGE',
      `Attachment "${name || 'file'}" is ${sizeMb} MB, exceeding the strict 3.0 MB in-memory limit.`
    );
  }

  return {
    name: typeof name === 'string' && name.trim() ? name.trim() : 'attachment',
    mimeType: cleanMime,
    rawBase64,
  };
}

const PER_ATTEMPT_TIMEOUT_MS = 11000; // Abort hung upstream calls before Vercel's 30s cutoff
const MAX_FAILOVER_ELAPSED_MS = 21000; // Total failover budget across keys & models (< 30s)

function withAttemptTimeout(promise, timeoutMs = PER_ATTEMPT_TIMEOUT_MS) {
  let timerId = null;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      const err = new Error(`Upstream model call timed out after ${Math.round(timeoutMs / 1000)}s.`);
      err.status = 504;
      reject(err);
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId) clearTimeout(timerId);
  });
}

function resolveApiKeyCandidates(req) {
  const headerRaw = req.headers?.['x-gemini-api-key'];
  const userKey = Array.isArray(headerRaw) ? headerRaw[0]?.trim() : headerRaw?.trim();

  // Ordered unique non-empty keys: user BYOK -> GEMINI_API_KEY -> GEMINI_API_KEY_BACKUP
  const seen = new Set();
  const keys = [];
  for (const candidate of [
    userKey,
    process.env.GEMINI_API_KEY?.trim(),
    process.env.GEMINI_API_KEY_BACKUP?.trim(),
  ]) {
    if (candidate && !seen.has(candidate)) {
      seen.add(candidate);
      keys.push(candidate);
    }
  }

  if (keys.length === 0) {
    throw createHttpError(
      400,
      'MISSING_API_KEY',
      "No Gemini API key configured on server. Click 'API KEY' at the top right to paste your own key."
    );
  }

  return {
    keySource: userKey ? 'user' : 'shared',
    hasUserKey: Boolean(userKey),
    keys,
  };
}

function classifyGeminiError(err) {
  const rawStatus = Number(err?.status || err?.statusCode || err?.code);
  const message = String(err?.message || 'Unexpected upstream Gemini error.');
  const lowerMsg = message.toLowerCase();

  if (
    rawStatus === 429 ||
    lowerMsg.includes('quota') ||
    lowerMsg.includes('rate limit') ||
    lowerMsg.includes('resource_exhausted')
  ) {
    return {
      statusCode: 429,
      code: 'QUOTA_EXHAUSTED',
      error: message,
    };
  }

  if (
    rawStatus === 401 ||
    rawStatus === 403 ||
    lowerMsg.includes('api key not valid') ||
    lowerMsg.includes('permission_denied') ||
    lowerMsg.includes('unauthenticated') ||
    lowerMsg.includes('invalid api key')
  ) {
    return {
      statusCode: 401,
      code: 'GEMINI_INVALID_API_KEY',
      error: message,
    };
  }

  if (rawStatus === 400) {
    return {
      statusCode: 400,
      code: 'GEMINI_BAD_REQUEST',
      error: message,
    };
  }

  if (rawStatus === 404 || lowerMsg.includes('not found') || lowerMsg.includes('not supported')) {
    return {
      statusCode: 404,
      code: 'GEMINI_MODEL_NOT_FOUND',
      error: message,
    };
  }

  if (rawStatus === 504 || lowerMsg.includes('timed out') || lowerMsg.includes('deadline expired')) {
    return {
      statusCode: 504,
      code: 'GEMINI_UPSTREAM_TIMEOUT',
      error: message,
    };
  }

  return {
    statusCode: rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500,
    code: 'GEMINI_EXECUTION_FAILED',
    error: message,
  };
}

function isRetryableError(classified, { isUserPrimaryKey }) {
  if (classified.code === 'GEMINI_INVALID_API_KEY') {
    return !isUserPrimaryKey;
  }
  if (classified.code === 'GEMINI_BAD_REQUEST') {
    return false;
  }
  return true;
}

/**
 * Fast zero-sleep failover across unique keys and model tiers.
 * On 429/503, rotates immediately to the backup key and lighter fallback model
 * within a ~6-second ceiling so serverless invocations never stall.
 */
async function executeWithFailover({ keys, hasUserKey, models, runAttempt }) {
  const clients = keys.map((apiKey) => new GoogleGenAI({ apiKey }));
  const startedAt = Date.now();
  const attempted = new Set();

  // Build initial ordered rotation:
  // (key0, model0) -> (key1, model1) -> (key0, model1) -> (key1, model2) -> ...
  const schedule = [];
  for (let m = 0; m < models.length; m += 1) {
    for (let k = 0; k < keys.length; k += 1) {
      const kIdx = (k + m) % keys.length;
      const keyPairId = `${kIdx}:${m}`;
      if (!attempted.has(keyPairId)) {
        attempted.add(keyPairId);
        schedule.push([kIdx, m]);
      }
    }
  }

  let lastError = null;

  for (const [kIdx, mIdx] of schedule) {
    if (lastError && Date.now() - startedAt > MAX_FAILOVER_ELAPSED_MS) {
      break;
    }

    try {
      return await withAttemptTimeout(runAttempt(clients[kIdx], models[mIdx]));
    } catch (err) {
      const classified = classifyGeminiError(err);
      lastError = classified;

      const isUserPrimaryKey = hasUserKey && kIdx === 0;
      if (!isRetryableError(classified, { isUserPrimaryKey })) {
        throw createHttpError(classified.statusCode, classified.code, classified.error);
      }
    }
  }

  if (lastError?.code === 'QUOTA_EXHAUSTED' || lastError?.statusCode === 429) {
    throw createHttpError(
      429,
      'QUOTA_EXHAUSTED',
      "Shared server API keys are currently busy or rate-limited. Click 'API KEY' at the top right to paste your own free Gemini API key and continue immediately."
    );
  }

  throw createHttpError(
    lastError?.statusCode || 500,
    lastError?.code || 'GEMINI_EXECUTION_FAILED',
    lastError?.error || 'All Gemini model attempts failed.'
  );
}

/**
 * Stage 1 — Unified Multimodal Extraction & Voice Transcription via @google/genai inlineData.
 * Extracts text verbatim from PDFs, images, and audio recordings (preserving regional scripts).
 */
async function extractAttachmentTextWithGemini({ rawBase64, mimeType, keys, hasUserKey }) {
  let promptText =
    'Extract ALL visible text from this image verbatim, preserving wording, numbers, dates, and list items. Output only the extracted plain text with no commentary.';

  if (mimeType === 'application/pdf') {
    promptText =
      'Extract ALL visible text from this PDF document verbatim, preserving wording, headings, bullet points, numbers, and dates. Output only the extracted plain text with no commentary.';
  } else if (ALLOWED_AUDIO_MIME_TYPES.has(mimeType)) {
    promptText =
      'Transcribe ALL spoken words in this audio recording verbatim in the original spoken language and script (e.g., English, Hindi, Hinglish, Telugu, Tamil, Kannada). Preserve all numbers, dates, and specific feature names exactly as spoken. Output only the verbatim transcript with no commentary.';
  }

  return executeWithFailover({
    keys,
    hasUserKey,
    models: EXTRACTION_OCR_MODELS,
    runAttempt: async (ai, model) => {
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              { text: promptText },
              {
                inlineData: {
                  mimeType,
                  data: rawBase64,
                },
              },
            ],
          },
        ],
        config: {
          temperature: 0,
          maxOutputTokens: 8192,
        },
      });
      return (response?.text || '').trim();
    },
  });
}

function normalizeForQuoteMatch(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/[\u201C\u201D\u201E\u00AB\u00BB]/g, '"')
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanQuoteCandidate(quote) {
  return normalizeForQuoteMatch(quote)
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/^\.{3}|\.{3}$/g, '')
    .trim();
}

function quoteExistsInSource(quote, normalizedSource, normalizedSourceLower) {
  const candidate = cleanQuoteCandidate(quote);
  if (!candidate || candidate.length < 3) {
    return false;
  }
  if (normalizedSource.includes(candidate)) {
    return true;
  }
  return normalizedSourceLower.includes(candidate.toLowerCase());
}

/**
 * Stage 3 — Deterministic "No-Guess Guarantee" Audit (Non-AI Code).
 * Verifies every exactQuote on Confirmed/Unclear items against canonicalSourceText.
 */
export function verifyQuotesAgainstSource(analysis, canonicalSourceText) {
  const normalizedSource = normalizeForQuoteMatch(canonicalSourceText);
  const normalizedSourceLower = normalizedSource.toLowerCase();

  let totalQuoted = 0;
  let verifiedCount = 0;
  let downgradedCount = 0;

  const requirements = Array.isArray(analysis?.requirements) ? analysis.requirements : [];

  const auditedRequirements = requirements.map((reqItem) => {
    const item = { ...reqItem };

    if (item.status === 'Confirmed' || item.status === 'Unclear') {
      totalQuoted += 1;
      const isVerified = quoteExistsInSource(
        item.exactQuote,
        normalizedSource,
        normalizedSourceLower
      );

      if (isVerified) {
        verifiedCount += 1;
        item.quoteVerified = true;
      } else {
        item.quoteVerified = false;
        if (item.status === 'Confirmed') {
          item.status = 'Unclear';
          item.autoDowngraded = true;
          downgradedCount += 1;
        }
      }
    } else {
      item.exactQuote = null;
      item.quoteVerified = false;
    }

    return item;
  });

  const rawChecklist = Array.isArray(analysis?.checklist) ? analysis.checklist : [];
  const auditedChecklist = rawChecklist.map((chk) => {
    const entry = { ...chk };
    if (entry.status === 'Confirmed') {
      const quoteOk = quoteExistsInSource(
        entry.sourceQuote,
        normalizedSource,
        normalizedSourceLower
      );
      if (!quoteOk) {
        entry.status = 'To be confirmed';
        entry.autoDowngraded = true;
      }
    }
    return entry;
  });

  const hasVerifiedCategory = (category) =>
    auditedRequirements.some(
      (r) => r.category === category && r.status === 'Confirmed' && r.quoteVerified
    );

  const rawBrief = analysis?.briefDraft || {};
  const verifiedDeliverablesCount = auditedRequirements.filter(
    (r) => r.category === 'Deliverables' && r.status === 'Confirmed' && r.quoteVerified
  ).length;
  const verifiedFeaturesCount = auditedRequirements.filter(
    (r) => r.category === 'Features' && r.status === 'Confirmed' && r.quoteVerified
  ).length;

  const auditedBriefDraft = {
    projectTitle: rawBrief.projectTitle?.trim() || 'To be confirmed',
    summary: rawBrief.summary?.trim() || 'To be confirmed',
    confirmedDeliverables:
      verifiedDeliverablesCount > 0 && Array.isArray(rawBrief.confirmedDeliverables)
        ? rawBrief.confirmedDeliverables
        : [],
    confirmedFeatures:
      verifiedFeaturesCount > 0 && Array.isArray(rawBrief.confirmedFeatures)
        ? rawBrief.confirmedFeatures
        : [],
    constraints: hasVerifiedCategory('Constraints')
      ? rawBrief.constraints?.trim() || 'To be confirmed'
      : 'To be confirmed',
    timeline: hasVerifiedCategory('Dates')
      ? rawBrief.timeline?.trim() || 'To be confirmed'
      : 'To be confirmed',
    responsibilities: hasVerifiedCategory('Responsibilities')
      ? rawBrief.responsibilities?.trim() || 'To be confirmed'
      : 'To be confirmed',
  };

  return {
    auditedAnalysis: {
      requirements: auditedRequirements,
      vagueTerms: Array.isArray(analysis?.vagueTerms) ? analysis.vagueTerms : [],
      openDecisions: Array.isArray(analysis?.openDecisions) ? analysis.openDecisions : [],
      briefDraft: auditedBriefDraft,
      checklist: auditedChecklist,
      clientQuestions: Array.isArray(analysis?.clientQuestions) ? analysis.clientQuestions : [],
    },
    verificationStats: {
      totalQuoted,
      verifiedCount,
      downgradedCount,
    },
  };
}

/**
 * Deterministic Living Brief Diff Calculator (`v1 -> v2`).
 * Compares previousAnalysis against newly auditedAnalysis to record every promoted
 * requirement and resolved "To be confirmed" field.
 */
export function computeBriefChangeLog(previousAnalysis, updatedAnalysis) {
  const changeLog = [];
  const prevReqs = Array.isArray(previousAnalysis?.requirements)
    ? previousAnalysis.requirements
    : [];
  const nextReqs = Array.isArray(updatedAnalysis?.requirements) ? updatedAnalysis.requirements : [];

  for (const nextReq of nextReqs) {
    const match = prevReqs.find(
      (p) =>
        (p.id && nextReq.id && p.id === nextReq.id) ||
        p.title?.trim().toLowerCase() === nextReq.title?.trim().toLowerCase()
    );

    if (!match && nextReq.status === 'Confirmed') {
      changeLog.push({
        fieldOrRequirement: nextReq.title,
        oldStatus: 'Missing',
        newStatus: nextReq.status,
        newValue: nextReq.rationale,
        verifiedQuote: nextReq.exactQuote || '',
      });
    } else if (match && match.status !== nextReq.status) {
      changeLog.push({
        fieldOrRequirement: nextReq.title,
        oldStatus: match.status,
        newStatus: nextReq.status,
        newValue: nextReq.rationale,
        verifiedQuote: nextReq.exactQuote || '',
      });
    }
  }

  // Track scalar briefDraft promotions ("To be confirmed" -> concrete confirmed text)
  const prevBrief = previousAnalysis?.briefDraft || {};
  const nextBrief = updatedAnalysis?.briefDraft || {};
  const scalarFields = [
    ['constraints', 'Brief Field: Constraints'],
    ['timeline', 'Brief Field: Timeline'],
    ['responsibilities', 'Brief Field: Responsibilities'],
  ];

  for (const [key, label] of scalarFields) {
    const prevVal = String(prevBrief[key] || 'To be confirmed').trim();
    const nextVal = String(nextBrief[key] || 'To be confirmed').trim();
    if (
      prevVal.toLowerCase().includes('to be confirmed') &&
      !nextVal.toLowerCase().includes('to be confirmed')
    ) {
      changeLog.push({
        fieldOrRequirement: label,
        oldStatus: 'To be confirmed',
        newStatus: 'Confirmed',
        newValue: nextVal,
        verifiedQuote:
          nextReqs.find((r) => r.status === 'Confirmed' && r.exactQuote)?.exactQuote || '',
      });
    }
  }

  // Track checklist promotions ("To be confirmed" -> "Confirmed")
  const prevChk = Array.isArray(previousAnalysis?.checklist) ? previousAnalysis.checklist : [];
  const nextChk = Array.isArray(updatedAnalysis?.checklist) ? updatedAnalysis.checklist : [];
  for (const item of nextChk) {
    const match = prevChk.find(
      (p) =>
        (p.id && item.id && p.id === item.id) ||
        p.task?.trim().toLowerCase() === item.task?.trim().toLowerCase()
    );
    if (
      (!match || match.status === 'To be confirmed') &&
      item.status === 'Confirmed'
    ) {
      changeLog.push({
        fieldOrRequirement: `Checklist: ${item.task}`,
        oldStatus: 'To be confirmed',
        newStatus: 'Confirmed',
        newValue: item.task,
        verifiedQuote: item.sourceQuote || '',
      });
    }
  }

  return changeLog;
}

/**
 * Vercel Serverless Function Entrypoint: POST /api/analyze
 */
export default async function handler(req, res) {
  let currentStage = 'method_check';

  try {
    if (req.method !== 'POST') {
      return res.status(405).json({
        error: `Method ${req.method || 'UNKNOWN'} not allowed. Use POST.`,
        code: 'METHOD_NOT_ALLOWED',
        stage: currentStage,
      });
    }

    currentStage = 'body_validation';
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        throw createHttpError(400, 'INVALID_JSON_BODY', 'Request body must be valid JSON.');
      }
    }

    const mode = typeof body?.mode === 'string' ? body.mode.trim().toLowerCase() : 'analyze';

    currentStage = 'key_resolution';
    const { keySource, hasUserKey, keys } = resolveApiKeyCandidates(req);

    // =========================================================================
    // LIVING BRIEF RECONCILIATION MODE (`mode === "reconcile"`)
    // =========================================================================
    if (mode === 'reconcile') {
      const previousAnalysis = body?.previousAnalysis;
      const originalSourceText =
        typeof body?.originalSourceText === 'string' ? body.originalSourceText.trim() : '';
      const clientReplyText =
        typeof body?.clientReplyText === 'string' ? body.clientReplyText.trim() : '';

      if (!clientReplyText) {
        throw createHttpError(
          400,
          'EMPTY_CLIENT_REPLY',
          'Paste the client follow-up reply before reconciling the brief.'
        );
      }

      if (!previousAnalysis || typeof previousAnalysis !== 'object') {
        throw createHttpError(
          400,
          'MISSING_PREVIOUS_ANALYSIS',
          'previousAnalysis is required for Living Brief reconciliation.'
        );
      }

      let updatedCanonicalSource = [
        originalSourceText,
        `--- CLIENT FOLLOW-UP REPLY ---\n${clientReplyText}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const sourceTruncated = updatedCanonicalSource.length > MAX_CANONICAL_SOURCE_CHARS;
      if (sourceTruncated) {
        updatedCanonicalSource = updatedCanonicalSource.slice(0, MAX_CANONICAL_SOURCE_CHARS);
      }

      currentStage = 'stage_2_reconcile_extraction';
      const rawReconciled = await executeWithFailover({
        keys,
        hasUserKey,
        models: ANALYSIS_MODEL_CASCADE,
        runAttempt: async (ai, model) => {
          const response = await ai.models.generateContent({
            model,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `Reconcile the previous brief audit with the new client follow-up reply.
INSTRUCTIONS FOR RECONCILIATION:
1. Review PREVIOUS_ANALYSIS alongside UPDATED_CANONICAL_SOURCE (which includes "--- CLIENT FOLLOW-UP REPLY ---").
2. Promote any "Unclear" or "Missing" requirement that is now clearly answered in the client's reply to "Confirmed", using an EXACT verbatim substring from the client's reply (or original source) in "exactQuote".
3. Preserve existing "Confirmed" requirements and their verified quotes. Keep unresolved items as "Unclear" or "Missing".
4. Update "briefDraft" and "checklist" so resolved "To be confirmed" fields are replaced with the newly confirmed facts, while anything still unanswered stays strictly "To be confirmed".
5. Remove resolved questions from "clientQuestions" and keep only questions for remaining Unclear/Missing items.

PREVIOUS_ANALYSIS:
${JSON.stringify(previousAnalysis)}

UPDATED_CANONICAL_SOURCE:
---
${updatedCanonicalSource}
---`,
                  },
                ],
              },
            ],
            config: {
              systemInstruction: BRIEFREADY_SYSTEM_INSTRUCTION,
              temperature: 0.1,
              maxOutputTokens: 8192,
              responseMimeType: 'application/json',
              responseSchema: ANALYSIS_RESPONSE_SCHEMA,
            },
          });

          const jsonText = response?.text;
          if (!jsonText) {
            throw new Error('Gemini returned an empty reconciliation payload.');
          }

          return JSON.parse(jsonText);
        },
      });

      currentStage = 'stage_3_reconcile_verification';
      const { auditedAnalysis, verificationStats } = verifyQuotesAgainstSource(
        rawReconciled,
        updatedCanonicalSource
      );

      const changeLog = computeBriefChangeLog(previousAnalysis, auditedAnalysis);

      return res.status(200).json({
        analysis: auditedAnalysis,
        verificationStats,
        sourceTruncated,
        changeLog,
        updatedCanonicalSource,
        keySource,
      });
    }

    // =========================================================================
    // STANDARD AUDIT MODE (`mode === "analyze"`)
    // =========================================================================
    const requestText = typeof body?.requestText === 'string' ? body.requestText.trim() : '';
    const attachment = body?.attachment || null;

    if (!requestText && !attachment) {
      throw createHttpError(
        400,
        'EMPTY_REQUEST',
        'Provide either requestText or a valid attachment to analyze.'
      );
    }

    let extractedAttachmentText = '';
    if (attachment) {
      currentStage = 'attachment_validation';
      const validated = decodeAndValidateAttachment(attachment);

      currentStage = 'stage_1_attachment_extraction';
      extractedAttachmentText = await extractAttachmentTextWithGemini({
        rawBase64: validated.rawBase64,
        mimeType: validated.mimeType,
        keys,
        hasUserKey,
      });
    }

    let canonicalSourceText = [
      requestText ? `CLIENT REQUEST TEXT:\n${requestText}` : '',
      extractedAttachmentText ? `ATTACHMENT TEXT:\n${extractedAttachmentText}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    if (!canonicalSourceText.trim()) {
      throw createHttpError(
        400,
        'NO_EXTRACTABLE_TEXT',
        'No readable text could be extracted from the request or uploaded attachment.'
      );
    }

    const sourceTruncated = canonicalSourceText.length > MAX_CANONICAL_SOURCE_CHARS;
    if (sourceTruncated) {
      canonicalSourceText = canonicalSourceText.slice(0, MAX_CANONICAL_SOURCE_CHARS);
    }

    currentStage = 'stage_2_structured_extraction';
    const rawAnalysis = await executeWithFailover({
      keys,
      hasUserKey,
      models: ANALYSIS_MODEL_CASCADE,
      runAttempt: async (ai, model) => {
        const response = await ai.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Audit the following canonical client source text strictly according to your schema and No-Guess rules.\n\n---\n${canonicalSourceText}\n---`,
                },
              ],
            },
          ],
          config: {
            systemInstruction: BRIEFREADY_SYSTEM_INSTRUCTION,
            temperature: 0.1,
            maxOutputTokens: 8192,
            responseMimeType: 'application/json',
            responseSchema: ANALYSIS_RESPONSE_SCHEMA,
          },
        });

        const jsonText = response?.text;
        if (!jsonText) {
          throw new Error('Gemini returned an empty response payload.');
        }

        return JSON.parse(jsonText);
      },
    });

    currentStage = 'stage_3_quote_verification';
    const { auditedAnalysis, verificationStats } = verifyQuotesAgainstSource(
      rawAnalysis,
      canonicalSourceText
    );

    return res.status(200).json({
      analysis: auditedAnalysis,
      extractedAttachmentText,
      verificationStats,
      sourceTruncated,
      keySource,
    });
  } catch (err) {
    if (err?.statusCode && err?.errorCode) {
      return res.status(err.statusCode).json({
        error: err.message || 'Unexpected server error',
        code: err.errorCode,
        stage: currentStage,
      });
    }

    const classified = classifyGeminiError(err);
    return res.status(classified.statusCode || 500).json({
      error: classified.error || err?.message || 'Unexpected server error',
      code: classified.code || 'INTERNAL_SERVER_ERROR',
      stage: currentStage,
    });
  }
}
