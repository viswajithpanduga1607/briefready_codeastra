import { GoogleGenAI, Type } from '@google/genai';
import { PDFParse } from 'pdf-parse';

/**
 * BriefReady Phase 2 Serverless Pipeline — /api/analyze
 * Team FTS.19 (CodeAstra India 2026 · We Code Coders)
 *
 * Pipeline Stages:
 *   0. Request validation & strict in-memory attachment ceiling (<= 3.0 MB, 1 file)
 *   1. Source normalization (pdf-parse for PDFs, Gemini multimodal OCR for images)
 *   2. Strict structured extraction via @google/genai with model/key failover
 *   3. Deterministic non-AI "No-Guess Guarantee" quote verification & auto-downgrade
 */

const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024; // 3.0 MB strict decoded binary cap
const MAX_CANONICAL_SOURCE_CHARS = 40000; // ~10,000 token cap to protect free-tier TPM & 30s timeout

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

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);

const ALLOWED_MIME_TYPES = new Set([
  ...ALLOWED_IMAGE_MIME_TYPES,
  'application/pdf',
]);

const PRIMARY_MODEL = 'gemini-3.8-flash';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

/**
 * Strict Gemini JSON responseSchema enforcing BriefReady's structured audit output.
 */
const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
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
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['id', 'category', 'title', 'status', 'exactQuote', 'rationale'],
        properties: {
          id: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ['Deliverables', 'Features', 'Constraints', 'Dates', 'Responsibilities'],
          },
          title: { type: Type.STRING },
          status: {
            type: Type.STRING,
            enum: ['Confirmed', 'Unclear', 'Missing'],
          },
          exactQuote: {
            type: Type.STRING,
            nullable: true,
          },
          rationale: { type: Type.STRING },
        },
      },
    },
    vagueTerms: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['term', 'exactQuote', 'whyVague'],
        properties: {
          term: { type: Type.STRING },
          exactQuote: { type: Type.STRING },
          whyVague: { type: Type.STRING },
        },
      },
    },
    openDecisions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['decision', 'impact'],
        properties: {
          decision: { type: Type.STRING },
          impact: {
            type: Type.STRING,
            enum: ['High', 'Medium'],
          },
        },
      },
    },
    briefDraft: {
      type: Type.OBJECT,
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
        projectTitle: { type: Type.STRING },
        summary: { type: Type.STRING },
        confirmedDeliverables: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        confirmedFeatures: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        constraints: { type: Type.STRING },
        timeline: { type: Type.STRING },
        responsibilities: { type: Type.STRING },
      },
    },
    checklist: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['id', 'task', 'status', 'sourceQuote'],
        properties: {
          id: { type: Type.STRING },
          task: { type: Type.STRING },
          status: {
            type: Type.STRING,
            enum: ['Confirmed', 'To be confirmed'],
          },
          sourceQuote: { type: Type.STRING },
        },
      },
    },
    clientQuestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['priority', 'question', 'reason'],
        properties: {
          priority: {
            type: Type.STRING,
            enum: ['HIGH', 'MEDIUM'],
          },
          question: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
      },
    },
  },
};

// Uses BRIEFREADY_SYSTEM_INSTRUCTION exported at the top of this module.

/**
 * Strips optional Data URI prefix and decodes a base64 attachment strictly in memory.
 * Throws a structured 400 error if the payload is invalid or exceeds 3.0 MB.
 */
function decodeAndValidateAttachment(attachment) {
  if (!attachment || typeof attachment !== 'object') {
    const err = new Error('Attachment must be an object with { name, mimeType, base64Data }.');
    err.statusCode = 400;
    err.errorCode = 'INVALID_ATTACHMENT_PAYLOAD';
    throw err;
  }

  const { name, mimeType, base64Data } = attachment;

  if (!mimeType || !ALLOWED_MIME_TYPES.has(mimeType)) {
    const err = new Error(
      `Unsupported attachment MIME type "${mimeType || 'unknown'}". Allowed: PNG, JPG/JPEG, WEBP, PDF.`
    );
    err.statusCode = 400;
    err.errorCode = 'UNSUPPORTED_MIME_TYPE';
    throw err;
  }

  if (typeof base64Data !== 'string' || base64Data.trim().length === 0) {
    const err = new Error('Attachment base64Data is required and must be a non-empty string.');
    err.statusCode = 400;
    err.errorCode = 'EMPTY_ATTACHMENT_DATA';
    throw err;
  }

  // Strip optional data URL prefix (e.g., "data:application/pdf;base64,")
  const rawBase64 = base64Data.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(rawBase64)) {
    const err = new Error('Attachment base64Data contains invalid base64 characters.');
    err.statusCode = 400;
    err.errorCode = 'INVALID_BASE64';
    throw err;
  }

  const buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.byteLength === 0) {
    const err = new Error('Decoded attachment is empty (0 bytes).');
    err.statusCode = 400;
    err.errorCode = 'EMPTY_ATTACHMENT_BUFFER';
    throw err;
  }

  if (buffer.byteLength > MAX_ATTACHMENT_BYTES) {
    const sizeMb = (buffer.byteLength / (1024 * 1024)).toFixed(2);
    const err = new Error(
      `Attachment "${name || 'file'}" is ${sizeMb} MB, exceeding the strict 3.0 MB in-memory limit.`
    );
    err.statusCode = 400;
    err.errorCode = 'ATTACHMENT_TOO_LARGE';
    throw err;
  }

  return {
    name: typeof name === 'string' && name.trim() ? name.trim() : 'attachment',
    mimeType,
    rawBase64,
    buffer,
  };
}

/**
 * Resolves available API keys without ever logging or returning secret key material.
 * Priority: user-supplied header -> GEMINI_API_KEY -> GEMINI_API_KEY_BACKUP.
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
    const err = new Error(
      'No Gemini API key configured. Provide x-gemini-api-key header or set GEMINI_API_KEY.'
    );
    err.statusCode = 401;
    err.errorCode = 'MISSING_API_KEY';
    throw err;
  }

  return {
    keySource: 'shared',
    keys: sharedKeys,
  };
}

/**
 * Extracts HTTP status code and classifies upstream @google/genai errors truthfully.
 */
function classifyGeminiError(err) {
  const rawStatus = Number(err?.status || err?.statusCode || err?.code);
  const message = String(err?.message || 'Upstream Gemini API request failed.');
  const lowerMsg = message.toLowerCase();

  if (rawStatus === 429 || lowerMsg.includes('quota') || lowerMsg.includes('rate limit') || lowerMsg.includes('resource_exhausted')) {
    return {
      statusCode: 429,
      code: 'GEMINI_QUOTA_EXCEEDED',
      error: 'Gemini API quota or rate limit exceeded. Wait briefly or supply a personal BYOK key.',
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
      statusCode: rawStatus === 403 ? 403 : 401,
      code: 'GEMINI_INVALID_API_KEY',
      error: 'Gemini API authentication failed (invalid or unauthorized API key).',
    };
  }

  if (
    rawStatus === 503 ||
    rawStatus === 502 ||
    rawStatus === 504 ||
    lowerMsg.includes('unavailable') ||
    lowerMsg.includes('overloaded')
  ) {
    return {
      statusCode: 503,
      code: 'GEMINI_UPSTREAM_UNAVAILABLE',
      error: 'Gemini API upstream service is temporarily unavailable or overloaded. Please retry.',
    };
  }

  return {
    statusCode: rawStatus >= 400 && rawStatus < 600 ? rawStatus : 502,
    code: 'GEMINI_EXECUTION_FAILED',
    error: message,
  };
}

/**
 * Determines whether an error warrants retrying with a fallback model or backup key.
 * Invalid user keys fail fast; quota/503/transient errors trigger failover.
 */
function isRetryableError(classified, keySource) {
  if (classified.code === 'GEMINI_QUOTA_EXCEEDED' || classified.code === 'GEMINI_UPSTREAM_UNAVAILABLE') {
    return true;
  }
  // Only failover to backup key on auth errors when using shared keys (never mask a bad user BYOK key)
  if (classified.code === 'GEMINI_INVALID_API_KEY' && keySource === 'shared') {
    return true;
  }
  return classified.statusCode >= 500;
}

/**
 * Executes a Gemini task across model tiers (primary -> fallback) and key candidates
 * without masking genuine failures if all attempts fail.
 */
async function executeWithFailover({ keys, keySource, runAttempt }) {
  const models = [PRIMARY_MODEL, FALLBACK_MODEL];
  let lastError = null;

  for (const apiKey of keys) {
    const ai = new GoogleGenAI({ apiKey });

    for (const model of models) {
      try {
        return await runAttempt(ai, model);
      } catch (err) {
        const classified = classifyGeminiError(err);
        lastError = classified;

        // If user-supplied key is invalid/unauthorized, fail immediately and honestly
        if (!isRetryableError(classified, keySource)) {
          const authErr = new Error(classified.error);
          authErr.statusCode = classified.statusCode;
          authErr.errorCode = classified.code;
          throw authErr;
        }
      }
    }
  }

  const finalErr = new Error(lastError?.error || 'All Gemini model attempts failed.');
  finalErr.statusCode = lastError?.statusCode || 503;
  finalErr.errorCode = lastError?.code || 'GEMINI_EXECUTION_FAILED';
  throw finalErr;
}

/**
 * Stage 1A: Extracts raw text from an in-memory PDF buffer using pdf-parse v2 (PDFParse).
 */
async function extractPdfText(buffer) {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    return (result?.text || '').trim();
  } finally {
    // Always release PDF.js worker/document memory immediately
    await parser.destroy();
  }
}

/**
 * Stage 1B: Runs fast multimodal OCR via Gemini to extract all visible text verbatim from an image.
 */
async function extractImageText({ rawBase64, mimeType, keys, keySource }) {
  const text = await executeWithFailover({
    keys,
    keySource,
    runAttempt: async (ai, model) => {
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: 'Extract ALL visible text from this image verbatim, preserving wording, numbers, dates, and list items. Output only the extracted plain text with no commentary.',
              },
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
        },
      });
      return (response?.text || '').trim();
    },
  });

  return text;
}

/**
 * Normalizes smart quotes, typographic dashes, wrapping quotes, and whitespace
 * so deterministic substring verification stays resilient to formatting differences
 * while rejecting paraphrased or hallucinated quotes.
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

/**
 * Strips outer quotation marks/ellipses that LLMs sometimes wrap around verbatim quotes.
 */
function cleanQuoteCandidate(quote) {
  return normalizeForQuoteMatch(quote)
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/^\.{3}|\.{3}$/g, '')
    .trim();
}

/**
 * Checks whether a candidate verbatim quote appears inside the normalized canonical source text.
 */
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
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: `Method ${req.method || 'UNKNOWN'} not allowed. Use POST.`,
      code: 'METHOD_NOT_ALLOWED',
    });
  }

  try {
    // Parse body defensively in case runtime passes raw JSON string
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({
          error: 'Request body must be valid JSON.',
          code: 'INVALID_JSON_BODY',
        });
      }
    }

    const requestText = typeof body?.requestText === 'string' ? body.requestText.trim() : '';
    const attachment = body?.attachment || null;

    if (!requestText && !attachment) {
      return res.status(400).json({
        error: 'Provide either requestText or a valid attachment to analyze.',
        code: 'EMPTY_REQUEST',
      });
    }

    // Resolve API keys without logging secrets
    const { keySource, keys } = resolveApiKeyCandidates(req);

    // Stage 0 & Stage 1: Validate attachment in memory and normalize source text
    let extractedAttachmentText = '';
    if (attachment) {
      const validated = decodeAndValidateAttachment(attachment);

      if (validated.mimeType === 'application/pdf') {
        extractedAttachmentText = await extractPdfText(validated.buffer);
      } else if (ALLOWED_IMAGE_MIME_TYPES.has(validated.mimeType)) {
        extractedAttachmentText = await extractImageText({
          rawBase64: validated.rawBase64,
          mimeType: validated.mimeType,
          keys,
          keySource,
        });
      }
    }

    let canonicalSourceText = [
      requestText ? `CLIENT REQUEST TEXT:\n${requestText}` : '',
      extractedAttachmentText ? `ATTACHMENT TEXT:\n${extractedAttachmentText}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    if (!canonicalSourceText.trim()) {
      return res.status(400).json({
        error: 'No readable text could be extracted from the request or uploaded attachment.',
        code: 'NO_EXTRACTABLE_TEXT',
      });
    }

    // Cap canonicalSourceText at 40,000 chars (~10k tokens) to protect TPM & 30s timeout
    const sourceTruncated = canonicalSourceText.length > MAX_CANONICAL_SOURCE_CHARS;
    if (sourceTruncated) {
      canonicalSourceText = canonicalSourceText.slice(0, MAX_CANONICAL_SOURCE_CHARS);
    }

    // Stage 2: Strict structured extraction via Gemini with primary/fallback models
    const rawAnalysis = await executeWithFailover({
      keys,
      keySource,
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
    // Honest error reporting without masking upstream failures or leaking keys
    if (err?.statusCode && err?.errorCode) {
      return res.status(err.statusCode).json({
        error: err.message,
        code: err.errorCode,
      });
    }

    const classified = classifyGeminiError(err);
    return res.status(classified.statusCode || 500).json({
      error: classified.error,
      code: classified.code || 'INTERNAL_SERVER_ERROR',
    });
  }
}
