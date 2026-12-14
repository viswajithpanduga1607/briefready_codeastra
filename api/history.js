import jwt from 'jsonwebtoken';
import { Brief, connectDB } from './_db.js';

/**
 * Per-User Saved Brief History Endpoint (`/api/history`).
 * Requires `Authorization: Bearer <token>`.
 * Supports:
 *   - GET: list user briefs sorted by updatedAt desc
 *   - POST: create a new Brief (201) or update an existing owned Brief (200)
 *   - DELETE: delete an owned Brief by req.query.id
 */

function getJwtSecret() {
  return process.env.JWT_SECRET || 'briefready-codeastra-2026-secret';
}

function authenticateRequest(req) {
  const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
  const token = String(authHeader).startsWith('Bearer ')
    ? String(authHeader).slice(7).trim()
    : '';

  if (!token) {
    const err = new Error('Missing Authorization Bearer token.');
    err.statusCode = 401;
    throw err;
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (!decoded?.userId) {
      const err = new Error('Invalid authentication token payload.');
      err.statusCode = 401;
      throw err;
    }
    return decoded.userId;
  } catch {
    const err = new Error('Session expired or invalid token. Please sign in again.');
    err.statusCode = 401;
    throw err;
  }
}

export default async function handler(req, res) {
  try {
    const userId = authenticateRequest(req);
    req.userId = userId;

    await connectDB();

    // GET /api/history — Fetch all saved briefs for authenticated user
    if (req.method === 'GET') {
      const briefs = await Brief.find({ userId: req.userId }).sort({ updatedAt: -1 }).lean();
      return res.status(200).json({ briefs });
    }

    // POST /api/history — Create or update an owned brief document
    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch {
          return res.status(400).json({ error: 'Request body must be valid JSON.' });
        }
      }

      const {
        briefId,
        projectTitle,
        requestText = '',
        extractedAttachmentText = '',
        analysis,
        version,
        versionHistory,
      } = body || {};

      if (!analysis || typeof analysis !== 'object') {
        return res.status(400).json({ error: 'A valid analysis object is required to save a brief.' });
      }

      const resolvedTitle =
        typeof projectTitle === 'string' && projectTitle.trim()
          ? projectTitle.trim()
          : analysis?.briefDraft?.projectTitle || 'Untitled Brief';

      // Update existing brief owned by req.userId
      if (briefId) {
        const existing = await Brief.findOne({ _id: briefId, userId: req.userId });
        if (!existing) {
          return res.status(404).json({ error: 'Brief not found or access denied.' });
        }

        const nextVersion =
          typeof version === 'number' && version > existing.version
            ? version
            : existing.version + 1;

        const nextHistory = Array.isArray(versionHistory)
          ? versionHistory
          : [
              ...(Array.isArray(existing.versionHistory) ? existing.versionHistory : []),
              {
                version: existing.version,
                savedAt: (existing.updatedAt || new Date()).toISOString(),
                projectTitle: existing.projectTitle,
              },
            ];

        existing.projectTitle = resolvedTitle;
        existing.requestText = typeof requestText === 'string' ? requestText : existing.requestText;
        existing.extractedAttachmentText =
          typeof extractedAttachmentText === 'string'
            ? extractedAttachmentText
            : existing.extractedAttachmentText;
        existing.analysis = analysis;
        existing.version = nextVersion;
        existing.versionHistory = nextHistory;
        existing.updatedAt = new Date();

        await existing.save();
        return res.status(200).json({ brief: existing });
      }

      // Create brand-new brief document
      const created = await Brief.create({
        userId: req.userId,
        projectTitle: resolvedTitle,
        requestText: typeof requestText === 'string' ? requestText : '',
        extractedAttachmentText:
          typeof extractedAttachmentText === 'string' ? extractedAttachmentText : '',
        analysis,
        version: typeof version === 'number' && version >= 1 ? version : 1,
        versionHistory: Array.isArray(versionHistory) ? versionHistory : [],
        updatedAt: new Date(),
      });

      return res.status(201).json({ brief: created });
    }

    // DELETE /api/history?id=... — Remove an owned brief document
    if (req.method === 'DELETE') {
      const id = req.query?.id;
      if (!id) {
        return res.status(400).json({ error: 'Query parameter "id" is required to delete a brief.' });
      }

      const deleted = await Brief.findOneAndDelete({ _id: id, userId: req.userId });
      if (!deleted) {
        return res.status(404).json({ error: 'Brief not found or access denied.' });
      }

      return res.status(200).json({ deleted: true });
    }

    return res.status(405).json({ error: `Method ${req.method || 'UNKNOWN'} not allowed.` });
  } catch (err) {
    const statusCode = err?.statusCode || 500;
    return res.status(statusCode).json({
      error: err?.message || 'Failed to process brief history request.',
    });
  }
}
