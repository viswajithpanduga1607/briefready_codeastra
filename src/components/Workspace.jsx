import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileUp,
  HelpCircle,
  Lock,
  Quote,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  SAMPLE_AUDIT_RESULT,
  SAMPLE_EXTRACTED_ATTACHMENT_TEXT,
  SAMPLE_REQUEST_TEXT,
} from '../data/sampleAuditData';
import { analyzeClientRequest } from '../utils/analyzeRequest';
import {
  buildBriefMarkdown,
  exportBriefAsDocx,
  exportBriefAsMarkdown,
  exportBriefAsPdf,
} from '../utils/exportBrief';

const MAX_FILE_BYTES = 3 * 1024 * 1024; // 3.0 MB strict memory cap
const ALLOWED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'pdf'];

const AUDIT_FILTERS = ['All', 'Confirmed', 'Unclear', 'Missing'];

/**
 * Maps requirement audit status to strict BriefReady badge colors.
 */
function getStatusBadgeClasses(status) {
  if (status === 'Confirmed') {
    return 'bg-[#D4E96F] text-[#142139]';
  }
  if (status === 'Unclear') {
    return 'bg-[#F0A0B0] text-[#142139]';
  }
  return 'bg-[#E91C25] text-[#FFFFFF]';
}

/**
 * Interactive Split-Screen Review Workspace ([ 01 ] // LIVE WORKSPACE).
 * Left pane (5 cols): raw client source input + in-memory attachment dropzone.
 * Right pane (7 cols): Requirement Audit, Editable Brief & Checklist, Client Questions.
 */
export default function Workspace({ apiKey }) {
  // Source input state pre-populated with the realistic organic coffee brand sample
  const [requestText, setRequestText] = useState(SAMPLE_REQUEST_TEXT);

  // In-memory attachment state (1 file max, <= 3.0 MB, never persisted)
  const [attachment, setAttachment] = useState(null);
  const [attachmentError, setAttachmentError] = useState('');
  const [extractedText, setExtractedText] = useState(SAMPLE_EXTRACTED_ATTACHMENT_TEXT);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Structured review output state pre-populated for immediate usability
  const [auditData, setAuditData] = useState(() => structuredClone(SAMPLE_AUDIT_RESULT));
  const [activeTab, setActiveTab] = useState('audit');
  const [statusFilter, setStatusFilter] = useState('All');

  // Editable brief & checklist state synchronized with current audit output
  const [briefFields, setBriefFields] = useState(() => structuredClone(SAMPLE_AUDIT_RESULT.briefFields));
  const [checklist, setChecklist] = useState(() => structuredClone(SAMPLE_AUDIT_RESULT.checklist));

  // Transient UI feedback states for clipboard copies and scan transitions
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedQuestions, setCopiedQuestions] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastScannedNote, setLastScannedNote] = useState('PRE-LOADED SAMPLE VERIFIED');

  const fileInputRef = useRef(null);

  /**
   * Loads the curated vague coffee request and resets structured panes to sample output.
   */
  const handleLoadSample = () => {
    setRequestText(SAMPLE_REQUEST_TEXT);
    setAttachment(null);
    setAttachmentError('');
    setExtractedText(SAMPLE_EXTRACTED_ATTACHMENT_TEXT);
    const freshSample = structuredClone(SAMPLE_AUDIT_RESULT);
    setAuditData(freshSample);
    setBriefFields(freshSample.briefFields);
    setChecklist(freshSample.checklist);
    setStatusFilter('All');
    setActiveTab('audit');
    setLastScannedNote('SAMPLE REQUEST LOADED & VERIFIED');
  };

  /**
   * Validates and reads a single uploaded attachment strictly in browser memory.
   */
  const processAttachmentFile = async (file) => {
    setAttachmentError('');
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setAttachmentError('Unsupported format. Upload only PNG, JPG, WEBP, or PDF.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setAttachmentError('File exceeds 3.0 MB limit. Compress or trim to 1 file under 3.0 MB.');
      return;
    }

    // Read attachment bytes in volatile memory only (no storage persistence)
    const sizeKb = (file.size / 1024).toFixed(1);
    let previewText = '';

    if (ext === 'pdf') {
      try {
        const buffer = await file.arrayBuffer();
        const raw = new TextDecoder('latin1').decode(buffer);
        // Extract readable ASCII text runs from uncompressed PDF segments for preview
        const asciiRuns = raw.match(/[A-Za-z0-9.,;:'"!?()/%-\s]{16,}/g) || [];
        const cleaned = asciiRuns
          .map((chunk) => chunk.replace(/\s+/g, ' ').trim())
          .filter((chunk) => !chunk.startsWith('endobj') && !chunk.includes('FlateDecode'))
          .slice(0, 6)
          .join(' ');
        previewText = cleaned
          ? `[IN-MEMORY PDF EXTRACT · ${file.name} · ${sizeKb} KB]\n${cleaned}`
          : `[IN-MEMORY PDF BUFFER · ${file.name} · ${sizeKb} KB]\nBinary/compressed PDF loaded in volatile memory. Connect Gemini multimodal scan in Phase 3 for full OCR extraction.`;
      } catch {
        previewText = `[IN-MEMORY PDF BUFFER · ${file.name} · ${sizeKb} KB] Ready for multimodal scan.`;
      }
    } else {
      previewText = `[IN-MEMORY IMAGE BUFFER · ${file.name} · ${file.type || ext.toUpperCase()} · ${sizeKb} KB]\nImage held in volatile memory only (zero disk/cloud storage). Ready for multimodal vision extraction.`;
    }

    setAttachment({ name: file.name, sizeKb, ext: ext.toUpperCase() });
    setExtractedText(previewText);
    setIsDrawerOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    processAttachmentFile(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    processAttachmentFile(file);
  };

  const handleClearAttachment = () => {
    setAttachment(null);
    setAttachmentError('');
    setExtractedText(SAMPLE_EXTRACTED_ATTACHMENT_TEXT);
  };

  /**
   * Executes the No-Guess verification pipeline on the current source request + attachment.
   */
  const handleAnalyze = () => {
    if (!requestText.trim() && !attachment) {
      setAttachmentError('Paste a client request or attach a file before scanning.');
      return;
    }

    setIsAnalyzing(true);
    setAttachmentError('');

    // Brief visual scan beat so users perceive re-verification of quotes
    setTimeout(() => {
      const attachmentForScan = attachment ? extractedText : '';
      const result = analyzeClientRequest(requestText, attachmentForScan);
      setAuditData(result);
      setBriefFields(result.briefFields);
      setChecklist(result.checklist);
      setStatusFilter('All');
      setIsAnalyzing(false);
      setLastScannedNote(`VERIFIED AT ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    }, 260);
  };

  /**
   * Updates a single inline-editable brief field.
   */
  const handleFieldChange = (fieldKey, value) => {
    setBriefFields((prev) => ({ ...prev, [fieldKey]: value }));
  };

  /**
   * Toggles completion state of a deliverables checklist item.
   */
  const handleToggleChecklist = (id) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  /**
   * Copies the structured Markdown brief to the user's clipboard.
   */
  const handleCopyBrief = async () => {
    const text = buildBriefMarkdown(briefFields, checklist);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 1800);
    } catch {
      setCopiedBrief(false);
    }
  };

  /**
   * Copies prioritised client clarification questions as clean plain text.
   */
  const handleCopyQuestions = async () => {
    const plainText = auditData.clientQuestions
      .map((item, index) => `${index + 1}. [${item.priority}] ${item.question}`)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(plainText);
      setCopiedQuestions(true);
      setTimeout(() => setCopiedQuestions(false), 1800);
    } catch {
      setCopiedQuestions(false);
    }
  };

  // Filtered audit cards for Requirement Audit tab
  const filteredAuditItems =
    statusFilter === 'All'
      ? auditData.auditItems
      : auditData.auditItems.filter((item) => item.status === statusFilter);

  const counts = {
    All: auditData.auditItems.length,
    Confirmed: auditData.auditItems.filter((i) => i.status === 'Confirmed').length,
    Unclear: auditData.auditItems.filter((i) => i.status === 'Unclear').length,
    Missing: auditData.auditItems.filter((i) => i.status === 'Missing').length,
  };

  return (
    <section
      id="workspace"
      className="border-b-[1.5px] border-[#142139] bg-[#F1EDE3] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mb-8 flex flex-col justify-between gap-4 border-b-[1.5px] border-[#142139] pb-6 md:flex-row md:items-end">
          <div>
            <span className="font-mono-tech text-xs font-bold tracking-[0.12em] text-[#E91C25]">
              [ 01 ] // LIVE WORKSPACE
            </span>
            <h2 className="font-syne mt-2 text-3xl tracking-tight text-[#142139] sm:text-4xl">
              CLIENT REQUEST VERIFICATION BENCH
            </h2>
          </div>

          {/* Top Status Bar: Guest Mode & Zero Data Stored */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-3 py-1.5 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#142139]">
              <Sparkles className="h-3.5 w-3.5" />
              {apiKey ? 'PERSONAL BYOK SESSION' : 'GUEST MODE ACTIVE'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#142139] px-3 py-1.5 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#F1EDE3]">
              <Lock className="h-3.5 w-3.5 text-[#D4E96F]" />
              {apiKey ? 'BYOK IN MEMORY (ZERO DATA STORED)' : 'SHARED DEMO KEY (ZERO DATA STORED)'}
            </span>
          </div>
        </div>

        {/* 2-Column Split Workbench: 5 cols left / 7 cols right */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT PANE: 01 // CLIENT REQUEST SOURCE */}
          <div className="brutal-border brutal-shadow flex flex-col rounded-[4px] bg-[#FFFFFF] p-5 sm:p-6 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[#142139] pb-4">
              <div>
                <span className="font-mono-tech text-xs font-bold tracking-[0.08em] text-[#142139]">
                  01 // CLIENT REQUEST SOURCE
                </span>
                <p className="mt-0.5 text-xs text-[#142139]/75">
                  Paste raw Slack messages, emails, or client notes below.
                </p>
              </div>
              <button
                type="button"
                onClick={handleLoadSample}
                className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-3 py-1.5 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#142139] transition-colors hover:bg-[#D4E96F]"
              >
                Load Sample Request
              </button>
            </div>

            {/* Raw Request Textarea */}
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="client-request-input"
                  className="font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#142139]"
                >
                  RAW MESSAGE / BRIEF TEXT
                </label>
                <span className="font-mono-tech text-[10px] font-medium text-[#142139]/70">
                  {requestText.length} CHARS
                </span>
              </div>
              <textarea
                id="client-request-input"
                rows={7}
                value={requestText}
                onChange={(e) => setRequestText(e.target.value)}
                placeholder="Paste an unedited client message, WhatsApp note, or email thread..."
                className="w-full resize-y rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] p-3.5 text-sm leading-relaxed text-[#142139] placeholder:text-[#142139]/45 focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            {/* Attachment Dropzone (PNG, JPG, WEBP, PDF) */}
            <div className="mt-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`cursor-pointer rounded-[2px] border-[1.5px] border-dashed border-[#142139] p-4 text-center transition-colors ${
                  isDragging ? 'bg-[#D4E96F]' : 'bg-[#F1EDE3] hover:bg-[#FFFFFF]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <FileUp className="mx-auto h-5 w-5 text-[#E91C25]" />
                <p className="mt-2 font-mono-tech text-xs font-bold tracking-[0.06em] text-[#142139]">
                  DROP ATTACHMENT OR CLICK TO BROWSE
                </p>
                <p className="mt-1 text-xs text-[#142139]/80">
                  Supported formats: PNG, JPG, WEBP, PDF
                </p>
              </div>

              {/* Caution Banner */}
              <div className="mt-2 flex items-start gap-2 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F0A0B0] px-3 py-2 text-[11px] font-medium text-[#142139]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Max 3.0 MB · 1 file per scan · Processed in memory only (never stored)
                </span>
              </div>

              {/* Active Attachment Pill or Validation Error */}
              {attachment && (
                <div className="mt-2 flex items-center justify-between rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-3 py-2 text-xs text-[#142139]">
                  <span className="truncate font-mono-tech text-[11px] font-bold">
                    {attachment.ext} · {attachment.name} ({attachment.sizeKb} KB)
                  </span>
                  <button
                    type="button"
                    onClick={handleClearAttachment}
                    className="ml-2 inline-flex items-center gap-1 font-mono-tech text-[10px] font-bold text-[#E91C25] hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    REMOVE
                  </button>
                </div>
              )}

              {attachmentError && (
                <div className="mt-2 rounded-[2px] border-[1.5px] border-[#142139] bg-[#E91C25] px-3 py-2 font-mono-tech text-[11px] font-bold text-[#FFFFFF]">
                  {attachmentError}
                </div>
              )}
            </div>

            {/* Collapsible Extracted Attachment Text Preview Drawer */}
            <div className="mt-4 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3]">
              <button
                type="button"
                onClick={() => setIsDrawerOpen((prev) => !prev)}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-left font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#142139]"
              >
                <span>Extracted Attachment Text</span>
                {isDrawerOpen ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>
              <AnimatePresence initial={false}>
                {isDrawerOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden border-t-[1.5px] border-[#142139] bg-[#FFFFFF]"
                  >
                    <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap p-3 font-mono-tech text-[11px] normal-case leading-relaxed text-[#142139]/85">
                      {extractedText}
                    </pre>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Primary Red Action Button */}
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="brutal-btn mt-5 flex w-full items-center justify-center gap-2 bg-[#E91C25] px-5 py-3.5 font-mono-tech text-xs font-bold tracking-[0.1em] text-[#FFFFFF] disabled:opacity-70 sm:text-sm"
            >
              <span>{isAnalyzing ? 'VERIFYING QUOTES...' : 'ANALYZE & VERIFY BRIEF →'}</span>
            </button>
          </div>

          {/* RIGHT PANE: STRUCTURED REVIEW (7 cols) */}
          <div className="brutal-border brutal-shadow flex flex-col rounded-[4px] bg-[#FFFFFF] p-5 sm:p-6 lg:col-span-7">
            {/* Top Lime Pill + Scan Timestamp */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[#142139] pb-4">
              <span className="inline-flex items-center gap-2 rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-3 py-1 font-mono-tech text-[11px] font-bold tracking-[0.08em] text-[#142139]">
                <ShieldCheck className="h-3.5 w-3.5" />
                NO-GUESS GUARANTEE: {auditData.verifiedQuotesRatio}
              </span>
              <span className="font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]/75">
                {lastScannedNote}
              </span>
            </div>

            {/* Verdict Summary Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border-[1.5px] border-[#142139] bg-[#142139] px-4 py-2.5 text-[#F1EDE3]">
              <span className="font-syne text-sm tracking-wide">{auditData.projectTitle}</span>
              <span className="font-mono-tech text-[11px] font-bold text-[#D4E96F]">
                {auditData.verdictSummary}
              </span>
            </div>

            {/* 3 Workspace Review Tabs */}
            <div
              className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3"
              role="tablist"
              aria-label="Structured Review Tabs"
            >
              {[
                { id: 'audit', label: 'Requirement Audit' },
                { id: 'brief', label: 'Editable Brief & Checklist' },
                { id: 'questions', label: 'Client Questions' },
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-[2px] border-[1.5px] border-[#142139] px-3 py-2.5 font-mono-tech text-xs font-bold tracking-[0.04em] transition-colors ${
                      isActive
                        ? 'bg-[#142139] text-[#F1EDE3] shadow-[2px_2px_0px_#E91C25]'
                        : 'bg-[#F1EDE3] text-[#142139] hover:bg-[#FFFFFF]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: REQUIREMENT AUDIT */}
            {activeTab === 'audit' && (
              <div className="mt-5 space-y-5">
                {/* Filter Pills */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {AUDIT_FILTERS.map((filter) => {
                      const active = statusFilter === filter;
                      return (
                        <button
                          key={filter}
                          type="button"
                          onClick={() => setStatusFilter(filter)}
                          className={`rounded-[2px] border-[1.5px] border-[#142139] px-3 py-1 font-mono-tech text-[11px] font-bold transition-colors ${
                            active
                              ? 'bg-[#142139] text-[#FFFFFF]'
                              : 'bg-[#F1EDE3] text-[#142139] hover:bg-[#D4E96F]'
                          }`}
                        >
                          {filter} ({counts[filter]})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Vague Terms & Open Decisions Box */}
                <div className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#F0A0B0] p-4">
                  <div className="flex items-center gap-2 font-mono-tech text-xs font-bold tracking-[0.06em] text-[#142139]">
                    <AlertTriangle className="h-4 w-4 text-[#E91C25]" />
                    <span>Vague Terms &amp; Open Decisions</span>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {auditData.vagueTerms.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-2.5 text-xs text-[#142139]"
                      >
                        <span className="inline-block rounded-[2px] border border-[#142139] bg-[#F0A0B0] px-1.5 py-0.5 font-mono-tech text-[11px] font-bold">
                          {item.term}
                        </span>
                        <p className="mt-1.5 leading-snug text-[#142139]/85">{item.issue}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Audit Cards across Deliverables, Features, Constraints, Dates, Responsibilities */}
                <div className="grid max-h-[500px] grid-cols-1 gap-3 overflow-y-auto pr-1">
                  {filteredAuditItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-2 py-0.5 font-mono-tech text-[10px] font-bold tracking-[0.08em] text-[#142139]">
                          {item.category}
                        </span>
                        <span
                          className={`rounded-[2px] border-[1.5px] border-[#142139] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold tracking-[0.08em] ${getStatusBadgeClasses(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-sm font-semibold text-[#142139]">{item.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#142139]/85">
                        {item.summary}
                      </p>

                      {/* Verbatim Quote Box */}
                      <div className="mt-3 flex items-start gap-2 rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-3 py-2 text-xs text-[#142139]">
                        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E91C25]" />
                        <span className="font-mono-tech text-[11px] normal-case leading-snug">
                          {item.quote}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 2: EDITABLE BRIEF & CHECKLIST */}
            {activeTab === 'brief' && (
              <div className="mt-5 space-y-5">
                {/* Inline-Editable Verified Brief Fields */}
                <div className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-[#142139] pb-2.5">
                    <span className="font-mono-tech text-xs font-bold tracking-[0.06em] text-[#142139]">
                      INLINE-EDITABLE VERIFIED BRIEF
                    </span>
                    <span className="font-mono-tech text-[10px] font-bold text-[#E91C25]">
                      UNRESOLVED = &quot;To be confirmed&quot;
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      ['projectName', 'Project Name'],
                      ['targetLaunchDate', 'Target Launch Date'],
                      ['budgetAndPlatform', 'Budget & Platform'],
                      ['designDirection', 'Design Direction'],
                      ['storePaymentAndShipping', 'Store, Payment & Shipping'],
                      ['contentAndAssetOwner', 'Content & Asset Owner'],
                    ].map(([key, label]) => {
                      const val = briefFields[key] || '';
                      const isUnconfirmed = val.toLowerCase().includes('to be confirmed');
                      return (
                        <div key={key}>
                          <label className="block font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]">
                            {label}
                          </label>
                          <input
                            type="text"
                            value={val}
                            onChange={(e) => handleFieldChange(key, e.target.value)}
                            className={`mt-1 w-full rounded-[2px] border-[1.5px] border-[#142139] px-2.5 py-2 text-xs font-medium text-[#142139] focus:outline-none ${
                              isUnconfirmed ? 'bg-[#F0A0B0]/45' : 'bg-[#FFFFFF]'
                            }`}
                          />
                        </div>
                      );
                    })}

                    <div className="sm:col-span-2">
                      <label className="block font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]">
                        Client Objective (Verbatim-Grounded)
                      </label>
                      <textarea
                        rows={2}
                        value={briefFields.clientObjective}
                        onChange={(e) => handleFieldChange('clientObjective', e.target.value)}
                        className="mt-1 w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-2.5 py-2 text-xs text-[#142139] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]">
                        Acceptance Criteria
                      </label>
                      <input
                        type="text"
                        value={briefFields.acceptanceCriteria}
                        onChange={(e) => handleFieldChange('acceptanceCriteria', e.target.value)}
                        className="mt-1 w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-2.5 py-2 text-xs text-[#142139] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Interactive Deliverables Checklist */}
                <div className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-4">
                  <div className="mb-3 flex items-center justify-between border-b-[1.5px] border-[#142139] pb-2.5">
                    <span className="font-mono-tech text-xs font-bold tracking-[0.06em] text-[#142139]">
                      DELIVERABLES CHECKLIST
                    </span>
                    <span className="font-mono-tech text-[11px] font-bold text-[#142139]">
                      {checklist.filter((c) => c.done).length} / {checklist.length} READY
                    </span>
                  </div>

                  <ul className="space-y-2">
                    {checklist.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleToggleChecklist(item.id)}
                          className="flex w-full items-start justify-between gap-3 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-3 py-2.5 text-left transition-colors hover:bg-[#FFFFFF]"
                        >
                          <div className="flex items-start gap-2.5">
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border-[1.5px] border-[#142139] ${
                                item.done ? 'bg-[#D4E96F]' : 'bg-[#FFFFFF]'
                              }`}
                            >
                              {item.done && <Check className="h-3 w-3 text-[#142139]" />}
                            </span>
                            <span
                              className={`text-xs font-medium text-[#142139] ${
                                item.done ? '' : 'opacity-90'
                              }`}
                            >
                              {item.label}
                            </span>
                          </div>
                          <span
                            className={`shrink-0 rounded-[2px] border border-[#142139] px-2 py-0.5 font-mono-tech text-[10px] font-bold ${
                              item.status === 'Confirmed' ? 'bg-[#D4E96F]' : 'bg-[#F0A0B0]'
                            }`}
                          >
                            {item.status}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action Bar: Copy Brief + .DOCX, .PDF, .MD Exports */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border-[1.5px] border-[#142139] bg-[#142139] p-3.5">
                  <button
                    type="button"
                    onClick={handleCopyBrief}
                    className="inline-flex items-center gap-2 rounded-[2px] border-[1.5px] border-[#FFFFFF] bg-[#1D2E4D] px-3.5 py-2 font-mono-tech text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#D4E96F] hover:text-[#142139]"
                  >
                    {copiedBrief ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedBrief ? 'COPIED BRIEF' : 'Copy Brief'}</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#F1EDE3]/80">
                      EXPORT:
                    </span>
                    <button
                      type="button"
                      onClick={() => exportBriefAsDocx(briefFields, checklist)}
                      className="inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-3 py-1.5 font-mono-tech text-xs font-bold text-[#142139] hover:bg-[#D4E96F]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      .DOCX
                    </button>
                    <button
                      type="button"
                      onClick={() => exportBriefAsPdf(briefFields, checklist)}
                      className="inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-3 py-1.5 font-mono-tech text-xs font-bold text-[#142139] hover:bg-[#F0A0B0]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      .PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportBriefAsMarkdown(briefFields, checklist)}
                      className="inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-3 py-1.5 font-mono-tech text-xs font-bold text-[#142139] hover:bg-[#FFFFFF]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      .MD
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: CLIENT QUESTIONS (Plain-text numbered + single Copy button, no download button) */}
            {activeTab === 'questions' && (
              <div className="mt-5 space-y-4">
                <div className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-[#142139] pb-3">
                    <div className="flex items-center gap-2">
                      <HelpCircle className="h-4 w-4 text-[#E91C25]" />
                      <span className="font-mono-tech text-xs font-bold tracking-[0.06em] text-[#142139]">
                        PRIORITISED CLARIFICATION QUESTIONS
                      </span>
                    </div>
                    <span className="font-mono-tech text-[10px] font-bold text-[#142139]/75">
                      READY TO PASTE IN EMAIL / SLACK
                    </span>
                  </div>

                  <ol className="mt-4 space-y-3">
                    {auditData.clientQuestions.map((item, idx) => (
                      <li
                        key={item.id}
                        className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tech text-xs font-bold text-[#142139]">
                            QUESTION 0{idx + 1}
                          </span>
                          <span
                            className={`rounded-[2px] border-[1.5px] border-[#142139] px-2 py-0.5 font-mono-tech text-[10px] font-bold ${
                              item.priority === 'HIGH'
                                ? 'bg-[#E91C25] text-[#FFFFFF]'
                                : 'bg-[#F0A0B0] text-[#142139]'
                            }`}
                          >
                            {item.priority}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-[#142139]">
                          {idx + 1}. {item.question}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Single Copy Questions as Plain Text button (strictly no download button here) */}
                <button
                  type="button"
                  onClick={handleCopyQuestions}
                  className="brutal-btn flex w-full items-center justify-center gap-2 bg-[#142139] px-5 py-3.5 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#FFFFFF] hover:bg-[#E91C25]"
                >
                  {copiedQuestions ? (
                    <CheckCircle2 className="h-4 w-4 text-[#D4E96F]" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span>
                    {copiedQuestions
                      ? 'COPIED PLAIN-TEXT QUESTIONS'
                      : 'Copy Questions as Plain Text'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
