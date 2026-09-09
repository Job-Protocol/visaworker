// Staged progress feedback for document ingest. Extraction of a scanned PDF can
// take a minute (page images are transcribed by AI), so instead of a single
// indefinite spinner we escalate the wording as time passes.
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

const STAGES: { after: number; label: string }[] = [
  { after: 0, label: "Uploading" },
  { after: 4, label: "Extracting text" },
  { after: 12, label: "No selectable text — transcribing pages with AI" },
  { after: 35, label: "Still transcribing — scans can take a minute or two" },
  { after: 75, label: "Almost there — long scans take longer" },
];

export function useIngestStage(active: boolean) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!active) {
      setSeconds(0);
      return;
    }
    const started = Date.now();
    const t = setInterval(() => {
      setSeconds(Math.floor((Date.now() - started) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, [active]);

  let label = STAGES[0].label;
  for (const s of STAGES) if (seconds >= s.after) label = s.label;
  return { seconds, label };
}

export function IngestProgressPill({
  active,
  fileName,
}: {
  active: boolean;
  fileName?: string | null;
}) {
  const { seconds, label } = useIngestStage(active);
  if (!active) return null;
  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-40 max-w-[min(22rem,calc(100vw-3rem))] rounded-2xl border border-border bg-background/95 px-4 py-3 text-xs shadow-lg">
      <div className="flex items-center gap-2 font-medium text-foreground">
        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />
        <span className="truncate">{fileName ?? "Document"}</span>
        <span className="ml-auto shrink-0 tabular-nums text-muted-foreground">
          {formatElapsed(seconds)}
        </span>
      </div>
      <div className="mt-1.5 pl-[1.375rem] text-muted-foreground">{label}…</div>
    </div>
  );
}

export function formatElapsed(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, "0")}` : `${s}s`;
}

// Inline variant rendered inside the conversation stream, so an upload reads as
// part of the thread rather than a detached floating toast.
export function IngestProgressRow({
  active,
  fileName,
}: {
  active: boolean;
  fileName?: string | null;
}) {
  const { seconds, label } = useIngestStage(active);
  if (!active) return null;
  return (
    <div className="min-w-0 max-w-full rounded-md border border-border/60 bg-parchment/40 px-4 py-3">
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />
        <span className="truncate">{fileName ?? "Document"}</span>
        <span className="ml-auto shrink-0 tabular-nums text-xs text-muted-foreground">
          {formatElapsed(seconds)}
        </span>
      </div>
      <div className="mt-1 pl-[1.375rem] text-xs text-muted-foreground">{label}…</div>
    </div>
  );
}
