# BriefReady — Verified Client Briefs, Zero Assumptions

**CodeAstra India 2026 (We Code Coders) · Team FTS.19 (NIAT · 2nd Year)**

BriefReady is a specification verification gate for freelance developers, student builders, and product studios. It transforms messy client emails, chat threads, screenshots, and PDFs into a quote-verified brief—separating **Confirmed** facts from **Unclear** subjectivity and **Missing** decisions before a single line of code is written.

---

## 1. Project Overview & Problem Solved

Clients rarely hand over structured requirements. Instead, builders receive messages like:

> *"Build a modern website quickly for our organic coffee brand. Needs to look clean, work on mobile, and have a store section. Launch ASAP."*

When developers or generic AI assistants guess the missing gaps—assuming a launch date, payment gateway, SKU count, or design direction—projects suffer from silent scope creep and mid-sprint rework.

**BriefReady solves this with a strict "No-Guess Guarantee":**
- Every `Confirmed` or `Unclear` requirement must carry a verbatim quote from the client's original text or extracted attachment.
- A deterministic, non-AI verifier checks every quote against the canonical source and automatically downgrades unverified claims.
- Unresolved scope items in the final brief and checklist are strictly locked to **`"To be confirmed"`** rather than invented.

---

## 2. Completed Round 2 Features

- **Side-by-Side Split Review Workspace (`[ 01 ] // LIVE WORKSPACE`):** Left pane (`01 // CLIENT REQUEST SOURCE`) pairs with a 3-tab structured review pane (`Requirement Audit`, `Editable Brief & Checklist`, `Client Questions`), pre-populated with a realistic sample so judges can inspect the full workflow immediately.
- **Text + In-Memory Attachment Extraction (`<= 3.0 MB`):** Accepts `PNG`, `JPG`, `WEBP`, and `PDF` uploads (1 file per scan, encoded in memory via `FileReader` and never written to disk), displaying extracted text inside a collapsible `"Extracted Attachment Text"` drawer.
- **Verbatim-Quoted Requirement Audit:** Classifies requirements across `Deliverables`, `Features`, `Constraints`, `Dates`, and `Responsibilities` into `Confirmed`, `Unclear`, and `Missing` filterable cards with verbatim quote boxes.
- **Vague-Term & Open-Decision Detector:** Flags subjective adjectives and unbounded timelines (e.g., `"modern"`, `"quickly"`, `"clean"`, `"ASAP"`) alongside `High` / `Medium` open decisions.
- **Deterministic "No-Guess Guarantee" Quote Auditor:** Non-AI backend verification helper (`verifyQuotesAgainstSource`) normalizes smart quotes, dashes, and whitespace, downgrades unverified `Confirmed` items to `"Unclear"` (`autoDowngraded: true`), and updates the workspace badge dynamically (`100% QUOTES VERIFIED` or `<N> AUTO-DOWNGRADED TO UNCLEAR`).
- **Inline-Editable Brief & `"To be confirmed"` Checklist:** Edit project title, summary, deliverables, features, constraints, timeline, responsibilities, and checklist items in place, or reset unresolved fields to `"To be confirmed"`.
- **Zero-Token Client-Side Multi-Format Exports:** Export edited briefs directly in the browser to `.docx`, `.pdf`, and `.md`, or copy formatted Markdown via `"Copy Brief"`.
- **Prioritised Plain-Text Client Questions:** Generates `HIGH` / `MEDIUM` numbered clarification questions with a dedicated `"Copy Questions as Plain Text"` button and confirmation feedback (no file download clutter).
- **Zero-Storage BYOK Mode:** Supports a shared demo pipeline or a personal Gemini API key supplied via the `API KEY` modal (`x-gemini-api-key` header), stored strictly in React memory for the active tab (never `localStorage`, `sessionStorage`, or cookies).

---

## 3. Architecture & Technical Decisions

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ FRONTEND (Vite + React + Tailwind CSS v4 + Framer Motion + Lucide)     │
│  • Hero scroll-linked ticker ribbons (useScroll / useTransform)         │
│  • Workspace split bench + FileReader base64 attachment encoder         │
│  • In-memory BYOK ApiKeyModal (x-gemini-api-key header)                 │
│  • Zero-token client-side exporters: docx (.docx), jsPDF (.pdf), Blob   │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ POST /api/analyze (JSON <= 3.0 MB)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ VERCEL SERVERLESS FUNCTION (api/analyze.js · ES Module · maxDuration 30)│
│  Stage 0: MIME & decoded size validation (PNG/JPG/WEBP/PDF <= 3.0 MB)   │
│  Stage 1: Source normalization (pdf-parse v2 PDFParse / Gemini OCR)     │
│  Stage 2: @google/genai structured JSON extraction                      │
│           Primary: gemini-3.8-flash ──► Fallback: gemini-3.5-flash-lite │
│  Stage 3: Deterministic verifyQuotesAgainstSource() non-AI quote gate   │
└─────────────────────────────────────────────────────────────────────────┘
```

### Key Technical Choices
1. **Vite + React (`.jsx` / `.js`) + Tailwind CSS + Framer Motion:** Fast bundle output with a crisp neo-editorial design system (`#F1EDE3`, `#142139`, `#1D2E4D`, `#E91C25`, `#F0A0B0`, `#D4E96F`, `#FFFFFF`) and hardware-accelerated scroll choreography.
2. **Vercel Serverless Proxy (`api/analyze.js` & `vercel.json`):** Keeps server demo keys off the client, enforces `maxDuration: 30` for multimodal OCR + extraction, and applies locked `BRIEFREADY_SYSTEM_INSTRUCTION` + determinism guardrails (`temperature: 0.1`, `maxOutputTokens: 8192`, `40,000`-character `canonicalSourceText` cap with `sourceTruncated` reporting, `gemini-3.8-flash` → `gemini-3.5-flash-lite` failover, and deterministic `verifyQuotesAgainstSource` quote-grounding audit) behind honest HTTP status codes (`400`, `401`/`403`, `429`, `503`).
3. **Zero-Token Client-Side Exports (`docx` + `jspdf` + `Blob`):** Document generation runs 100% in browser memory from the user's live edited state. Calling an LLM to reformat `.md`, `.docx`, or `.pdf` files would waste Gemini quota, add latency, and risk hallucinating edits the user didn't approve.

---

## 4. Explanation of Changes from Round 1 Plan

During Round 2 execution, Team FTS.19 made two deliberate scope adjustments to maximize evaluation reliability and practical utility:

1. **MongoDB Atlas Persistence & User Login Deferred to Round 3:**
   Instead of gating the application behind signup forms and database sessions, Round 2 ships as a **zero-friction, stateless guest workspace**. Judges can test the full extraction and quote-verification pipeline immediately without creating accounts, while client requests and attachments remain strictly zero-storage in memory.
2. **Client-Side `.docx` / `.pdf` / `.md` Exports & Image/PDF Attachments Promoted into Round 2:**
   Real client requests frequently arrive as WhatsApp screenshots, design notes, or PDF RFPs, and freelancers need an exportable handoff document right away. Promoting multimodal `PNG`/`JPG`/`WEBP`/`PDF` ingestion and offline `docx` / `jspdf` / `.md` exports into Round 2 made the core end-to-end workflow immediately shippable.

---

## 5. Planned Round 3 Improvements (Non-Cosmetic)

1. **Living Brief (`v1 → v2` Diff & Auto-Promotion):**
   Paste a client's follow-up reply to the generated clarification questions and automatically promote `"To be confirmed"` fields to `Confirmed` with a visible `v1 → v2` change diff and new quote citations.
2. **User Accounts & Persistent History (MERN + MongoDB Atlas):**
   Introduce optional authentication alongside Guest Mode so agencies and repeat freelancers can save client briefs, track version history, and maintain verifiable scope audit trails.
3. **Multilingual / Regional-Language Input & Voice-to-Text Capture:**
   Accept client messages in regional languages or spoken voice notes, transcribe/translate them into a traceable canonical source, and output verified English briefs with dual-language quote anchors.

---

## 6. Team FTS.19 Contributions (NIAT · 2nd Year)

| Member | Role | Exact Round 2 Contributions |
| :--- | :--- | :--- |
| **Viswajith Reddy Panduga** | Team Leader, AI & Backend Developer | Gemini extraction pipeline (`@google/genai`), deterministic No-Guess quote verifier (`verifyQuotesAgainstSource`), BYOK & failover architecture, Vercel deployment (`vercel.json`, `/api/analyze`). |
| **Kanna Vamshi Krishna** | Frontend & UX Developer | Kinetic editorial UI, split-screen review workspace (`Workspace.jsx`), inline brief & checklist editor, client-side multi-format exports (`docx`, `jspdf`, `.md`). |
| **Charan Teja** | Research, Testing & Documentation Lead | Freelancer user feedback, vague-prompt edge-case testing, Round 2 technical documentation, architecture writeup & disclosures. |

---

## 7. Mandatory Disclosures

- **AI Inference API:** Uses the Google Gemini API via the official `@google/genai` SDK (`gemini-3.8-flash` primary, `gemini-3.5-flash-lite` fallback).
- **Open-Source Packages (`package.json`):**
  - `react`, `react-dom`, `vite`, `@vitejs/plugin-react`
  - `tailwindcss`, `@tailwindcss/vite`
  - `framer-motion`, `lucide-react`
  - `@google/genai`, `pdf-parse`, `docx`, `jspdf`
- **AI Tooling Disclosure:** **Google Antigravity**, **Claude**, and **Gemini** were used during architecture planning, UI/component implementation, and verification. All generated code, schemas, and deterministic verification logic were reviewed and validated by Team FTS.19.

---

## 8. Setup & Deployment Guide

### Local Development
1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables** (create `.env` or `.env.local` for serverless testing; never commit secrets):
   ```env
   GEMINI_API_KEY=your_primary_gemini_api_key
   GEMINI_API_KEY_BACKUP=optional_backup_gemini_api_key
   ```
3. **Run locally:**
   - For frontend UI development:
     ```bash
     npm run dev
     ```
   - For full-stack testing including `/api/analyze` locally (recommended):
     ```bash
     npx vercel dev
     ```
4. **Lint & production build check:**
   ```bash
   npm run lint
   npm run build
   ```

### Deploying to Vercel
1. Push this repository to GitHub (or import directly into Vercel).
2. In Vercel Project Settings → **Environment Variables**, add `GEMINI_API_KEY` (and optionally `GEMINI_API_KEY_BACKUP`).
3. Deploy — `vercel.json` automatically configures `api/**/*.js` (`maxDuration: 30`) and SPA routing rewrites.
