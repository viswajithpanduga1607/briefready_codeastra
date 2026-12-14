# BriefReady — Verified Client Briefs, Zero Assumptions

**Live Deployment:** [https://briefreadycodeastra.vercel.app](https://briefreadycodeastra.vercel.app)  
**Event:** CodeAstra India 2026 (We Code Coders) · **Team:** FTS.19 (NIAT · 2nd Year)

BriefReady is a zero-assumption requirement auditing and specification gate for freelance developers, student builders, and product studios. It turns ambiguous client emails, chat threads, regional-language voice notes, screenshots, and PDFs into a quote-verified project brief—separating **Confirmed** facts from **Unclear** subjectivity and **Missing** decisions before you write a single line of code.

---

## Judge Demo Account & Quick Access

Judges can evaluate the complete Round 3 workflow immediately via the **4-Mode Access Portal**:

| Access Mode | Credentials / Behavior |
| :--- | :--- |
| **Judge / Demo Tester (1-Click)** | **Email:** `tester@briefready.demo` · **Password:** `BriefReady@2026` *(or click **`1-CLICK LOGIN AS TESTER →`** to auto-seed 3 realistic briefs in MongoDB Atlas)* |
| **Sign In / Create Account** | Full `bcryptjs` + JWT (`7d`) authentication backed by MongoDB Atlas for saving, updating, and versioning briefs |
| **Guest Mode** | Instant stateless workspace with zero database persistence (`localStorage` cleared on entry) |

---

## Complete List of Shipped Features (Round 2 + Round 3)

- **Dedicated Homepage (`/`) & Focused Workbench (`/workspace`):** Connected by a GPU-accelerated `0.42s` 3-strip editorial curtain wipe (`PageTransition.jsx`) across every Access Portal entry and clickable brand logo navigation.
- **Verbatim-Quoted Requirement Audit:** Audits requests across 5 mandatory categories (`Deliverables`, `Features`, `Constraints`, `Dates`, `Responsibilities`) into filterable `Confirmed`, `Unclear`, and `Missing` cards.
- **Deterministic "No-Guess Guarantee" Quote Verifier (`verifyQuotesAgainstSource`):** Normalizes smart quotes, typographic dashes, and whitespace in non-AI code; automatically downgrades any unverified `Confirmed` quote to `Unclear` (`autoDowngraded: true`) and updates the top `NO-GUESS GUARANTEE` badge dynamically.
- **Vague-Term & Open-Decision Detector:** Quarantines subjective phrases (`"modern"`, `"clean"`, `"quickly"`, `"ASAP"`, `"fast sync"`) with exact quotes and `High`/`Medium` impact decisions.
- **Multimodal Attachments (`≤ 3.0 MB`):** Supports `PNG`, `JPG`, `WEBP`, `PDF`, and audio (`WEBM`, `MP4`, `MPEG`, `WAV`, `OGG`) processed strictly in memory via `@google/genai` `inlineData`, surfacing extracted text inside the collapsible `"Extracted Attachment Text"` drawer.
- **Inline-Editable Brief & `"To be confirmed"` Checklist:** Edit project title, summary, deliverables, features, constraints, timeline, responsibilities, and checklist items directly in place, or reset unresolved fields to `"To be confirmed"`.
- **Zero-Token Client-Side Exports:** Generate `.DOCX` (`docx`), `.PDF` (`jsPDF`), and `.MD` (`Blob`) files 100% in the browser without consuming AI tokens, plus one-click `"Copy Brief"` and plain-text `"Copy Questions as Plain Text"`.
- **Zero-Storage BYOK Mode:** Enter a personal Gemini API key in the `API KEY` modal (kept strictly in React tab memory, forwarded via `x-gemini-api-key`, never logged or stored in `localStorage`).

---

## Three Round 3 Improvements Delivered

1. **Living Brief (`v1 → v2` Client-Reply Reconciliation & Diff):**
   - Paste a client's email or chat reply into **`RECONCILE CLIENT REPLY (LIVING BRIEF)`** (`mode: "reconcile"` in `api/analyze.js`).
   - Gemini promotes resolved `Unclear` / `Missing` requirements to `Confirmed` with new verbatim quotes, replaces `"To be confirmed"` brief/checklist entries, removes answered questions, runs `verifyQuotesAgainstSource()`, computes a deterministic `changeLog`, and displays a **`WHAT CHANGED (v1 → v2)`** diff banner while auto-saving the incremented version to MongoDB Atlas.
2. **Optional Authentication & Persistent MongoDB Atlas History (`api/auth.js`, `api/history.js`, `api/_db.js`):**
   - Adds `bcryptjs` + JWT (`7d`) sign-up/sign-in alongside stateless Guest Mode and the auto-seeded Demo Tester account.
   - Logged-in sessions auto-save live `/api/analyze` scans, support **`SAVE CHANGES`** inline updates, and browse/load/delete versioned briefs inside **`HistoryDrawer.jsx`**.
3. **Multilingual Regional-Language Input & Dual-Engine Voice-to-Text Capture:**
   - Voice toolbar supporting `English (India) · en-IN`, `Hindi · hi-IN`, `Telugu · te-IN`, `Tamil · ta-IN`, and `Kannada · kn-IN` via:
     - **`LIVE DICTATE`:** Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) appending spoken words live.
     - **`RECORD VOICE NOTE`:** `MediaRecorder` audio capture (`≤ 3.0 MB`) transcribed verbatim in Stage 1 via `@google/genai`.
   - Rule 8 of `BRIEFREADY_SYSTEM_INSTRUCTION` generates clear English audits while preserving exact original-script substrings in `exactQuote` so deterministic quote verification succeeds on mixed/regional-script inputs.

---

## Technical Architecture & Implementation Summary

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ FRONTEND (React 19 + Vite 8 + Tailwind CSS v4 + Framer Motion + Lucide)     │
│  • `/` Landing (`Navbar`, `Hero`, `HowItWorks`, `Capabilities`, `About`)     │
│  • `/workspace` Workbench (`Workspace.jsx`, `HistoryDrawer.jsx`)            │
│  • 4-Mode `AccessPortalModal.jsx` + `0.42s` 3-strip `PageTransition.jsx`    │
│  • Zero-token client-side exporters: `docx`, `jspdf`, Markdown `Blob`       │
└──────────────────────────┬───────────────────────────┬──────────────────────┘
                           │ POST /api/analyze         │ /api/auth & /api/history
                           ▼                           ▼
┌────────────────────────────────────────┐ ┌──────────────────────────────────┐
│ `api/analyze.js` (Vercel ESM Function) │ │ `api/auth.js` & `api/history.js` │
│  • Fast 2-key + 3-model failover:      │ │  • Shared `api/_db.js` cache     │
│    Keys: BYOK -> Primary -> Backup     │ │  • `User` & `Brief` schemas      │
│    Models: gemini-3.5-flash-lite ->  │ │  • `bcryptjs` + JWT (`7d`)       │
│            gemini-3.1-flash-lite ->  │ │  • Auto-seeded Demo Tester       │
│            gemini-3.8-flash          │ │    (`api/_seedBriefs.js`)       │
│  • Stage 1: Image/PDF/Audio `inlineData`│ └──────────────┬───────────────────┘
│  • Stage 2: Strict JSON schema         │                │
│  • Stage 3: `verifyQuotesAgainstSource`│                ▼
│             + `computeBriefChangeLog`  │       MongoDB Atlas Cluster
└────────────────────────────────────────┘
```

### Fast Failover & Security Guardrails
- **Ordered Key Rotation (`api/analyze.js`):** Deduplicated key order `req.headers['x-gemini-api-key']` → `process.env.GEMINI_API_KEY` → `process.env.GEMINI_API_KEY_BACKUP`. On `429` / `503` / `504`, rotates immediately across backup keys and fast flash models (`gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `gemini-3.8-flash`) with per-attempt abort timeouts, returning `429 QUOTA_EXHAUSTED` with a direct **`ADD YOUR OWN GEMINI KEY →`** prompt if all server keys are busy.
- **Serverless Function Count:** Shared MongoDB and seed modules are prefixed with `_` (`api/_db.js`, `api/_seedBriefs.js`) so Vercel deploys only 3 serverless endpoints (`api/analyze.js`, `api/auth.js`, `api/history.js`).

---

## Local Clone-and-Run Setup

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/viswajithpanduga1607/briefready_codeastra.git
   cd briefready_codeastra
   npm install
   ```
2. **Create `.env.local` (or `.env`) in the project root:**
   ```env
   GEMINI_API_KEY=your_primary_gemini_api_key
   GEMINI_API_KEY_BACKUP=your_secondary_project_gemini_api_key
   MONGODB_URI=your_mongodb_atlas_connection_string
   JWT_SECRET=your_random_jwt_signing_secret
   ```
3. **Run locally:**
   - **Vite dev server** (includes local `/api/analyze`, `/api/auth`, and `/api/history` middleware in `vite.config.js`):
     ```bash
     npm run dev
     ```
   - **Or Vercel CLI local runtime:**
     ```bash
     npx vercel dev
     ```
4. **Lint & production build:**
   ```bash
   npm run lint
   npm run build
   ```

---

## End-to-End Testing Summary & Known Limitations

### Verified Journeys & Automated Checks
- **Lint & Bundle:** `npm run lint` (`oxlint`) passes with `0 warnings` and `0 errors` across all 21 source files; `npm run build` (`vite build`) produces clean production chunks.
- **Backend Unit Assertions:** Verified `verifyQuotesAgainstSource()` (including regional-script Telugu/English substring preservation and auto-downgrade of hallucinated quotes), `computeBriefChangeLog()` (`Missing`/`Unclear`/`To be confirmed` → `Confirmed` tracking), `decodeAndValidateAttachment()` (MIME & `3.0 MB` caps), `QUOTA_EXHAUSTED` failover handling, and JWT/missing-`MONGODB_URI` validation on `api/auth.js` and `api/history.js`.
- **Client Exports:** Verified Markdown `Blob`, `docx` (`Packer.toBuffer`), and `jsPDF` output generation client-side.

### Known Limitations
- **Payload & Source Caps:** Uploaded images, PDFs, and recorded voice notes are strictly capped at `3.0 MB` (`1` file per scan), and `canonicalSourceText` is capped at `40,000` characters (`sourceTruncated: true` surfaced in UI) to stay within free-tier TPM limits and Vercel's `30s` serverless timeout.
- **Browser Speech API Support:** `LIVE DICTATE` depends on `window.SpeechRecognition || window.webkitSpeechRecognition` (available in Chromium-based browsers); unsupported browsers gracefully disable live dictation and route users to `RECORD VOICE NOTE` for Gemini audio transcription.
- **Shared Key Quota:** Free-tier shared Gemini keys can rate-limit under concurrent judge traffic; BYOK (`API KEY` modal) bypasses shared limits immediately.

---

## Team FTS.19 Contributions (NIAT · 2nd Year)

| Member | Role | Round 2 & Round 3 Contributions |
| :--- | :--- | :--- |
| **Viswajith Reddy Panduga** | Team Leader — AI, Backend & Cloud Architecture | Built the Gemini structured extraction pipeline (`@google/genai`), deterministic No-Guess quote verifier, Living Brief `v1 → v2` reconciliation engine, MongoDB Atlas auth/history APIs, 2-key + model failover, and Vercel deployment. |
| **Kanna Vamshi Krishna** | Frontend & UX Engineering | Built the kinetic editorial interface, split-screen workspace, 4-mode Access Portal, `0.42s` GPU page transitions, dual voice-to-text capture bar, inline brief/checklist editor, and zero-token `.DOCX`/`.PDF`/`.MD` exporters. |
| **Charan Teja** | Research, QA Testing & Documentation | Designed vague-request & regional-language edge-case tests, validated end-to-end user journeys, gathered peer usability feedback, and authored the Round 3 documentation, roadmap, and disclosures. |

---

## Mandatory Disclosures

- **AI Inference & Cloud Services:** Uses the Google Gemini API (`@google/genai`), MongoDB Atlas (`mongoose`), and Vercel Serverless Functions (`vercel.json`).
- **Open-Source Packages:** `react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `framer-motion`, `lucide-react`, `@google/genai`, `mongoose`, `bcryptjs`, `jsonwebtoken`, `docx`, `jspdf`.
- **AI Assistance Disclosure:** **Google Antigravity**, **Claude**, and **Gemini** were used during architecture planning, UI/component engineering, debugging, and documentation review. All code, schemas, and deterministic verification gates were inspected and validated by Team FTS.19.
