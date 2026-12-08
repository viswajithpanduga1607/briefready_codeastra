import { GoogleGenAI } from '@google/genai';

/**
 * BriefReady Serverless Pipeline — /api/analyze (Pure ES Module)
 * Team FTS.19 (CodeAstra India 2026)
 *
 * Pipeline Stages:
 *   0. Request & attachment validation (<= 3.0 MB decoded, PNG/JPG/WEBP/PDF)
 *   1. Stage 1 — Unified multimodal text extraction via @google/genai inlineData
 *      for both PDFs and images (pure in-memory, zero disk I/O)
 *   2. Stage 2 — Structured JSON extraction via gemini-4-hydrogen ->
 *      gemini-3.8-flash -> gemini-3.5-flash-lite cascade
 *   3. Stage 3 — Deterministic non-AI "No-Guess Guarantee" quote audit
 */

const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024; // 3.0 MB strict decoded binary cap
const MAX_CANONICAL_SOURCE_CHARS = 40000; // ~10,000 token cap to protect TPM & 30s timeout

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);

const EXTRACTION_OCR_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const ANALYSIS_MODEL_CASCADE = [
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
];

/**
 * Locked system instruction governing BriefReady's Stage 2 structured extraction.
 * Exported for transparency, testing, and deterministic audit verification.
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

/**
 * Creates a structured Error carrying HTTP status and diagnostic code.
 */
function createHttpError(statusCode, code, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.errorCode = code;
  return err;
}

/**
 * Strips optional Data URI prefix and decodes a base64 attachment strictly in memory.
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

  if (!mimeType || !ALLOWED_MIME_TYPES.has(mimeType)) {
    throw createHttpError(
      400,
      'UNSUPPORTED_MIME_TYPE',
      `Unsupported attachment MIME type "${mimeType || 'unknown'}". Allowed: PNG, JPG/JPEG, WEBP, PDF.`
    );
  }

  if (typeof base64Data !== 'string' || base64Data.trim().length === 0) {
    throw createHttpError(
      400,
      'EMPTY_ATTACHMENT_DATA',
      'Attachment base64Data is required and must be a non-empty string.'
    );
  }

  // Strip optional data URL prefix (e.g., "data:application/pdf;base64,")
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
    mimeType,
    rawBase64,
  };
}

/**
 * Resolves available API keys without ever logging or returning secret key material.
 * Order: x-gemini-api-key header -> process.env.GEMINI_API_KEY -> process.env.GEMINI_API_KEY_BACKUP.
 */
function resolveApiKeyCandidates(req) {
  const headerRaw = req.headers?.['x-gemini-api-key'];
  const userKey = Array.isArray(headerRaw) ? headerRaw[0]?.trim() : headerRaw?.trim();

  if (userKey) {
    return {
      keySource: 'user',
      keys: [userKey],
    };
  }

  const sharedKeys = [
    process.env.GEMINI_API_KEY?.trim(),
    process.env.GEMINI_API_KEY_BACKUP?.trim(),
  ].filter(Boolean);

  if (sharedKeys.length === 0) {
    throw createHttpError(
      400,
      'MISSING_API_KEY',
      "No Gemini API key configured on server. Click 'API KEY' at the top right to paste your own key."
    );
  }

  return {
    keySource: 'shared',
    keys: sharedKeys,
  };
}

/**
 * Maps upstream @google/genai errors to truthful HTTP statuses while preserving real messages.
 */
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
      code: 'GEMINI_QUOTA_EXCEEDED',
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

  return {
    statusCode: rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500,
    code: 'GEMINI_EXECUTION_FAILED',
    error: message,
  };
}

/**
 * Determines whether an error warrants retrying with a fallback model or backup key.
 * Invalid user keys fail fast; model-not-found, quota, or server errors cascade forward.
 */
function isRetryableError(classified, keySource) {
  if (classified.code === 'GEMINI_INVALID_API_KEY') {
    return keySource === 'shared';
  }
  return true;
}

/**
 * Executes a Gemini task across the configured model cascade and key candidates,
 * surfacing the true underlying error if all attempts fail.
 */
async function executeWithFailover({ keys, keySource, models, runAttempt }) {
  let lastError = null;

  for (const apiKey of keys) {
    const ai = new GoogleGenAI({ apiKey });

    for (const model of models) {
      try {
        return await runAttempt(ai, model);
      } catch (err) {
        const classified = classifyGeminiError(err);
        lastError = classified;

        if (!isRetryableError(classified, keySource)) {
          throw createHttpError(classified.statusCode, classified.code, classified.error);
        }
      }
    }
  }

  throw createHttpError(
    lastError?.statusCode || 500,
    lastError?.code || 'GEMINI_EXECUTION_FAILED',
    lastError?.error || 'All Gemini model attempts failed.'
  );
}

/**
 * Stage 1 — Unified Multimodal Extraction via @google/genai inlineData.
 * Extracts all visible text verbatim from PDFs and images (PNG/JPG/WEBP) purely in memory.
 */
async function extractAttachmentTextWithGemini({ rawBase64, mimeType, keys, keySource }) {
  const promptText =
    mimeType === 'application/pdf'
      ? 'Extract ALL visible text from this PDF document verbatim, preserving wording, headings, bullet points, numbers, and dates. Output only the extracted plain text with no commentary.'
      : 'Extract ALL visible text from this image verbatim, preserving wording, numbers, dates, and list items. Output only the extracted plain text with no commentary.';

  return executeWithFailover({
    keys,
    keySource,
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

/**
 * Normalizes smart quotes, typographic dashes, and whitespace so deterministic
 * substring matching stays resilient to formatting differences.
 */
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
 * Any Confirmed item lacking a verified verbatim quote is automatically downgraded to
 * "Unclear" (autoDowngraded: true), and unverified brief/checklist entries become "To be confirmed".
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

  // Verify checklist items; any Confirmed checklist item without a verified sourceQuote
  // is downgraded strictly to "To be confirmed".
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

  // Enforce "To be confirmed" on briefDraft fields if no verified Confirmed requirements exist
  // for that category after deterministic auditing.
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

    const requestText = typeof body?.requestText === 'string' ? body.requestText.trim() : '';
    const attachment = body?.attachment || null;

    if (!requestText && !attachment) {
      throw createHttpError(
        400,
        'EMPTY_REQUEST',
        'Provide either requestText or a valid attachment to analyze.'
      );
    }

    currentStage = 'key_resolution';
    const { keySource, keys } = resolveApiKeyCandidates(req);

    // Stage 1: Validate attachment in memory and extract text via Gemini multimodal inlineData
    let extractedAttachmentText = '';
    if (attachment) {
      currentStage = 'attachment_validation';
      const validated = decodeAndValidateAttachment(attachment);

      currentStage = 'stage_1_attachment_extraction';
      extractedAttachmentText = await extractAttachmentTextWithGemini({
        rawBase64: validated.rawBase64,
        mimeType: validated.mimeType,
        keys,
        keySource,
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

    // Cap canonicalSourceText at 40,000 chars (~10k tokens) to protect TPM & 30s timeout
    const sourceTruncated = canonicalSourceText.length > MAX_CANONICAL_SOURCE_CHARS;
    if (sourceTruncated) {
      canonicalSourceText = canonicalSourceText.slice(0, MAX_CANONICAL_SOURCE_CHARS);
    }

    // Stage 2: Strict structured extraction via model cascade
    currentStage = 'stage_2_structured_extraction';
    const rawAnalysis = await executeWithFailover({
      keys,
      keySource,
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

    // Stage 3: Deterministic non-AI quote verification & auto-downgrade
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
