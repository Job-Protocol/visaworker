// Server-only document-understanding layer.
//
// One entry point (`readDocument`) with two backends:
//   parser  — unpdf / mammoth / utf-8 decode. Cheap, always tried first.
//   native  — the file itself handed to Claude as a document/image block.
//             Used when the parser yields implausibly little text (scans,
//             image-only PDFs) and as the only route for image uploads.
//
// Whatever the backend, the output is plain text that lands in
// `uploads.extracted_text` / `exhibit_cache.extracted_text`. Extracted text
// stays the system of record for compilation, search and citations; native
// reads produce text, they never replace it.
import { extractAttachmentText, type ExtractResult } from "./attachments-extract.server";
import { anthropicForProject, recordModelUsage } from "./ai-client.server";

export type ReadSource = "parser" | "native" | "none";

export type ReadResult = ExtractResult & {
  /** Which backend produced `text`. */
  source: ReadSource;
};

export const IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

// Read inside the call: env is injected at request time in the Worker runtime,
// so a module-scope read would silently always take the default.
function transcribeModel(): string {
  return process.env["ANTHROPIC_DOC_MODEL"] || "claude-sonnet-4-5";
}
// Below this many characters per page we assume the parser failed (scan or
// image-only PDF) rather than that the document is genuinely near-empty.
const MIN_CHARS_PER_PAGE = 100;
// Hard ceilings so one upload can never become an unbounded bill.
const MAX_NATIVE_PAGES = 40;
const NATIVE_CHUNK_PAGES = 20;
const MAX_NATIVE_BYTES = 28 * 1024 * 1024; // Anthropic caps requests at 32MB.

const TRANSCRIBE_SYSTEM =
  "You transcribe documents for U.S. immigration petitions. Reproduce all visible text verbatim, " +
  "in reading order, preserving headings, names, dates, amounts and signature lines. " +
  "Render tables as simple text rows. Do not summarize, interpret, translate or add commentary. " +
  "If a page is blank or unreadable, write [unreadable page]. Output the transcription only.";

function toBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("base64");
}

/** Anthropic content blocks for a whole file, native (no text extraction). */
export function nativeFileBlocks(bytes: Uint8Array, mime: string): unknown[] {
  const data = toBase64(bytes);
  if (mime === "application/pdf") {
    return [
      {
        type: "document",
        source: { type: "base64", media_type: "application/pdf", data },
      },
    ];
  }
  if (IMAGE_MIMES.has(mime)) {
    return [{ type: "image", source: { type: "base64", media_type: mime, data } }];
  }
  return [];
}

export function isNativelyReadable(mime: string): boolean {
  return mime === "application/pdf" || IMAGE_MIMES.has(mime);
}

/** True when the parser's output is too thin to be believable. */
export function isLowYield(text: string, pageCount: number | null): boolean {
  const len = text.trim().length;
  if (len === 0) return true;
  const pages = Math.max(1, pageCount ?? 1);
  return len / pages < MIN_CHARS_PER_PAGE;
}

async function transcribeChunk(
  projectId: string,
  bytes: Uint8Array,
  mime: string,
  hint: string,
): Promise<string> {
  const { anthropic, mode } = await anthropicForProject(projectId);
  const blocks = nativeFileBlocks(bytes, mime);
  if (!blocks.length) return "";
  const resp = await anthropic.messages.create({
    model: transcribeModel(),
    max_tokens: 8000,
    system: TRANSCRIBE_SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          ...(blocks as any[]),
          { type: "text", text: `Transcribe this document verbatim.${hint ? ` ${hint}` : ""}` },
        ],
      } as any,
    ],
  });
  await recordModelUsage(projectId, (resp as any).usage, mode, "document-transcribe");
  return (resp.content as any[])
    .map((b) => (b?.type === "text" ? String(b.text ?? "") : ""))
    .join("\n")
    .trim();
}

/**
 * Read a document natively through Claude and return plain text.
 * Long PDFs are split into page-range chunks; anything past the page cap is
 * skipped with a warning rather than silently dropped.
 */
export async function transcribeNatively(args: {
  projectId: string;
  bytes: Uint8Array;
  mime: string;
  pageCount?: number | null;
}): Promise<{ text: string; warnings: string[] }> {
  const { projectId, bytes, mime } = args;
  const warnings: string[] = [];
  if (!isNativelyReadable(mime)) return { text: "", warnings };
  if (bytes.byteLength > MAX_NATIVE_BYTES) {
    warnings.push("File is too large to read directly; please upload a smaller or split version.");
    return { text: "", warnings };
  }

  const pages = args.pageCount ?? null;

  // Images, and PDFs short enough to send whole.
  if (mime !== "application/pdf" || !pages || pages <= NATIVE_CHUNK_PAGES) {
    if (pages && pages > MAX_NATIVE_PAGES) {
      warnings.push(`Only the first ${MAX_NATIVE_PAGES} pages were read directly.`);
    }
    const text = await transcribeChunk(projectId, bytes, mime, "");
    return { text, warnings };
  }

  const { trimPdf } = await import("./pdf-trim.server");
  const limit = Math.min(pages, MAX_NATIVE_PAGES);
  if (pages > MAX_NATIVE_PAGES) {
    warnings.push(
      `This document has ${pages} pages; only the first ${MAX_NATIVE_PAGES} were read directly.`,
    );
  }
  const parts: string[] = [];
  for (let start = 1; start <= limit; start += NATIVE_CHUNK_PAGES) {
    const end = Math.min(start + NATIVE_CHUNK_PAGES - 1, limit);
    const range: number[] = [];
    for (let p = start; p <= end; p++) range.push(p);
    try {
      const chunk = await trimPdf(bytes, range);
      const text = await transcribeChunk(
        projectId,
        chunk,
        mime,
        `These are pages ${start}-${end} of the original document.`,
      );
      if (text) parts.push(`[pages ${start}-${end}]\n${text}`);
    } catch (e) {
      warnings.push(
        `Pages ${start}-${end} could not be read: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }
  return { text: parts.join("\n\n"), warnings };
}

/**
 * Parse first, fall back to a native read when the parse looks like a failure.
 * Never throws: a failed read returns empty text plus warnings so the caller
 * can still store the file and tell the user.
 */
export async function readDocument(args: {
  projectId: string;
  bytes: Uint8Array;
  mime: string;
  /** Set false to skip the native fallback (e.g. cost-sensitive batch paths). */
  allowNative?: boolean;
}): Promise<ReadResult> {
  const { projectId, bytes, mime } = args;
  const allowNative = args.allowNative !== false;

  const isImage = IMAGE_MIMES.has(mime);
  let parsed: ExtractResult = { text: "", page_count: isImage ? 1 : null, warnings: [] };
  if (!isImage) {
    parsed = await extractAttachmentText(bytes.slice(), mime);
  }

  const needsNative = isImage || isLowYield(parsed.text, parsed.page_count);
  if (!needsNative) return { ...parsed, source: "parser" };
  if (!allowNative || !isNativelyReadable(mime)) {
    const warnings = [...parsed.warnings];
    if (!parsed.text.trim()) {
      warnings.push("We could not read any text from this file. Please upload a text-based copy.");
    }
    return { ...parsed, warnings, source: parsed.text.trim() ? "parser" : "none" };
  }

  try {
    const native = await transcribeNatively({
      projectId,
      bytes,
      mime,
      pageCount: parsed.page_count,
    });
    if (native.text.trim()) {
      return {
        text: native.text,
        page_count: parsed.page_count,
        warnings: [
          ...parsed.warnings,
          ...native.warnings,
          isImage
            ? "Text was read from this image by AI transcription — check it for accuracy."
            : "This file had no selectable text, so it was transcribed by AI — check it for accuracy.",
        ],
        source: "native",
      };
    }
    return {
      text: parsed.text,
      page_count: parsed.page_count,
      warnings: [
        ...parsed.warnings,
        ...native.warnings,
        "We could not read any text from this file, even by transcription.",
      ],
      source: parsed.text.trim() ? "parser" : "none",
    };
  } catch (e) {
    return {
      text: parsed.text,
      page_count: parsed.page_count,
      warnings: [
        ...parsed.warnings,
        `Direct read failed: ${e instanceof Error ? e.message : String(e)}`,
      ],
      source: parsed.text.trim() ? "parser" : "none",
    };
  }
}

const VISUAL_SYSTEM =
  "You are examining pages of an evidence document for a U.S. immigration petition. " +
  "Describe exactly what is on each page: all visible text verbatim, plus the visual form — letterhead, " +
  "logos, seals, stamps, signatures, handwriting, photographs, table structure, checkboxes, redactions, " +
  "and anything that looks altered or illegible. Report what you see; do not judge relevance or advise.";

/**
 * Look at specific pages of a PDF as an actual document and return a textual
 * account of them (verbatim text plus visual detail). Used by the
 * `view_exhibit_pages` agent tool, which cannot pass document blocks back
 * through a tool result.
 */
export async function readPagesVisually(args: {
  projectId: string;
  bytes: Uint8Array;
  pages: number[];
}): Promise<string> {
  const { projectId, bytes } = args;
  const pages = args.pages.filter((p) => Number.isInteger(p) && p > 0).slice(0, 10);
  if (!pages.length) return "";

  const { trimPdf } = await import("./pdf-trim.server");
  const chunk = await trimPdf(bytes, pages);
  if (chunk.byteLength > MAX_NATIVE_BYTES) {
    return "[These pages are too large to view directly. Request fewer pages.]";
  }

  const { anthropic, mode } = await anthropicForProject(projectId);
  const resp = await anthropic.messages.create({
    model: transcribeModel(),
    max_tokens: 8000,
    system: VISUAL_SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          ...(nativeFileBlocks(chunk, "application/pdf") as any[]),
          {
            type: "text",
            text:
              `This PDF contains pages ${pages.join(", ")} of the original document, in that order. ` +
              "Describe each page under a heading naming its original page number.",
          },
        ],
      } as any,
    ],
  });
  await recordModelUsage(projectId, (resp as any).usage, mode, "view-exhibit-pages");
  return (resp.content as any[])
    .map((b) => (b?.type === "text" ? String(b.text ?? "") : ""))
    .join("\n")
    .trim();
}
