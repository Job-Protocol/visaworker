// Keeps the assembled Anthropic request under the model's context window.
//
// The thread stored in `messages` grows without bound: pasted screenshots are
// persisted as base64 image blocks, evidence attachments paste extracted text
// inline, and every assistant/tool step is appended verbatim. Once the
// assembled request crosses the model's hard limit the API rejects it with
// `prompt is too long`, and because the failure is on input nothing is ever
// removed — the case gets permanently stuck.
//
// Compaction is applied to the in-memory request only. Stored messages are
// never modified, so the transcript the user sees stays complete.

import type Anthropic from "@anthropic-ai/sdk";

type Block = Record<string, any>;
type Msg = Anthropic.MessageParam;

// Model window is 200k. Leave generous headroom for the system prompt, tool
// schemas, and the reply itself.
export const CONTEXT_TOKEN_CEILING = 130_000;
export const AGGRESSIVE_TOKEN_CEILING = 70_000;

// Images stay only in the most recent turns, where they're being discussed.
const IMAGE_KEEP_RECENT_MESSAGES = 4;
// Verbose blocks in older turns get truncated to this many characters.
const OLD_TEXT_KEEP_CHARS = 1_200;
// Turns newer than this are never text-truncated.
const TEXT_KEEP_RECENT_MESSAGES = 8;

const IMAGE_PLACEHOLDER =
  "[screenshot from earlier in this conversation — removed to stay within the context window. Ask the user to re-send it if you need to look at it again.]";

const DOCUMENT_PLACEHOLDER =
  "[document pages viewed earlier in this conversation — removed to stay within the context window. Use read_exhibit for the text, or view_exhibit_pages to look at the pages again.]";

// A whole PDF handed to the model natively costs far more than a screenshot;
// assume a heavy document so compaction drops these first.
const DOCUMENT_BLOCK_TOKENS = 20_000;

function truncationNote(kind: string) {
  return `\n\n[…${kind} truncated to stay within the context window. Re-read the source with your tools (list_uploads / get_upload_text / get_section) if you need the full content.…]`;
}

// Cheap heuristic — we only need to stay clear of the ceiling, not be exact.
// ~3.6 chars per token for the mixed English/LaTeX content in these threads.
function estimateBlockTokens(block: Block): number {
  if (!block || typeof block !== "object") return Math.ceil(String(block).length / 3.6);
  if (block.type === "image") return 1_600;
  if (block.type === "document") return DOCUMENT_BLOCK_TOKENS;
  if (block.type === "text") return Math.ceil(String(block.text ?? "").length / 3.6);
  if (block.type === "tool_use") return Math.ceil(JSON.stringify(block.input ?? {}).length / 3.6) + 20;
  if (block.type === "tool_result") {
    const c = block.content;
    if (typeof c === "string") return Math.ceil(c.length / 3.6) + 10;
    if (Array.isArray(c)) return c.reduce((n: number, b: Block) => n + estimateBlockTokens(b), 10);
    return 10;
  }
  return Math.ceil(JSON.stringify(block).length / 3.6);
}


export function estimateMessageTokens(msg: Msg): number {
  const content = msg.content as unknown;
  if (typeof content === "string") return Math.ceil(content.length / 3.6) + 4;
  if (Array.isArray(content)) {
    return (content as Block[]).reduce((n, b) => n + estimateBlockTokens(b), 4);
  }
  return 4;
}

export function estimateThreadTokens(messages: Msg[]): number {
  return messages.reduce((n, m) => n + estimateMessageTokens(m), 0);
}

function cloneMessage(msg: Msg): Msg {
  const content = msg.content as unknown;
  if (typeof content === "string") return { role: msg.role, content };
  return { role: msg.role, content: (content as Block[]).map((b) => ({ ...b })) as any };
}

/**
 * Replace image and document blocks with a text placeholder, including blocks
 * nested inside a tool_result (native page views arrive that way).
 */
function stripImages(msg: Msg): boolean {
  const content = msg.content as unknown;
  if (!Array.isArray(content)) return false;
  let changed = false;

  const strip = (blocks: Block[]): Block[] =>
    blocks.map((b) => {
      if (b?.type === "image") {
        changed = true;
        return { type: "text", text: IMAGE_PLACEHOLDER } as Block;
      }
      if (b?.type === "document") {
        changed = true;
        return { type: "text", text: DOCUMENT_PLACEHOLDER } as Block;
      }
      if (b?.type === "tool_result" && Array.isArray((b as any).content)) {
        return { ...b, content: strip((b as any).content as Block[]) } as Block;
      }
      return b;
    });

  const next = strip(content as Block[]);
  if (changed) (msg as any).content = next;
  return changed;
}


function truncateVerbose(msg: Msg): boolean {
  const content = msg.content as unknown;
  if (typeof content === "string") {
    if (content.length <= OLD_TEXT_KEEP_CHARS) return false;
    (msg as any).content = content.slice(0, OLD_TEXT_KEEP_CHARS) + truncationNote("message");
    return true;
  }
  if (!Array.isArray(content)) return false;
  let changed = false;
  for (const b of content as Block[]) {
    if (b?.type === "text" && typeof b.text === "string" && b.text.length > OLD_TEXT_KEEP_CHARS) {
      b.text = b.text.slice(0, OLD_TEXT_KEEP_CHARS) + truncationNote("message");
      changed = true;
    } else if (b?.type === "tool_use" && b.input && JSON.stringify(b.input).length > OLD_TEXT_KEEP_CHARS) {
      // Keep the shape (name + tool_use_id) but drop the bulky arguments; the
      // matching tool_result already tells the model what happened.
      b.input = { _elided: "arguments truncated to stay within the context window" };
      changed = true;
    } else if (b?.type === "tool_result") {
      if (typeof b.content === "string" && b.content.length > OLD_TEXT_KEEP_CHARS) {
        b.content = b.content.slice(0, OLD_TEXT_KEEP_CHARS) + truncationNote("tool result");
        changed = true;
      } else if (Array.isArray(b.content)) {
        for (const inner of b.content as Block[]) {
          if (inner?.type === "image") {
            inner.type = "text";
            inner.text = IMAGE_PLACEHOLDER;
            delete inner.source;
            changed = true;
          } else if (
            inner?.type === "text" &&
            typeof inner.text === "string" &&
            inner.text.length > OLD_TEXT_KEEP_CHARS
          ) {
            inner.text = inner.text.slice(0, OLD_TEXT_KEEP_CHARS) + truncationNote("tool result");
            changed = true;
          }
        }
      }
    }
  }
  return changed;
}

function toolUseIds(msg: Msg): string[] {
  const content = msg.content as unknown;
  if (msg.role !== "assistant" || !Array.isArray(content)) return [];
  return (content as Block[]).filter((b) => b?.type === "tool_use").map((b) => String(b.id));
}

function hasToolResults(msg: Msg): boolean {
  const content = msg.content as unknown;
  if (msg.role !== "user" || !Array.isArray(content)) return false;
  return (content as Block[]).some((b) => b?.type === "tool_result");
}

// Drop the oldest messages, keeping the first user message (case framing) and
// never splitting a tool_use from its tool_result.
function dropOldest(messages: Msg[], ceiling: number): Msg[] {
  const kept = [...messages];
  // index 0 is preserved; start dropping from index 1.
  while (kept.length > 3 && estimateThreadTokens(kept) > ceiling) {
    const cut = 1;
    // If the message at `cut` is an assistant turn with tool_use blocks, also
    // drop the following tool_result carrier(s) so no orphan remains.
    const ids = toolUseIds(kept[cut]!);
    let end = cut + 1;
    if (ids.length) {
      while (end < kept.length && hasToolResults(kept[end]!)) end++;
    }
    // Conversely, never leave a leading tool_result message with no tool_use.
    kept.splice(cut, end - cut);
    while (kept.length > 1 && hasToolResults(kept[1]!)) kept.splice(1, 1);
  }
  return kept;
}

// A first message that isn't a plain user turn (or that carries orphaned
// tool_result blocks) is rejected by the API.
function sanitizeHead(messages: Msg[]): Msg[] {
  const out = [...messages];
  while (out.length && (out[0]!.role !== "user" || hasToolResults(out[0]!))) out.shift();
  return out;
}

export type CompactionResult = {
  messages: Msg[];
  estimatedTokens: number;
  compacted: boolean;
  droppedMessages: number;
};

export function compactMessages(
  input: Msg[],
  opts: { ceiling?: number } = {},
): CompactionResult {
  const ceiling = opts.ceiling ?? CONTEXT_TOKEN_CEILING;
  const before = estimateThreadTokens(input);
  if (before <= ceiling) {
    return { messages: input, estimatedTokens: before, compacted: false, droppedMessages: 0 };
  }

  let msgs = input.map(cloneMessage);

  // 1. Strip images from older turns.
  const imageCutoff = Math.max(1, msgs.length - IMAGE_KEEP_RECENT_MESSAGES);
  for (let i = 0; i < imageCutoff; i++) stripImages(msgs[i]!);

  // 2. Truncate verbose text / tool results in older turns.
  if (estimateThreadTokens(msgs) > ceiling) {
    const textCutoff = Math.max(1, msgs.length - TEXT_KEEP_RECENT_MESSAGES);
    for (let i = 0; i < textCutoff; i++) truncateVerbose(msgs[i]!);
  }

  // 3. Strip images everywhere, including recent turns.
  if (estimateThreadTokens(msgs) > ceiling) {
    for (const m of msgs) stripImages(m);
  }

  // 4. Drop the oldest turns.
  const lengthBeforeDrop = msgs.length;
  if (estimateThreadTokens(msgs) > ceiling) {
    msgs = dropOldest(msgs, ceiling);
  }

  msgs = sanitizeHead(msgs);

  return {
    messages: msgs,
    estimatedTokens: estimateThreadTokens(msgs),
    compacted: true,
    droppedMessages: lengthBeforeDrop - msgs.length,
  };
}

export function isPromptTooLongError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return /prompt is too long|context.{0,20}(too long|length exceeded)|too many total text bytes/i.test(
    msg,
  );
}

export const CONTEXT_OVERFLOW_ERROR = "context_overflow";
