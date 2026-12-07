import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { jsPDF } from 'jspdf';

/**
 * Zero-Token Client-Side Multi-Format Exporters (.MD, .DOCX, .PDF).
 * Takes the current edited `briefDraft` and `checklist` and builds all three
 * file formats 100% inside the browser with zero API calls.
 */

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function sanitizeFilenameSlug(title) {
  const base = (title || 'verified-brief')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return base || 'verified-brief';
}

function normalizeListItems(list) {
  if (!Array.isArray(list) || list.length === 0) {
    return ['To be confirmed'];
  }
  const cleaned = list.map((item) => String(item || '').trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : ['To be confirmed'];
}

/**
 * Formats the edited briefDraft and deliverables checklist as clean Markdown.
 * Reused by both clipboard "Copy Brief" and `downloadMarkdown`.
 */
export function buildBriefMarkdown(brief = {}, checklist = []) {
  const deliverables = normalizeListItems(brief.confirmedDeliverables);
  const features = normalizeListItems(brief.confirmedFeatures);

  const lines = [
    `# ${brief.projectTitle || 'To be confirmed'}`,
    '',
    '> Verified by BriefReady (Team FTS.19 · CodeAstra India 2026) — Zero-Guess Specification',
    '',
    '## Summary',
    brief.summary || 'To be confirmed',
    '',
    '## Confirmed Deliverables',
    ...deliverables.map((item) => `- ${item}`),
    '',
    '## Confirmed Features',
    ...features.map((item) => `- ${item}`),
    '',
    '## Scope & Decision Parameters',
    `- **Constraints:** ${brief.constraints || 'To be confirmed'}`,
    `- **Timeline:** ${brief.timeline || 'To be confirmed'}`,
    `- **Responsibilities:** ${brief.responsibilities || 'To be confirmed'}`,
    '',
    '## Deliverables Checklist',
    ...(checklist.length > 0
      ? checklist.map((item) => {
          const mark = item.done || item.status === 'Confirmed' ? '[x]' : '[ ]';
          return `- ${mark} ${item.task} _(${item.status})_`;
        })
      : ['- [ ] To be confirmed']),
  ];

  return lines.join('\n');
}

/**
 * Triggers a client-side Markdown (.md) download via Blob.
 */
export function downloadMarkdown(brief, checklist) {
  const markdown = buildBriefMarkdown(brief, checklist);
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const slug = sanitizeFilenameSlug(brief?.projectTitle);
  triggerBlobDownload(blob, `${slug}-briefready.md`);
}

/**
 * Generates a formatted Word (.docx) file using the `docx` library
 * (`Document`, `Packer`, `Paragraph`, `HeadingLevel`, `TextRun`).
 */
export async function downloadDocx(brief = {}, checklist = []) {
  const deliverables = normalizeListItems(brief.confirmedDeliverables);
  const features = normalizeListItems(brief.confirmedFeatures);

  const children = [
    new Paragraph({
      text: brief.projectTitle || 'To be confirmed',
      heading: HeadingLevel.TITLE,
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Verified by BriefReady (Team FTS.19 · CodeAstra India 2026) — Unconfirmed items strictly marked "To be confirmed".',
          italics: true,
          color: '142139',
          size: 20,
        }),
      ],
      spacing: { after: 240 },
    }),

    new Paragraph({
      text: 'Summary',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 160, after: 80 },
    }),
    new Paragraph({
      text: brief.summary || 'To be confirmed',
      spacing: { after: 180 },
    }),

    new Paragraph({
      text: 'Confirmed Deliverables',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 160, after: 80 },
    }),
    ...deliverables.map(
      (item) =>
        new Paragraph({
          text: item,
          bullet: { level: 0 },
          spacing: { after: 60 },
        })
    ),

    new Paragraph({
      text: 'Confirmed Features',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 160, after: 80 },
    }),
    ...features.map(
      (item) =>
        new Paragraph({
          text: item,
          bullet: { level: 0 },
          spacing: { after: 60 },
        })
    ),

    new Paragraph({
      text: 'Scope & Decision Parameters',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 160, after: 80 },
    }),
    ...[
      ['Constraints', brief.constraints || 'To be confirmed'],
      ['Timeline', brief.timeline || 'To be confirmed'],
      ['Responsibilities', brief.responsibilities || 'To be confirmed'],
    ].map(
      ([label, value]) =>
        new Paragraph({
          children: [
            new TextRun({ text: `${label}: `, bold: true }),
            new TextRun({ text: value }),
          ],
          spacing: { after: 80 },
        })
    ),

    new Paragraph({
      text: 'Deliverables Checklist',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 160, after: 80 },
    }),
    ...(checklist.length > 0
      ? checklist.map((item) => {
          const checked = item.done || item.status === 'Confirmed' ? '[X]' : '[ ]';
          return new Paragraph({
            children: [
              new TextRun({ text: `${checked} ${item.task} `, bold: item.status === 'Confirmed' }),
              new TextRun({ text: `(${item.status})`, italics: true }),
            ],
            spacing: { after: 80 },
          });
        })
      : [new Paragraph({ text: '[ ] To be confirmed' })]),
  ];

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });

  const blob = await Packer.toBlob(doc);
  const slug = sanitizeFilenameSlug(brief?.projectTitle);
  triggerBlobDownload(blob, `${slug}-briefready.docx`);
}

/**
 * Generates a styled .pdf file using `jspdf` with a Deep Navy (#142139) header banner,
 * Signature Red (#E91C25) accent rule, and cleanly wrapped content sections.
 */
export function downloadPdf(brief = {}, checklist = []) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 42;
  const maxContentWidth = pageWidth - marginX * 2;

  // Deep Navy (#142139) header banner
  doc.setFillColor(20, 33, 57);
  doc.rect(0, 0, pageWidth, 82, 'F');

  // Signature Red (#E91C25) accent rule directly beneath header banner
  doc.setFillColor(233, 28, 37);
  doc.rect(0, 82, pageWidth, 4, 'F');

  doc.setTextColor(212, 233, 111); // Ribbon Lime eyebrow
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('BRIEFREADY // NO-GUESS VERIFIED SPECIFICATION', marginX, 28);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  const titleLines = doc.splitTextToSize(brief.projectTitle || 'To be confirmed', maxContentWidth);
  doc.text(titleLines[0] || 'To be confirmed', marginX, 54);

  let cursorY = 112;

  const ensureSpace = (neededHeight = 28) => {
    if (cursorY + neededHeight > pageHeight - 44) {
      doc.addPage();
      cursorY = 48;
    }
  };

  const renderSectionHeading = (title) => {
    ensureSpace(32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(20, 33, 57);
    doc.text(title.toUpperCase(), marginX, cursorY);
    cursorY += 5;
    doc.setDrawColor(233, 28, 37); // Signature Red accent rule under heading
    doc.setLineWidth(1.2);
    doc.line(marginX, cursorY, marginX + 110, cursorY);
    cursorY += 15;
  };

  const renderWrappedText = (text, indent = 0) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(20, 33, 57);
    const wrapped = doc.splitTextToSize(String(text || 'To be confirmed'), maxContentWidth - indent);
    for (const line of wrapped) {
      ensureSpace(16);
      doc.text(line, marginX + indent, cursorY);
      cursorY += 14;
    }
    cursorY += 6;
  };

  // Summary
  renderSectionHeading('Project Summary');
  renderWrappedText(brief.summary || 'To be confirmed');

  // Confirmed Deliverables
  renderSectionHeading('Confirmed Deliverables');
  for (const item of normalizeListItems(brief.confirmedDeliverables)) {
    renderWrappedText(`• ${item}`, 6);
  }

  // Confirmed Features
  renderSectionHeading('Confirmed Features');
  for (const item of normalizeListItems(brief.confirmedFeatures)) {
    renderWrappedText(`• ${item}`, 6);
  }

  // Scope Parameters
  renderSectionHeading('Constraints, Timeline & Responsibilities');
  renderWrappedText(`Constraints: ${brief.constraints || 'To be confirmed'}`);
  renderWrappedText(`Timeline: ${brief.timeline || 'To be confirmed'}`);
  renderWrappedText(`Responsibilities: ${brief.responsibilities || 'To be confirmed'}`);

  // Deliverables Checklist
  renderSectionHeading('Deliverables Checklist');
  if (checklist.length === 0) {
    renderWrappedText('[ ] To be confirmed');
  } else {
    for (const item of checklist) {
      const box = item.done || item.status === 'Confirmed' ? '[X]' : '[ ]';
      renderWrappedText(`${box} ${item.task} (${item.status})`, 4);
    }
  }

  const slug = sanitizeFilenameSlug(brief?.projectTitle);
  doc.save(`${slug}-briefready.pdf`);
}
