import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileUp,
  GitCompare,
  HelpCircle,
  History,
  KeyRound,
  Languages,
  Loader2,
  Lock,
  LogOut,
  Mic,
  MicOff,
  Plus,
  Quote,
  Radio,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Square,
  Trash2,
  UserCheck,
  Volume2,
} from 'lucide-react';
import {
  SAMPLE_API_RESPONSE,
  SAMPLE_EXTRACTED_ATTACHMENT_TEXT,
  SAMPLE_REQUEST_TEXT,
} from '../data/sampleAuditData';
import {
  buildBriefMarkdown,
  downloadDocx,
  downloadMarkdown,
  downloadPdf,
} from '../utils/exportBrief';

const MAX_FILE_BYTES = 3 * 1024 * 1024; // 3.0 MB strict memory cap
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
]);

const EXTENSION_TO_MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  pdf: 'application/pdf',
  webm: 'audio/webm',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
};

const VOICE_LANGUAGES = [
  { code: 'en-IN', label: 'English (India) · en-IN' },
  { code: 'hi-IN', label: 'Hindi · hi-IN' },
  { code: 'te-IN', label: 'Telugu · te-IN' },
  { code: 'ta-IN', label: 'Tamil · ta-IN' },
  { code: 'kn-IN', label: 'Kannada · kn-IN' },
];

function formatDuration(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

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
 * Converts a File object into { name, mimeType, base64Data, sizeKb } purely in
 * browser memory via FileReader (zero disk persistence).
 */
function readFileAsBase64Payload(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIndex = dataUrl.indexOf(',');
      const base64Data = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const rawType = (file.type || EXTENSION_TO_MIME[ext] || '').split(';')[0].trim().toLowerCase();

      resolve({
        name: file.name,
        mimeType: rawType,
        base64Data,
        sizeKb: (file.size / 1024).toFixed(1),
        isAudio: rawType.startsWith('audio/'),
      });
    };
    reader.onerror = () => {
      reject(new Error('Failed to read attachment into memory.'));
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Normalizes checklist rows from /api/analyze so each row tracks a UI `done` state.
 */
function hydrateChecklist(items = []) {
  return items.map((item, idx) => ({
    id: item.id || `chk-${idx + 1}`,
    task: item.task || 'To be confirmed',
    status: item.status === 'Confirmed' ? 'Confirmed' : 'To be confirmed',
    sourceQuote: item.sourceQuote || '',
    autoDowngraded: Boolean(item.autoDowngraded),
    done: typeof item.done === 'boolean' ? item.done : item.status === 'Confirmed',
  }));
}

/**
 * Dedicated `/workspace` BriefReady Workbench view.
 * Includes the Workspace Header Bar (Back to Home, Session Badge, Saved Briefs drawer,
 * API Key, Switch Account/Logout), Guest Mode Caution Banner, and 2-column split bench.
 */
export default function Workspace({
  apiKey,
  session,
  savedBriefsCount = 0,
  initialBriefEntry = null,
  onOpenApiKeyModal,
  onOpenHistory,
  onSwitchAccount,
  onBackToHome,
  onHistoryChanged,
}) {
  const loadedAnalysis = initialBriefEntry?.analysis || SAMPLE_API_RESPONSE.analysis;
  const loadedVerificationStats =
    initialBriefEntry?.analysis?.verificationStats || SAMPLE_API_RESPONSE.verificationStats;

  // MongoDB Brief document tracking for auto-save & inline SAVE CHANGES updates
  const [activeBriefId, setActiveBriefId] = useState(initialBriefEntry?._id || null);
  const [briefVersion, setBriefVersion] = useState(initialBriefEntry?.version || 1);
  const [versionHistory, setVersionHistory] = useState(initialBriefEntry?.versionHistory || []);

  // Source input state pre-populated from loaded MongoDB brief or realistic coffee sample
  const [requestText, setRequestText] = useState(
    initialBriefEntry?.requestText ?? SAMPLE_REQUEST_TEXT
  );

  // In-memory attachment state (1 file max, <= 3.0 MB, encoded via FileReader)
  const [attachment, setAttachment] = useState(null);
  const [extractedText, setExtractedText] = useState(
    initialBriefEntry?.extractedAttachmentText || SAMPLE_EXTRACTED_ATTACHMENT_TEXT
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(
    Boolean(initialBriefEntry?.extractedAttachmentText)
  );
  const [isDragging, setIsDragging] = useState(false);

  // Live serverless analysis state pre-populated with realistic sample or loaded MongoDB data
  const [auditResult, setAuditResult] = useState(() => structuredClone(loadedAnalysis));
  const [verificationStats, setVerificationStats] = useState(() =>
    structuredClone(loadedVerificationStats)
  );
  const [sourceTruncated, setSourceTruncated] = useState(false);
  const [activeTab, setActiveTab] = useState('audit');
  const [statusFilter, setStatusFilter] = useState('All');

  // Inline-editable briefDraft & checklist state synchronized after every scan or history load
  const [briefDraft, setBriefDraft] = useState(() => structuredClone(loadedAnalysis.briefDraft));
  const [checklist, setChecklist] = useState(() => hydrateChecklist(loadedAnalysis.checklist));
  const [newChecklistTask, setNewChecklistTask] = useState('');

  // Loading, error banner, and copy/export/save toast feedback states
  const [isScanning, setIsScanning] = useState(false);
  const [isSavingChanges, setIsSavingChanges] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedQuestions, setCopiedQuestions] = useState(false);
  const [savedSnapshotFeedback, setSavedSnapshotFeedback] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [lastScannedNote, setLastScannedNote] = useState(
    initialBriefEntry
      ? `LOADED v${initialBriefEntry.version || 1} FROM MONGODB`
      : 'PRE-LOADED SAMPLE VERIFIED'
  );

  // Living Brief reconciliation state (tracks cumulative canonical source & v1 -> v2 diff)
  const [canonicalBaseSource, setCanonicalBaseSource] = useState(() => {
    const baseReq = initialBriefEntry?.requestText ?? SAMPLE_REQUEST_TEXT;
    const baseAttach = initialBriefEntry?.extractedAttachmentText || '';
    return [
      baseReq ? `CLIENT REQUEST TEXT:\n${baseReq}` : '',
      baseAttach ? `ATTACHMENT TEXT:\n${baseAttach}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
  });
  const [isReconcileOpen, setIsReconcileOpen] = useState(false);
  const [clientReplyText, setClientReplyText] = useState('');
  const [isReconciling, setIsReconciling] = useState(false);
  const [diffResult, setDiffResult] = useState(null);

  // Dual-Engine Voice Capture state (Browser Web Speech API + MediaRecorder Audio Note)
  const [voiceLang, setVoiceLang] = useState('en-IN');
  const [isDictating, setIsDictating] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioStreamRef = useRef(null);
  const recordingTimerRef = useRef(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const mediaRecordSupported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined');

  // Cleanup active voice engines on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors
        }
      }
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore stop errors
        }
      }
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  /**
   * Button 1: LIVE DICTATE via Browser Web Speech API (continuous + interimResults).
   */
  const handleToggleDictate = () => {
    if (!speechSupported) return;

    if (isDictating && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsDictating(false);
      setInterimTranscript('');
      return;
    }

    setApiError(null);
    const SpeechRecognitionCtor =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = voiceLang;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalChunk += transcript;
        } else {
          interimChunk += transcript;
        }
      }

      if (finalChunk.trim()) {
        setRequestText((prev) => {
          const trimmedPrev = prev.trimEnd();
          return trimmedPrev ? `${trimmedPrev} ${finalChunk.trim()}` : finalChunk.trim();
        });
      }
      setInterimTranscript(interimChunk.trim());
    };

    recognition.onerror = (event) => {
      setIsDictating(false);
      setInterimTranscript('');
      if (event.error && event.error !== 'aborted') {
        setApiError({
          message: `Speech dictation error (${event.error}). Try RECORD VOICE NOTE for Gemini audio transcription.`,
          code: 'SPEECH_RECOGNITION_ERROR',
          showByokPrompt: false,
        });
      }
    };

    recognition.onend = () => {
      setIsDictating(false);
      setInterimTranscript('');
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsDictating(true);
  };

  /**
   * Button 2: RECORD VOICE NOTE via MediaRecorder (audio/webm or audio/mp4 <= 3.0 MB).
   */
  const handleToggleRecordVoiceNote = async () => {
    if (!mediaRecordSupported) return;

    if (isRecordingAudio && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      return;
    }

    setApiError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      const chunks = [];
      const startedAt = Date.now();
      setRecordingSeconds(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds(Math.floor((Date.now() - startedAt) / 1000));
      }, 500);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = async () => {
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        stream.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
        setIsRecordingAudio(false);

        const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        const rawMime = (recorder.mimeType || preferredMime || 'audio/webm')
          .split(';')[0]
          .trim()
          .toLowerCase();
        const ext = rawMime.includes('mp4') ? 'm4a' : 'webm';
        const blob = new Blob(chunks, { type: rawMime });

        if (blob.size > MAX_FILE_BYTES) {
          setApiError({
            message: 'Recorded voice note exceeds 3.0 MB limit. Keep voice clips shorter.',
            code: 'ATTACHMENT_TOO_LARGE',
            showByokPrompt: false,
          });
          return;
        }

        const file = new File([blob], `voice-note-${durationSec}s.${ext}`, { type: rawMime });
        try {
          const payload = await readFileAsBase64Payload(file);
          setAttachment({
            ...payload,
            isAudio: true,
            durationSec,
          });
          setExtractedText(
            `[VOICE NOTE IN MEMORY · ${payload.name} · ${formatDuration(durationSec)} · ${payload.sizeKb} KB]\nClick "ANALYZE & VERIFY BRIEF →" to transcribe verbatim via Gemini.`
          );
          setIsDrawerOpen(true);
        } catch (err) {
          setApiError({
            message: err.message || 'Unable to encode voice note.',
            code: 'AUDIO_ENCODE_ERROR',
            showByokPrompt: false,
          });
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingAudio(true);
    } catch (err) {
      setIsRecordingAudio(false);
      setApiError({
        message: err?.message || 'Microphone access denied or unavailable.',
        code: 'MIC_PERMISSION_DENIED',
        showByokPrompt: false,
      });
    }
  };

  /**
   * Restores the curated coffee brand sample and clears active API errors.
   */
  const handleLoadSample = () => {
    setRequestText(SAMPLE_REQUEST_TEXT);
    setAttachment(null);
    setExtractedText(SAMPLE_EXTRACTED_ATTACHMENT_TEXT);
    setApiError(null);

    const freshSample = structuredClone(SAMPLE_API_RESPONSE);
    setAuditResult(freshSample.analysis);
    setVerificationStats(freshSample.verificationStats);
    setSourceTruncated(false);
    setBriefDraft(freshSample.analysis.briefDraft);
    setChecklist(hydrateChecklist(freshSample.analysis.checklist));
    setCanonicalBaseSource(`CLIENT REQUEST TEXT:\n${SAMPLE_REQUEST_TEXT}`);
    setDiffResult(null);
    setClientReplyText('');
    setStatusFilter('All');
    setActiveTab('audit');
    setLastScannedNote('SAMPLE REQUEST LOADED & VERIFIED');
  };

  /**
   * Validates and encodes a single uploaded attachment (<= 3.0 MB) via FileReader.
   */
  const handleAttachmentFile = async (file) => {
    setApiError(null);
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const inferredMime = (file.type || EXTENSION_TO_MIME[ext] || '')
      .split(';')[0]
      .trim()
      .toLowerCase();

    if (!ALLOWED_MIME_TYPES.has(inferredMime)) {
      setApiError({
        message:
          'Unsupported file format. Upload PNG, JPG, WEBP, PDF, or Audio (WEBM, MP4, MP3, WAV, OGG).',
        code: 'UNSUPPORTED_MIME_TYPE',
        showByokPrompt: false,
      });
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setApiError({
        message: 'Attachment exceeds 3.0 MB limit. Upload 1 file under 3.0 MB.',
        code: 'ATTACHMENT_TOO_LARGE',
        showByokPrompt: false,
      });
      return;
    }

    try {
      const payload = await readFileAsBase64Payload(file);
      setAttachment(payload);
      setExtractedText(
        `[READY IN MEMORY · ${payload.name} · ${payload.sizeKb} KB]\nClick "ANALYZE & VERIFY BRIEF →" to extract and verify attachment text via /api/analyze.`
      );
      setIsDrawerOpen(true);
    } catch (err) {
      setApiError({
        message: err.message || 'Unable to read file in browser memory.',
        code: 'FILE_READER_ERROR',
        showByokPrompt: false,
      });
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    handleAttachmentFile(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleAttachmentFile(file);
  };

  const handleClearAttachment = () => {
    setAttachment(null);
    setExtractedText(SAMPLE_EXTRACTED_ATTACHMENT_TEXT);
  };

  /**
   * Sends requestText + optional FileReader attachment payload to POST /api/analyze,
   * forwarding the user's in-memory BYOK key via x-gemini-api-key header when present.
   */
  const handleAnalyze = async () => {
    if (!requestText.trim() && !attachment) {
      setApiError({
        message: 'Paste a client request or attach a file before scanning.',
        code: 'EMPTY_REQUEST',
        showByokPrompt: false,
      });
      return;
    }

    setIsScanning(true);
    setApiError(null);

    try {
      const headers = {
        'Content-Type': 'application/json',
      };

      // Forward user's in-memory BYOK key directly to serverless proxy without storing it
      if (apiKey && apiKey.trim()) {
        headers['x-gemini-api-key'] = apiKey.trim();
      }

      const payload = {
        requestText: requestText.trim(),
        attachment: attachment
          ? {
              name: attachment.name,
              mimeType: attachment.mimeType,
              base64Data: attachment.base64Data,
            }
          : null,
      };

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const errorCode = errData?.code || `HTTP_${response.status}`;
        const fallbackMsg =
          response.status === 504
            ? 'Serverless scan timed out (HTTP 504). Upstream Gemini models are busy—retry or add your own Gemini API key for priority throughput.'
            : `HTTP ${response.status} error from /api/analyze.`;

        setApiError({
          message: errData?.error || fallbackMsg,
          code: errorCode,
          stage: errData?.stage || '',
          showByokPrompt: true,
        });
        return;
      }

      const data = await response.json().catch(() => null);

      if (!data?.analysis) {
        setApiError({
          message: 'Serverless function returned an unexpected empty response.',
          code: 'INVALID_API_RESPONSE',
          showByokPrompt: false,
        });
        return;
      }

      // Sync verified audit results, extracted attachment text, and inline brief editor
      setAuditResult(data.analysis);
      setVerificationStats(
        data.verificationStats || { totalQuoted: 0, verifiedCount: 0, downgradedCount: 0 }
      );
      setSourceTruncated(Boolean(data.sourceTruncated));
      setBriefDraft(structuredClone(data.analysis.briefDraft));
      setChecklist(hydrateChecklist(data.analysis.checklist));
      setDiffResult(null);
      setStatusFilter('All');

      const combinedCanonical = [
        requestText.trim() ? `CLIENT REQUEST TEXT:\n${requestText.trim()}` : '',
        data.extractedAttachmentText ? `ATTACHMENT TEXT:\n${data.extractedAttachmentText}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');
      setCanonicalBaseSource(combinedCanonical);

      if (data.extractedAttachmentText) {
        setExtractedText(data.extractedAttachmentText);
        setIsDrawerOpen(true);
      } else if (!attachment) {
        setExtractedText(SAMPLE_EXTRACTED_ATTACHMENT_TEXT);
      }

      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const keyTag = data.keySource === 'user' ? 'BYOK' : 'DEMO KEY';
      setLastScannedNote(`LIVE SCAN (${keyTag}) · ${timeStr}`);

      // Auto-persist generated result to MongoDB Atlas for authenticated / Tester sessions
      if (session?.token) {
        try {
          const saveRes = await fetch('/api/history', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.token}`,
            },
            body: JSON.stringify({
              projectTitle: data.analysis.briefDraft?.projectTitle || 'Untitled Brief',
              requestText: requestText.trim(),
              extractedAttachmentText: data.extractedAttachmentText || '',
              analysis: {
                ...data.analysis,
                verificationStats: data.verificationStats,
              },
            }),
          });
          const saveData = await saveRes.json().catch(() => null);
          if (saveRes.ok && saveData?.brief?._id) {
            setActiveBriefId(saveData.brief._id);
            setBriefVersion(saveData.brief.version || 1);
            setVersionHistory(saveData.brief.versionHistory || []);
            if (onHistoryChanged) {
              onHistoryChanged();
            }
          }
        } catch {
          // Keep live scan output visible even if background history save fails
        }
      }
    } catch (err) {
      setApiError({
        message:
          err?.message ||
          'Network error reaching /api/analyze. In local Vite dev, run with `vercel dev` or deploy to Vercel.',
        code: 'NETWORK_ERROR',
        showByokPrompt: true,
      });
    } finally {
      setIsScanning(false);
    }
  };

  /**
   * Living Brief Reconciliation (`mode: "reconcile"`): merges client follow-up reply
   * with the previous brief, runs deterministic quote verification, displays v1 -> v2 diff,
   * and auto-saves the new version to MongoDB for authenticated users.
   */
  const handleReconcileReply = async () => {
    const reply = clientReplyText.trim();
    if (!reply) return;

    setIsReconciling(true);
    setApiError(null);

    try {
      const headers = {
        'Content-Type': 'application/json',
      };
      if (apiKey && apiKey.trim()) {
        headers['x-gemini-api-key'] = apiKey.trim();
      }

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mode: 'reconcile',
          previousAnalysis: {
            ...auditResult,
            briefDraft,
            checklist,
          },
          originalSourceText: canonicalBaseSource,
          clientReplyText: reply,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const fallbackMsg =
          response.status === 504
            ? 'Reconciliation timed out (HTTP 504). Upstream Gemini models are busy—retry or add your own Gemini API key.'
            : `HTTP ${response.status} error reconciling client reply.`;
        setApiError({
          message: errData?.error || fallbackMsg,
          code: errData?.code || `HTTP_${response.status}`,
          stage: errData?.stage || '',
          showByokPrompt: true,
        });
        return;
      }

      const data = await response.json().catch(() => null);
      if (!data?.analysis) {
        setApiError({
          message: 'Reconciliation returned an empty analysis payload.',
          code: 'INVALID_RECONCILE_RESPONSE',
          showByokPrompt: false,
        });
        return;
      }

      const prevVersion = briefVersion;
      const nextVersion = prevVersion + 1;
      const nextHistory = [
        ...versionHistory,
        {
          version: prevVersion,
          savedAt: new Date().toISOString(),
          projectTitle: briefDraft.projectTitle || 'Untitled Brief',
          changeLog: data.changeLog || [],
        },
      ];

      setAuditResult(data.analysis);
      setVerificationStats(
        data.verificationStats || { totalQuoted: 0, verifiedCount: 0, downgradedCount: 0 }
      );
      setSourceTruncated(Boolean(data.sourceTruncated));
      setBriefDraft(structuredClone(data.analysis.briefDraft));
      setChecklist(hydrateChecklist(data.analysis.checklist));
      setCanonicalBaseSource(data.updatedCanonicalSource || canonicalBaseSource);
      setBriefVersion(nextVersion);
      setVersionHistory(nextHistory);
      setDiffResult({
        prevVersion,
        nextVersion,
        changeLog: Array.isArray(data.changeLog) ? data.changeLog : [],
      });
      setClientReplyText('');
      setIsReconcileOpen(false);
      setStatusFilter('All');

      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setLastScannedNote(`RECONCILED v${prevVersion} → v${nextVersion} · ${timeStr}`);

      if (session?.token) {
        try {
          const saveRes = await fetch('/api/history', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.token}`,
            },
            body: JSON.stringify({
              briefId: activeBriefId || undefined,
              projectTitle: data.analysis.briefDraft?.projectTitle || 'Untitled Brief',
              requestText: `${requestText.trim()}\n\n--- CLIENT FOLLOW-UP REPLY ---\n${reply}`,
              extractedAttachmentText:
                extractedText === SAMPLE_EXTRACTED_ATTACHMENT_TEXT ? '' : extractedText,
              analysis: {
                ...data.analysis,
                verificationStats: data.verificationStats,
              },
              version: nextVersion,
              versionHistory: nextHistory,
            }),
          });
          const saveData = await saveRes.json().catch(() => null);
          if (saveRes.ok && saveData?.brief?._id) {
            setActiveBriefId(saveData.brief._id);
            if (onHistoryChanged) {
              onHistoryChanged();
            }
          }
        } catch {
          // Non-blocking history sync
        }
      }
    } catch (err) {
      setApiError({
        message: err?.message || 'Network error reaching /api/analyze during reconciliation.',
        code: 'RECONCILE_NETWORK_ERROR',
        showByokPrompt: true,
      });
    } finally {
      setIsReconciling(false);
    }
  };

  /**
   * Inline brief editing handlers.
   */
  const handleBriefScalarChange = (fieldKey, value) => {
    setBriefDraft((prev) => ({ ...prev, [fieldKey]: value }));
  };

  const handleBriefListChange = (listKey, index, value) => {
    setBriefDraft((prev) => {
      const updated = [...(prev[listKey] || [])];
      updated[index] = value;
      return { ...prev, [listKey]: updated };
    });
  };

  const handleAddBriefListItem = (listKey) => {
    setBriefDraft((prev) => ({
      ...prev,
      [listKey]: [...(prev[listKey] || []), 'To be confirmed'],
    }));
  };

  const handleRemoveBriefListItem = (listKey, index) => {
    setBriefDraft((prev) => ({
      ...prev,
      [listKey]: (prev[listKey] || []).filter((_, i) => i !== index),
    }));
  };

  /**
   * Resets blank or unresolved brief fields strictly back to "To be confirmed".
   */
  const handleResetUnresolvedFields = () => {
    setBriefDraft((prev) => {
      const normalizeField = (val) => {
        const trimmed = String(val || '').trim();
        if (!trimmed || trimmed.toLowerCase().includes('tbd')) {
          return 'To be confirmed';
        }
        return trimmed;
      };

      return {
        ...prev,
        projectTitle: normalizeField(prev.projectTitle),
        summary: normalizeField(prev.summary),
        constraints: normalizeField(prev.constraints),
        timeline: normalizeField(prev.timeline),
        responsibilities: normalizeField(prev.responsibilities),
        confirmedDeliverables:
          prev.confirmedDeliverables?.length > 0
            ? prev.confirmedDeliverables.map((d) => normalizeField(d))
            : ['To be confirmed'],
        confirmedFeatures:
          prev.confirmedFeatures?.length > 0
            ? prev.confirmedFeatures.map((f) => normalizeField(f))
            : ['To be confirmed'],
      };
    });

    setChecklist((prev) =>
      prev.map((item) =>
        item.done
          ? item
          : {
              ...item,
              status: 'To be confirmed',
            }
      )
    );
  };

  /**
   * Inline checklist handlers: toggle completion, edit task text, toggle Confirmed status, add item.
   */
  const handleToggleChecklistDone = (id) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const handleEditChecklistTask = (id, task) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, task } : item))
    );
  };

  const handleToggleChecklistStatus = (id) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: item.status === 'Confirmed' ? 'To be confirmed' : 'Confirmed',
            }
          : item
      )
    );
  };

  const handleAddChecklistItem = (e) => {
    e.preventDefault();
    const trimmed = newChecklistTask.trim();
    if (!trimmed) return;
    setChecklist((prev) => [
      ...prev,
      {
        id: `chk-custom-${Date.now()}`,
        task: trimmed,
        status: 'To be confirmed',
        sourceQuote: '',
        done: false,
      },
    ]);
    setNewChecklistTask('');
  };

  const handleCopyBrief = async () => {
    const markdown = buildBriefMarkdown(briefDraft, checklist);
    try {
      await navigator.clipboard.writeText(markdown);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = markdown;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'absolute';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 1800);
  };

  const handleDownloadDocx = async () => {
    setIsExportingDocx(true);
    try {
      await downloadDocx(briefDraft, checklist);
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleCopyQuestions = async () => {
    const questions = auditResult.clientQuestions || [];
    const plainText = questions
      .map((item, idx) => `${idx + 1}. [${item.priority}] ${item.question}`)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(plainText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = plainText;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'absolute';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedQuestions(true);
    setTimeout(() => setCopiedQuestions(false), 2000);
  };

  // Prevent blank submission when both text and attachment are empty
  const isSourceEmpty = !requestText.trim() && !attachment;

  // Requirements list filtering
  const requirements = auditResult.requirements || [];
  const filteredRequirements =
    statusFilter === 'All'
      ? requirements
      : requirements.filter((item) => item.status === statusFilter);

  const counts = {
    All: requirements.length,
    Confirmed: requirements.filter((i) => i.status === 'Confirmed').length,
    Unclear: requirements.filter((i) => i.status === 'Unclear').length,
    Missing: requirements.filter((i) => i.status === 'Missing').length,
  };

  // Dynamic No-Guess Guarantee badge computed from backend verificationStats
  const totalQuoted = Number(verificationStats?.totalQuoted || 0);
  const verifiedCount = Number(verificationStats?.verifiedCount || 0);
  const downgradedCount = Number(verificationStats?.downgradedCount || 0);
  const quoteRatioSuffix = totalQuoted > 0 ? ` (${verifiedCount}/${totalQuoted})` : '';
  const guaranteeBadgeText =
    downgradedCount > 0
      ? `NO-GUESS GUARANTEE: ${downgradedCount} AUTO-DOWNGRADED TO UNCLEAR${quoteRatioSuffix}`
      : `NO-GUESS GUARANTEE: 100% QUOTES VERIFIED${quoteRatioSuffix}`;

  const hasPersonalKey = Boolean(apiKey && apiKey.trim());
  const isGuest = !session || session.mode === 'guest' || !session.token;

  const sessionBadgeLabel = session?.user?.isDemoTester
    ? `TESTER: ${session.user.username}`
    : session?.user?.username
      ? `USER: @${session.user.username}`
      : 'GUEST MODE — UNSAVED';

  const sessionBadgeBg = session?.user?.isDemoTester
    ? 'bg-[#D4E96F] text-[#142139]'
    : session?.user
      ? 'bg-[#FFFFFF] text-[#142139]'
      : 'bg-[#F0A0B0] text-[#142139]';

  /**
   * Persists manual inline edits in Editable Brief & Checklist back to MongoDB Atlas.
   */
  const handleSaveChanges = async () => {
    if (isGuest) {
      onSwitchAccount();
      return;
    }

    setIsSavingChanges(true);
    setApiError(null);

    try {
      const response = await fetch('/api/history', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          briefId: activeBriefId || undefined,
          projectTitle: briefDraft.projectTitle || 'Untitled Brief',
          requestText: requestText.trim(),
          extractedAttachmentText:
            extractedText === SAMPLE_EXTRACTED_ATTACHMENT_TEXT ? '' : extractedText,
          analysis: {
            ...auditResult,
            briefDraft,
            checklist,
            verificationStats,
          },
          version: activeBriefId ? briefVersion + 1 : 1,
          versionHistory: activeBriefId
            ? [
                ...versionHistory,
                {
                  version: briefVersion,
                  savedAt: new Date().toISOString(),
                  projectTitle: briefDraft.projectTitle || 'Untitled Brief',
                },
              ]
            : [],
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setApiError({
          message: data?.error || `Failed to save brief (HTTP ${response.status}).`,
          code: `HISTORY_${response.status}`,
          stage: 'save_changes',
          showByokPrompt: false,
        });
        return;
      }

      if (data?.brief?._id) {
        setActiveBriefId(data.brief._id);
        setBriefVersion(data.brief.version || 1);
        setVersionHistory(data.brief.versionHistory || []);
      }

      setSavedSnapshotFeedback(true);
      setTimeout(() => setSavedSnapshotFeedback(false), 2000);
      if (onHistoryChanged) {
        onHistoryChanged();
      }
    } catch (err) {
      setApiError({
        message: err?.message || 'Network error saving changes to /api/history.',
        code: 'HISTORY_SAVE_ERROR',
        stage: 'save_changes',
        showByokPrompt: false,
      });
    } finally {
      setIsSavingChanges(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F1EDE3]">
      {/* Dedicated Workspace Header Bar */}
      <header className="sticky top-0 z-50 border-b-[1.5px] border-[#142139] bg-[#F1EDE3]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          {/* Left: Clickable Brand Mark + Back to Home */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onBackToHome}
              className="flex cursor-pointer items-center gap-2 text-left focus:outline-none"
              aria-label="Return to BriefReady Homepage"
            >
              <span
                className="text-lg font-extrabold tracking-tight text-[#E91C25] sm:text-xl"
                style={{ fontFamily: "'Syne', sans-serif" }}
              >
                BriefReady
              </span>
              <span className="hidden h-6 w-[1.5px] bg-[#142139] sm:block" aria-hidden="true" />
              <span
                className="hidden text-xs font-bold tracking-[0.04em] text-[#142139] sm:inline"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                By FTS.19
              </span>
            </button>

            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-2.5 py-1.5 font-mono-tech text-[11px] font-bold text-[#142139] transition-colors hover:bg-[#D4E96F]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>BACK TO HOME</span>
            </button>
          </div>

          {/* Center: Active Session Badge */}
          <div className="order-3 flex w-full justify-start lg:order-2 lg:w-auto lg:justify-center">
            <span
              className={`inline-flex items-center gap-2 rounded-[2px] border-[1.5px] border-[#142139] px-3 py-1.5 font-mono-tech text-[11px] font-bold tracking-[0.06em] ${sessionBadgeBg}`}
            >
              <UserCheck className="h-3.5 w-3.5 shrink-0" />
              <span>{sessionBadgeLabel}</span>
            </span>
          </div>

          {/* Right: Saved Briefs Drawer + API Key + Switch Account / Logout */}
          <div className="order-2 flex flex-wrap items-center gap-2 lg:order-3">
            <button
              type="button"
              onClick={onOpenHistory}
              className="brutal-btn inline-flex items-center gap-1.5 bg-[#FFFFFF] px-3 py-1.5 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#142139] hover:bg-[#D4E96F]"
            >
              <History className="h-3.5 w-3.5 text-[#E91C25]" />
              <span>SAVED BRIEFS</span>
              <span className="rounded-[2px] border border-[#142139] bg-[#142139] px-1.5 py-0.2 text-[10px] text-[#D4E96F]">
                {isGuest ? '0' : savedBriefsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenApiKeyModal}
              className={`brutal-btn inline-flex items-center gap-1.5 px-3 py-1.5 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#142139] ${
                hasPersonalKey ? 'bg-[#D4E96F]' : 'bg-[#FFFFFF] hover:bg-[#D4E96F]'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5 text-[#E91C25]" />
              <span>{hasPersonalKey ? 'KEY ACTIVE' : 'API KEY'}</span>
            </button>

            <button
              type="button"
              onClick={onSwitchAccount}
              className="brutal-btn inline-flex items-center gap-1.5 bg-[#142139] px-3 py-1.5 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#F1EDE3] hover:bg-[#E91C25]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">SWITCH ACCOUNT / LOGOUT</span>
              <span className="sm:hidden">ACCOUNT</span>
            </button>
          </div>
        </div>
      </header>

      <section
        id="workspace"
        className="scroll-mt-16 overflow-x-clip bg-[#F1EDE3] py-8 sm:py-12"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Guest Session Caution Banner */}
          {isGuest && (
            <div
              role="status"
              className="brutal-border brutal-shadow mb-6 flex flex-col justify-between gap-3 rounded-[4px] bg-[#F0A0B0] p-4 text-[#142139] sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E91C25]" />
                <p className="text-xs font-medium leading-relaxed sm:text-sm">
                  <strong>GUEST SESSION CAUTION:</strong> Your briefs are NOT saved to history and
                  will reset on refresh. Switch to the Demo Tester account or Sign In to save &amp;
                  version your briefs.
                </p>
              </div>
              <button
                type="button"
                onClick={onSwitchAccount}
                className="brutal-btn shrink-0 bg-[#FFFFFF] px-3.5 py-2 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#142139] hover:bg-[#D4E96F]"
              >
                SWITCH TO TESTER / SIGN IN
              </button>
            </div>
          )}

          {/* Section Heading & Dynamic BYOK Status Strip */}
          <div className="mb-8 flex flex-col justify-between gap-4 border-b-[1.5px] border-[#142139] pb-6 md:flex-row md:items-end">
            <div>
              <span className="font-mono-tech text-xs font-bold tracking-[0.12em] text-[#E91C25]">
                [ WORKSPACE ] // VERIFICATION BENCH
              </span>
              <h1 className="font-syne mt-2 text-2xl tracking-tight text-[#142139] sm:text-4xl">
                CLIENT REQUEST VERIFICATION BENCH
              </h1>
            </div>

            {/* Interactive Top Status Strip */}
            <div className="flex flex-wrap items-center gap-2.5">
              {!isGuest && (
                <button
                  type="button"
                  onClick={handleSaveChanges}
                  disabled={isSavingChanges}
                  className={`inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] px-3 py-1.5 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#142139] transition-colors disabled:opacity-60 ${
                    savedSnapshotFeedback ? 'bg-[#D4E96F]' : 'bg-[#FFFFFF] hover:bg-[#D4E96F]'
                  }`}
                >
                  <BookmarkPlus className="h-3.5 w-3.5 text-[#E91C25]" />
                  <span>
                    {isSavingChanges
                      ? 'SAVING...'
                      : savedSnapshotFeedback
                        ? 'SAVED TO HISTORY ✓'
                        : `SAVE CHANGES (v${briefVersion})`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenApiKeyModal}
                className={`inline-flex max-w-full items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] px-3 py-1.5 text-left font-mono-tech text-[10px] font-bold tracking-[0.04em] text-[#142139] transition-colors sm:text-[11px] sm:tracking-[0.06em] ${
                  hasPersonalKey
                    ? 'bg-[#D4E96F] hover:bg-[#FFFFFF]'
                    : 'bg-[#F0A0B0] hover:bg-[#D4E96F]'
                }`}
                title="Click to configure your in-memory Gemini API key"
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0" />
                <span className="break-words">
                  {hasPersonalKey
                    ? 'USING PERSONAL GEMINI KEY (ACTIVE)'
                    : 'USING SHARED DEMO KEY (MAY RATE-LIMIT)'}
                </span>
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#142139] px-3 py-1.5 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#F1EDE3]">
                <Lock className="h-3.5 w-3.5 text-[#D4E96F]" />
                ZERO DATA STORED
              </span>
            </div>
          </div>

        {/* 2-Column Split Workbench: 5 cols left / 7 cols right */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT PANE: 01 // CLIENT REQUEST SOURCE */}
          <div className="brutal-border brutal-shadow flex min-w-0 flex-col rounded-[4px] bg-[#FFFFFF] p-4 sm:p-6 lg:col-span-5">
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

            {/* Dual-Engine Voice & Multilingual Capture Bar */}
            <div className="mt-4 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]">
                  <Languages className="h-3.5 w-3.5 text-[#E91C25]" />
                  VOICE &amp; REGIONAL CAPTURE
                </span>

                <select
                  aria-label="Voice Capture Language"
                  value={voiceLang}
                  onChange={(e) => setVoiceLang(e.target.value)}
                  className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-2 py-1 font-mono-tech text-[10px] font-bold normal-case text-[#142139] focus:outline-none"
                >
                  {VOICE_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {/* Button 1: LIVE DICTATE (Web Speech API) */}
                <button
                  type="button"
                  onClick={handleToggleDictate}
                  disabled={!speechSupported || isRecordingAudio}
                  title={
                    speechSupported
                      ? 'Dictate live into request box using Web Speech API'
                      : 'Web Speech API not supported in this browser. Use RECORD VOICE NOTE instead.'
                  }
                  className={`inline-flex items-center justify-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] px-3 py-2 font-mono-tech text-[11px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    isDictating
                      ? 'bg-[#E91C25] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] text-[#142139] hover:bg-[#D4E96F]'
                  }`}
                >
                  {isDictating ? (
                    <>
                      <span className="h-2 w-2 animate-ping rounded-full bg-[#FFFFFF]" />
                      <MicOff className="h-3.5 w-3.5" />
                      <span>LISTENING... (STOP)</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5 text-[#E91C25]" />
                      <span>LIVE DICTATE</span>
                    </>
                  )}
                </button>

                {/* Button 2: RECORD VOICE NOTE (MediaRecorder -> Gemini Transcription) */}
                <button
                  type="button"
                  onClick={handleToggleRecordVoiceNote}
                  disabled={!mediaRecordSupported || isDictating}
                  title={
                    mediaRecordSupported
                      ? 'Record audio clip (<= 3.0 MB) for verbatim Gemini transcription'
                      : 'Audio recording not supported in this browser.'
                  }
                  className={`inline-flex items-center justify-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] px-3 py-2 font-mono-tech text-[11px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    isRecordingAudio
                      ? 'bg-[#E91C25] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] text-[#142139] hover:bg-[#F0A0B0]'
                  }`}
                >
                  {isRecordingAudio ? (
                    <>
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[#FFFFFF]" />
                      <Square className="h-3 w-3 fill-current" />
                      <span>REC {formatDuration(recordingSeconds)} (STOP)</span>
                    </>
                  ) : (
                    <>
                      <Radio className="h-3.5 w-3.5 text-[#E91C25]" />
                      <span>RECORD VOICE NOTE</span>
                    </>
                  )}
                </button>
              </div>

              {isDictating && interimTranscript && (
                <p className="mt-2 rounded-[2px] border border-[#142139] bg-[#FFFFFF] px-2.5 py-1.5 font-mono-tech text-[10px] normal-case text-[#142139]/80">
                  Live preview: {interimTranscript}
                </p>
              )}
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
                  accept=".png,.jpg,.jpeg,.webp,.pdf,.webm,.m4a,.mp3,.wav,.ogg,image/png,image/jpeg,image/webp,application/pdf,audio/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <FileUp className="mx-auto h-5 w-5 text-[#E91C25]" />
                <p className="mt-2 font-mono-tech text-xs font-bold tracking-[0.06em] text-[#142139]">
                  DROP ATTACHMENT OR CLICK TO BROWSE
                </p>
                <p className="mt-1 text-xs text-[#142139]/80">
                  Supported formats: PNG, JPG, WEBP, PDF, or Audio
                </p>
              </div>

              {/* Caution Banner */}
              <div className="mt-2 flex items-start gap-2 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F0A0B0] px-3 py-2 text-[11px] font-medium text-[#142139]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Max 3.0 MB · 1 file per scan · Processed in memory only (never stored)
                </span>
              </div>

              {/* Shared Server Key Caution Banner (shown whenever no personal BYOK key is set) */}
              {!hasPersonalKey && (
                <div className="mt-2 flex flex-col gap-2 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-3 py-2.5 text-[11px] leading-relaxed text-[#142139]">
                  <div className="flex items-start gap-2">
                    <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E91C25]" />
                    <span>
                      SHARED SERVER KEY ACTIVE — Server API keys may be busy or rate-limited. Add
                      your own Gemini API key for priority, uninterrupted scans.
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={onOpenApiKeyModal}
                      className="inline-flex items-center font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#E91C25] underline decoration-[#142139] underline-offset-4 hover:text-[#142139]"
                    >
                      ADD OWN KEY →
                    </button>
                  </div>
                </div>
              )}

              {/* Active Attachment / Voice Clip Pill */}
              {attachment && (
                <div className="mt-2 flex items-center justify-between rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-3 py-2 text-xs text-[#142139]">
                  <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono-tech text-[11px] font-bold">
                    {attachment.isAudio && <Volume2 className="h-3.5 w-3.5 shrink-0" />}
                    <span className="truncate">
                      {attachment.isAudio
                        ? `VOICE NOTE · ${
                            attachment.durationSec ? `${formatDuration(attachment.durationSec)} · ` : ''
                          }${attachment.sizeKb} KB`
                        : `${attachment.mimeType.split('/')[1]?.toUpperCase()} · ${attachment.name} (${
                            attachment.sizeKb
                          } KB)`}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleClearAttachment}
                    className="ml-2 inline-flex shrink-0 items-center gap-1 font-mono-tech text-[10px] font-bold text-[#E91C25] hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    REMOVE
                  </button>
                </div>
              )}
            </div>

            {/* Honest API / Validation Error Banner with Quick BYOK Button */}
            {apiError && (
              <div
                role="alert"
                className="mt-3 rounded-[2px] border-[1.5px] border-[#142139] bg-[#E91C25] p-3.5 text-[#FFFFFF]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="min-w-0">
                      <p className="break-words font-mono-tech text-[11px] font-bold tracking-[0.06em]">
                        SCAN BLOCKED // {apiError.code}
                        {apiError.stage ? ` (${apiError.stage})` : ''}
                      </p>
                      <p className="mt-1 break-words text-xs leading-relaxed text-[#FFFFFF]/95">
                        {apiError.message}
                      </p>
                    </div>
                  </div>
                </div>
                {apiError.showByokPrompt && (
                  <button
                    type="button"
                    onClick={onOpenApiKeyModal}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-3 py-1.5 font-mono-tech text-[11px] font-bold text-[#142139] hover:bg-[#FFFFFF]"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    ADD YOUR OWN GEMINI KEY →
                  </button>
                )}
              </div>
            )}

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
                    <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words p-3 font-mono-tech text-[11px] normal-case leading-relaxed text-[#142139]/85">
                      {extractedText}
                    </pre>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Empty-input validation notice */}
            {isSourceEmpty && (
              <p
                role="status"
                className="mt-3 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F0A0B0] px-3 py-2 font-mono-tech text-[11px] font-bold text-[#142139]"
              >
                ENTER A CLIENT REQUEST OR ATTACH A FILE TO SCAN.
              </p>
            )}

            {/* Primary Red Action Button with Crisp Editorial Loading State */}
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isScanning || isSourceEmpty}
              className="brutal-btn mt-4 flex w-full items-center justify-center gap-2 bg-[#E91C25] px-5 py-3.5 font-mono-tech text-xs font-bold tracking-[0.1em] text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm"
            >
              {isScanning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>SCANNING SOURCE · VERIFYING QUOTES...</span>
                </>
              ) : (
                <span>ANALYZE &amp; VERIFY BRIEF →</span>
              )}
            </button>
          </div>

          {/* RIGHT PANE: STRUCTURED REVIEW (7 cols) */}
          <div className="brutal-border brutal-shadow flex min-w-0 flex-col rounded-[4px] bg-[#FFFFFF] p-4 sm:p-6 lg:col-span-7">
            {/* Dynamic Top NO-GUESS GUARANTEE Pill + Version Badge + Scan Timestamp */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[#142139] pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-2 rounded-[2px] border-[1.5px] border-[#142139] px-3 py-1 font-mono-tech text-[11px] font-bold tracking-[0.06em] text-[#142139] ${
                    downgradedCount > 0 ? 'bg-[#F0A0B0]' : 'bg-[#D4E96F]'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {guaranteeBadgeText}
                </span>

                <span className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#142139] px-2.5 py-1 font-mono-tech text-[11px] font-bold text-[#D4E96F]">
                  BRIEF v{briefVersion}
                </span>
              </div>

              <span className="font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]/75">
                {lastScannedNote}
              </span>
            </div>

            {/* Living Brief — Client Reply Reconciliation Card */}
            <div className="mt-4 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3]">
              <button
                type="button"
                onClick={() => setIsReconcileOpen((prev) => !prev)}
                className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left"
              >
                <span className="inline-flex items-center gap-2 font-mono-tech text-xs font-bold tracking-[0.06em] text-[#142139]">
                  <GitCompare className="h-4 w-4 text-[#E91C25]" />
                  <span>RECONCILE CLIENT REPLY (LIVING BRIEF)</span>
                </span>
                <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] font-bold text-[#E91C25]">
                  <span>{isReconcileOpen ? 'HIDE' : 'PASTE REPLY'}</span>
                  {isReconcileOpen ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isReconcileOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden border-t-[1.5px] border-[#142139] bg-[#FFFFFF] p-4"
                  >
                    <p className="text-xs text-[#142139]/80">
                      Paste your client&apos;s answers to the clarification questions. Verified
                      answers automatically promote &ldquo;To be confirmed&rdquo; fields to
                      Confirmed with verbatim quotes.
                    </p>
                    <textarea
                      rows={3}
                      value={clientReplyText}
                      onChange={(e) => setClientReplyText(e.target.value)}
                      placeholder="Paste the client's email or chat reply to your questions..."
                      className="mt-2.5 w-full resize-y rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] p-3 text-xs leading-relaxed text-[#142139] placeholder:text-[#142139]/45 focus:bg-[#FFFFFF] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleReconcileReply}
                      disabled={isReconciling || !clientReplyText.trim()}
                      className="brutal-btn mt-3 flex w-full items-center justify-center gap-2 bg-[#E91C25] px-4 py-2.5 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      {isReconciling ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>RECONCILING REPLY · VERIFYING QUOTES...</span>
                        </>
                      ) : (
                        <span>UPDATE BRIEF &amp; COMPUTE DIFF →</span>
                      )}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Highlighted WHAT CHANGED (v1 -> v2) Diff Banner */}
            {diffResult && (
              <div
                role="status"
                className="mt-4 rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F]/40 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-[#142139] pb-2">
                  <span className="inline-flex items-center gap-2 font-mono-tech text-xs font-bold tracking-[0.06em] text-[#142139]">
                    <GitCompare className="h-4 w-4 text-[#E91C25]" />
                    WHAT CHANGED (v{diffResult.prevVersion} → v{diffResult.nextVersion})
                  </span>
                  <span className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#142139]">
                    {diffResult.changeLog.length} UPDATE
                    {diffResult.changeLog.length === 1 ? '' : 'S'}
                  </span>
                </div>

                {diffResult.changeLog.length === 0 ? (
                  <p className="mt-2.5 text-xs text-[#142139]/85">
                    No requirements cleared the verbatim quote gate for promotion—open items remain
                    marked &ldquo;To be confirmed&rdquo;.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {diffResult.changeLog.map((change, idx) => (
                      <li
                        key={idx}
                        className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-2.5 text-xs text-[#142139]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#142139]">
                            {change.fieldOrRequirement}
                          </span>
                          <span className="rounded-[2px] border border-[#142139] bg-[#D4E96F] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#142139]">
                            {change.oldStatus} → {change.newStatus}
                          </span>
                        </div>
                        {change.newValue && (
                          <p className="mt-1 text-[#142139]/85">{change.newValue}</p>
                        )}
                        {change.verifiedQuote && (
                          <p className="mt-1 font-mono-tech text-[10px] normal-case text-[#142139]/75">
                            Quote: &ldquo;{change.verifiedQuote}&rdquo;
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Source Truncation Notice (when canonicalSourceText exceeded 40,000 chars) */}
            {sourceTruncated && (
              <div
                role="status"
                className="mt-3 flex items-center gap-2 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F0A0B0] px-3 py-2 font-mono-tech text-[11px] font-bold text-[#142139]"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#E91C25]" />
                <span>
                  SOURCE CAPPED AT 40,000 CHARS TO PROTECT LATENCY &amp; TOKEN LIMITS.
                </span>
              </div>
            )}

            {/* Verdict Summary Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border-[1.5px] border-[#142139] bg-[#142139] px-4 py-2.5 text-[#F1EDE3]">
              <span className="font-syne text-sm tracking-wide">
                {briefDraft.projectTitle || 'To be confirmed'}
              </span>
              <span className="font-mono-tech text-[11px] font-bold text-[#D4E96F]">
                {counts.Confirmed} CONFIRMED · {counts.Unclear} UNCLEAR · {counts.Missing} MISSING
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

                {/* Vague Terms & Open Decisions Box */}
                <div className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#F0A0B0] p-4">
                  <div className="flex items-center gap-2 font-mono-tech text-xs font-bold tracking-[0.06em] text-[#142139]">
                    <AlertTriangle className="h-4 w-4 text-[#E91C25]" />
                    <span>Vague Terms &amp; Open Decisions</span>
                  </div>

                  {auditResult.vagueTerms?.length > 0 && (
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {auditResult.vagueTerms.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-2.5 text-xs text-[#142139]"
                        >
                          <span className="inline-block rounded-[2px] border border-[#142139] bg-[#F0A0B0] px-1.5 py-0.5 font-mono-tech text-[11px] font-bold">
                            {item.term}
                          </span>
                          <p className="mt-1.5 leading-snug text-[#142139]/85">{item.whyVague}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {auditResult.openDecisions?.length > 0 && (
                    <div className="mt-3 space-y-1.5 border-t-[1.5px] border-[#142139]/25 pt-3">
                      {auditResult.openDecisions.map((od, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-2 rounded-[2px] border border-[#142139] bg-[#F1EDE3] px-2.5 py-1.5 text-xs text-[#142139]"
                        >
                          <span>{od.decision}</span>
                          <span className="shrink-0 rounded-[2px] border border-[#142139] bg-[#FFFFFF] px-1.5 py-0.5 font-mono-tech text-[10px] font-bold">
                            {od.impact}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Audit Cards across Deliverables, Features, Constraints, Dates, Responsibilities */}
                <div className="grid max-h-[500px] grid-cols-1 gap-3 overflow-y-auto pr-1">
                  {filteredRequirements.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-2 py-0.5 font-mono-tech text-[10px] font-bold tracking-[0.08em] text-[#142139]">
                            {item.category}
                          </span>
                          {item.autoDowngraded && (
                            <span className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#E91C25] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#FFFFFF]">
                              AUTO-DOWNGRADED
                            </span>
                          )}
                        </div>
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
                        {item.rationale}
                      </p>

                      {/* Verbatim Quote Box */}
                      <div className="mt-3 flex items-start gap-2 rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-3 py-2 text-xs text-[#142139]">
                        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E91C25]" />
                        <span className="min-w-0 break-words font-mono-tech text-[11px] normal-case leading-snug">
                          {item.exactQuote
                            ? `"${item.exactQuote}"`
                            : 'NO VERBATIM QUOTE IN SOURCE — FLAGGED AS MISSING'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 2: INLINE EDITABLE BRIEF & CHECKLIST */}
            {activeTab === 'brief' && (
              <div className="mt-5 space-y-5">
                {/* Inline-Editable Verified Brief Fields */}
                <div className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-[#142139] pb-2.5">
                    <span className="font-mono-tech text-xs font-bold tracking-[0.06em] text-[#142139]">
                      INLINE-EDITABLE VERIFIED BRIEF
                    </span>
                    <button
                      type="button"
                      onClick={handleResetUnresolvedFields}
                      className="inline-flex items-center gap-1 rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-2.5 py-1 font-mono-tech text-[10px] font-bold text-[#142139] hover:bg-[#F0A0B0]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      RESET UNRESOLVED TO &quot;To be confirmed&quot;
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="block font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]">
                        Project Title
                      </label>
                      <input
                        type="text"
                        value={briefDraft.projectTitle || ''}
                        onChange={(e) => handleBriefScalarChange('projectTitle', e.target.value)}
                        className="mt-1 w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-2.5 py-2 text-xs font-semibold text-[#142139] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]">
                        Verified Summary
                      </label>
                      <textarea
                        rows={2}
                        value={briefDraft.summary || ''}
                        onChange={(e) => handleBriefScalarChange('summary', e.target.value)}
                        className="mt-1 w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-2.5 py-2 text-xs text-[#142139] focus:outline-none"
                      />
                    </div>

                    {[
                      ['timeline', 'Timeline'],
                      ['constraints', 'Constraints & Budget'],
                    ].map(([key, label]) => {
                      const val = briefDraft[key] || '';
                      const isUnconfirmed = val.toLowerCase().includes('to be confirmed');
                      return (
                        <div key={key}>
                          <label className="block font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]">
                            {label}
                          </label>
                          <input
                            type="text"
                            value={val}
                            onChange={(e) => handleBriefScalarChange(key, e.target.value)}
                            className={`mt-1 w-full rounded-[2px] border-[1.5px] border-[#142139] px-2.5 py-2 text-xs font-medium text-[#142139] focus:outline-none ${
                              isUnconfirmed ? 'bg-[#F0A0B0]/45' : 'bg-[#FFFFFF]'
                            }`}
                          />
                        </div>
                      );
                    })}

                    <div className="sm:col-span-2">
                      <label className="block font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]">
                        Responsibilities &amp; Asset Ownership
                      </label>
                      <input
                        type="text"
                        value={briefDraft.responsibilities || ''}
                        onChange={(e) => handleBriefScalarChange('responsibilities', e.target.value)}
                        className={`mt-1 w-full rounded-[2px] border-[1.5px] border-[#142139] px-2.5 py-2 text-xs font-medium text-[#142139] focus:outline-none ${
                          (briefDraft.responsibilities || '').toLowerCase().includes('to be confirmed')
                            ? 'bg-[#F0A0B0]/45'
                            : 'bg-[#FFFFFF]'
                        }`}
                      />
                    </div>

                    {/* Editable Confirmed Deliverables Array */}
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]">
                          Confirmed Deliverables
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddBriefListItem('confirmedDeliverables')}
                          className="inline-flex items-center gap-0.5 font-mono-tech text-[10px] font-bold text-[#E91C25] hover:underline"
                        >
                          <Plus className="h-3 w-3" /> ADD
                        </button>
                      </div>
                      <div className="mt-1.5 space-y-1.5">
                        {(briefDraft.confirmedDeliverables || []).map((deliv, idx) => (
                          <div key={idx} className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={deliv}
                              onChange={(e) =>
                                handleBriefListChange('confirmedDeliverables', idx, e.target.value)
                              }
                              className="w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#142139] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveBriefListItem('confirmedDeliverables', idx)
                              }
                              className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-1.5 text-[#E91C25] hover:bg-[#F0A0B0]"
                              aria-label="Remove deliverable"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Editable Confirmed Features Array */}
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]">
                          Confirmed Features
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddBriefListItem('confirmedFeatures')}
                          className="inline-flex items-center gap-0.5 font-mono-tech text-[10px] font-bold text-[#E91C25] hover:underline"
                        >
                          <Plus className="h-3 w-3" /> ADD
                        </button>
                      </div>
                      <div className="mt-1.5 space-y-1.5">
                        {(briefDraft.confirmedFeatures || []).map((feat, idx) => (
                          <div key={idx} className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={feat}
                              onChange={(e) =>
                                handleBriefListChange('confirmedFeatures', idx, e.target.value)
                              }
                              className="w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#142139] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveBriefListItem('confirmedFeatures', idx)}
                              className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-1.5 text-[#E91C25] hover:bg-[#F0A0B0]"
                              aria-label="Remove feature"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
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
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-3 py-2"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleToggleChecklistDone(item.id)}
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border-[1.5px] border-[#142139] ${
                              item.done ? 'bg-[#D4E96F]' : 'bg-[#FFFFFF]'
                            }`}
                            aria-label={`Toggle ${item.task}`}
                          >
                            {item.done && <Check className="h-3 w-3 text-[#142139]" />}
                          </button>
                          <input
                            type="text"
                            value={item.task}
                            onChange={(e) => handleEditChecklistTask(item.id, e.target.value)}
                            className="w-full min-w-0 bg-transparent text-xs font-medium text-[#142139] focus:bg-[#FFFFFF] focus:px-1.5 focus:py-0.5 focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleChecklistStatus(item.id)}
                          className={`shrink-0 rounded-[2px] border border-[#142139] px-2 py-0.5 font-mono-tech text-[10px] font-bold ${
                            item.status === 'Confirmed' ? 'bg-[#D4E96F]' : 'bg-[#F0A0B0]'
                          }`}
                          title="Click to toggle Confirmed / To be confirmed"
                        >
                          {item.status}
                        </button>
                      </li>
                    ))}
                  </ul>

                  {/* Add Custom Checklist Item */}
                  <form onSubmit={handleAddChecklistItem} className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={newChecklistTask}
                      onChange={(e) => setNewChecklistTask(e.target.value)}
                      placeholder="Add checklist deliverable..."
                      className="w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-3 py-2 text-xs text-[#142139] placeholder:text-[#142139]/45 focus:bg-[#FFFFFF] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex shrink-0 items-center gap-1 rounded-[2px] border-[1.5px] border-[#142139] bg-[#142139] px-3 py-2 font-mono-tech text-[11px] font-bold text-[#FFFFFF] hover:bg-[#E91C25]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      ADD ITEM
                    </button>
                  </form>
                </div>

                {/* Action Bar: Save Changes + Copy Brief + Zero-Token Client-Side .DOCX, .PDF, .MD Exports */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border-[1.5px] border-[#142139] bg-[#142139] p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveChanges}
                      disabled={isSavingChanges}
                      title={
                        isGuest
                          ? 'Sign in or switch to Demo Tester to save changes to MongoDB Atlas'
                          : 'Save inline edits to MongoDB Atlas history'
                      }
                      className={`inline-flex items-center gap-2 rounded-[2px] border-[1.5px] px-3.5 py-2 font-mono-tech text-xs font-bold transition-colors disabled:opacity-60 ${
                        savedSnapshotFeedback
                          ? 'border-[#142139] bg-[#D4E96F] text-[#142139]'
                          : isGuest
                            ? 'border-[#F0A0B0] bg-[#1D2E4D] text-[#F0A0B0] hover:bg-[#F0A0B0] hover:text-[#142139]'
                            : 'border-[#D4E96F] bg-[#E91C25] text-[#FFFFFF] hover:bg-[#D4E96F] hover:text-[#142139]'
                      }`}
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      <span>
                        {isSavingChanges
                          ? 'SAVING...'
                          : savedSnapshotFeedback
                            ? 'SAVED TO HISTORY ✓'
                            : isGuest
                              ? 'SAVE CHANGES (SIGN IN)'
                              : 'SAVE CHANGES'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyBrief}
                      className={`inline-flex items-center gap-2 rounded-[2px] border-[1.5px] px-3.5 py-2 font-mono-tech text-xs font-bold transition-colors ${
                        copiedBrief
                          ? 'border-[#142139] bg-[#D4E96F] text-[#142139]'
                          : 'border-[#FFFFFF] bg-[#1D2E4D] text-[#FFFFFF] hover:bg-[#D4E96F] hover:text-[#142139]'
                      }`}
                    >
                      {copiedBrief ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedBrief ? 'Copied!' : 'Copy Brief'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#F1EDE3]/80">
                      ZERO-TOKEN EXPORT:
                    </span>
                    <button
                      type="button"
                      onClick={handleDownloadDocx}
                      disabled={isExportingDocx}
                      className="inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-3 py-1.5 font-mono-tech text-xs font-bold text-[#142139] hover:bg-[#D4E96F] disabled:opacity-60"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {isExportingDocx ? 'BUILDING...' : '.DOCX'}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadPdf(briefDraft, checklist)}
                      className="inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-3 py-1.5 font-mono-tech text-xs font-bold text-[#142139] hover:bg-[#F0A0B0]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      .PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadMarkdown(briefDraft, checklist)}
                      className="inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-3 py-1.5 font-mono-tech text-xs font-bold text-[#142139] hover:bg-[#FFFFFF]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      .MD
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: CLIENT QUESTIONS (Strictly plain-text copy with toast, NO download buttons) */}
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
                      PLAIN-TEXT EMAIL / SLACK READY
                    </span>
                  </div>

                  <ol className="mt-4 space-y-3">
                    {(auditResult.clientQuestions || []).map((item, idx) => (
                      <li
                        key={`${idx}-${item.priority}`}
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
                        {item.reason && (
                          <p className="mt-1.5 font-mono-tech text-[10px] normal-case text-[#142139]/75">
                            Why ask: {item.reason}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Single Copy Questions as Plain Text button + toast confirmation (no download buttons) */}
                <button
                  type="button"
                  onClick={handleCopyQuestions}
                  className={`brutal-btn flex w-full items-center justify-center gap-2 px-5 py-3.5 font-mono-tech text-xs font-bold tracking-[0.08em] ${
                    copiedQuestions
                      ? 'bg-[#D4E96F] text-[#142139]'
                      : 'bg-[#142139] text-[#FFFFFF] hover:bg-[#E91C25]'
                  }`}
                >
                  {copiedQuestions ? (
                    <CheckCircle2 className="h-4 w-4 text-[#142139]" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span>
                    {copiedQuestions ? 'Copied!' : 'Copy Questions as Plain Text'}
                  </span>
                </button>

                <AnimatePresence>
                  {copiedQuestions && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#D4E96F] px-3.5 py-2 text-center font-mono-tech text-xs font-bold text-[#142139]"
                      role="status"
                    >
                      QUESTIONS COPIED AS PLAIN TEXT — READY TO PASTE
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
        </div>
      </section>
    </div>
  );
}
