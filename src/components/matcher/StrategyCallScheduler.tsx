// Self-contained strategy-call scheduler. Can be embedded on any page.
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { bookVisaCall } from "@/lib/visa-matcher.functions";
import { getAttribution } from "@/lib/utm";
import { track } from "@/ee";
import { Phone, CalendarClock, Globe, Loader2 } from "lucide-react";

export type BookingInfo = {
  id: string;
  email: string;
  name: string | null;
  scheduledAt: string;
  timezone: string;
  status: string;
};

const SLOT_START_HOUR = 8;
const SLOT_END_HOUR = 19;

function prettyWhen(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function localTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function timezoneLabel(tz: string): string {
  const city = tz.split("/").pop()?.replace(/_/g, " ") ?? tz;
  try {
    const abbr = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      timeZoneName: "short",
    })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName")?.value;
    return abbr ? `${city} (${abbr})` : city;
  } catch {
    return city;
  }
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function buildDays(): Date[] {
  const out: Date[] = [];
  const base = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    d.setHours(0, 0, 0, 0);
    out.push(d);
  }
  return out;
}

function buildSlots(day: Date): Date[] {
  const out: Date[] = [];
  const floor = Date.now() + 20 * 60_000;
  for (let h = SLOT_START_HOUR; h < SLOT_END_HOUR; h++) {
    for (const m of [0, 30]) {
      const d = new Date(day);
      d.setHours(h, m, 0, 0);
      if (d.getTime() > floor) out.push(d);
    }
  }
  return out;
}

export default function StrategyCallScheduler({
  booking,
  onCallNow,
  compact = false,
}: {
  booking?: BookingInfo | null;
  onCallNow?: () => void;
  compact?: boolean;
}) {
  const book = useServerFn(bookVisaCall);
  const [days, setDays] = useState<Date[] | null>(null);
  const [day, setDay] = useState<Date | null>(null);
  const [timezone, setTimezone] = useState("");
  const [slot, setSlot] = useState<Date | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<string | null>(null);

  useEffect(() => {
    const built = buildDays();
    setDays(built);
    setDay(built[0]!);
    setTimezone(localTimezone());
  }, []);

  const slots = day ? buildSlots(day) : [];
  const isToday = !!(day && days && day.getTime() === days[0]!.getTime());

  const submit = async () => {
    if (!slot) return;
    if (!email.trim().includes("@") || !name.trim()) {
      toast.error("Please enter your email and name.");
      return;
    }
    setBusy(true);
    try {
      const res = await book({
        data: {
          email,
          name: name.trim(),
          scheduledAt: slot.toISOString(),
          timezone,
          utm: (getAttribution() as Record<string, string> | null) ?? null,
        },
      });
      setConfirmed(res.scheduledAt);
      track("visa_matcher_call_booked", { when: res.scheduledAt });
      if (!res.emailed) {
        toast.info("Booked — but the confirmation email didn't go out. Keep this page open.");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't book that time.");
    } finally {
      setBusy(false);
    }
  };

  if (confirmed) {
    return (
      <div className="border-2 border-ink/15 bg-white p-6 shadow-[8px_8px_0_0_var(--navy)] sm:p-12">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/45">
          Confirmed
        </p>
        <h2 className="mt-4 max-w-xl font-serif text-3xl leading-snug text-ink">
          You're booked for {prettyWhen(confirmed)}.
        </h2>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-ink/70">
          A calendar invite and your private call link are on their way to{" "}
          <span className="font-semibold text-ink">{email}</span>. Open the link at that time and
          you'll be connected.
        </p>
        {onCallNow && (
          <Button
            variant="ghost"
            onClick={onCallNow}
            className="mt-8 h-11 rounded-none border-2 border-crimson px-5 text-[11px] font-bold uppercase tracking-[0.18em] text-crimson transition-colors hover:bg-crimson hover:text-paper"
          >
            <Phone className="mr-2 h-4 w-4" /> Or have the call now instead
          </Button>
        )}
      </div>
    );
  }

  if (!days || !day) {
    return (
      <div className="border-2 border-ink/15 bg-white shadow-[8px_8px_0_0_var(--navy)] max-w-full">
        <div className="grid min-w-0 md:grid-cols-[330px_1fr]">
          <div className="border-b border-ink/10 p-6 sm:p-9 md:border-b-0 md:border-r">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/45">
              visaworker.ai
            </p>
            <h2 className="mt-3 font-serif text-[1.9rem] leading-tight text-ink">
              Visa strategy call
            </h2>
            <p className="mt-6 text-sm leading-relaxed text-ink/60">
              We'll talk through your work, your track record and your timing, then you get a
              ranked shortlist of the routes worth pursuing — with the trade-offs of each.
            </p>
          </div>
          <div className="min-w-0 p-6 sm:p-9">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/45">
              Select a day &amp; time
            </p>
            <p className="mt-5 text-sm text-ink/50">Loading times in your timezone…</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border-2 border-ink/15 bg-white shadow-[8px_8px_0_0_var(--navy)] max-w-full">
      <div className="grid min-w-0 md:grid-cols-[330px_1fr]">
        {/* Left: what the call is */}
        <div className="border-b border-ink/10 p-6 sm:p-9 md:border-b-0 md:border-r">
          {booking && booking.status !== "cancelled" ? (
            <p className="mb-6 border-l-2 border-crimson bg-paper/60 py-2 pl-4 text-sm leading-relaxed text-ink/70">
              {booking.name ? `${booking.name}, your` : "Your"} call is booked for{" "}
              <span className="font-semibold text-ink">{prettyWhen(booking.scheduledAt)}</span>.
            </p>
          ) : null}
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/45">
            visaworker.ai
          </p>
          <h2 className="mt-3 font-serif text-[1.9rem] leading-tight text-ink">
            Visa strategy call
          </h2>
          <ul className="mt-6 space-y-3 text-sm text-ink/65">
            <li className="flex items-center gap-3">
              <Phone className="h-4 w-4 shrink-0 text-crimson" /> Voice call in your browser
            </li>
            <li className="flex items-center gap-3">
              <CalendarClock className="h-4 w-4 shrink-0 text-crimson" /> A short conversation
            </li>
            <li className="flex items-center gap-3">
              <Globe className="h-4 w-4 shrink-0 text-crimson" /> Times shown in{" "}
              {timezoneLabel(timezone)}
            </li>
          </ul>
          {!compact && (
            <p className="mt-6 text-sm leading-relaxed text-ink/60">
              We'll talk through your work, your track record and your timing, then you get a ranked
              shortlist of the routes worth pursuing — with the trade-offs of each.
            </p>
          )}
        </div>

        {/* Right: the calendar */}
        <div className="min-w-0 p-6 sm:p-9">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/45">
              Select a day &amp; time
            </p>
            {onCallNow && (
              <button
                type="button"
                onClick={onCallNow}
                className="text-xs font-semibold text-navy underline decoration-crimson/40 underline-offset-4 hover:text-crimson"
              >
                Hop on a call now
              </button>
            )}
          </div>

          <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
            {days.map((d, i) => {
              const active = dayKey(d) === dayKey(day);
              return (
                <button
                  key={dayKey(d)}
                  type="button"
                  onClick={() => {
                    setDay(d);
                    setSlot(null);
                  }}
                  className={`shrink-0 border-2 px-2 py-1.5 text-center transition-colors ${
                    active
                      ? "border-navy bg-navy text-paper"
                      : "border-ink/12 text-ink/70 hover:border-ink/40"
                  }`}
                >
                  <span className="block text-[9.5px] font-bold uppercase tracking-[0.16em] opacity-70">
                    {i === 0
                      ? "Today"
                      : d.toLocaleDateString(undefined, { weekday: "short" })}
                  </span>
                  <span className="mt-0.5 block font-serif text-lg leading-none">
                    {d.getDate()}
                  </span>
                  <span className="block text-[9.5px] uppercase tracking-[0.12em] opacity-60">
                    {d.toLocaleDateString(undefined, { month: "short" })}
                  </span>
                </button>
              );
            })}
          </div>

          {slots.length === 0 && !isToday ? (
            <p className="mt-6 text-sm text-ink/55">
              Nothing left today.{" "}
              <button
                type="button"
                onClick={() => setDay(days[1]!)}
                className="font-semibold text-navy underline decoration-crimson/40 underline-offset-4"
              >
                Try tomorrow
              </button>{" "}
              — or talk now.
            </p>
          ) : (
            <div className="mt-5 grid max-h-56 min-w-0 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
              {isToday && onCallNow && (
                <button
                  type="button"
                  onClick={onCallNow}
                  className="border-2 border-crimson bg-crimson py-2.5 text-sm font-medium text-paper transition-colors hover:bg-crimson/90"
                >
                  NOW
                </button>
              )}
              {slots.map((s) => {
                const active = slot?.getTime() === s.getTime();
                return (
                  <button
                    key={s.toISOString()}
                    type="button"
                    onClick={() => setSlot(s)}
                    className={`border-2 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? "border-navy bg-navy text-paper"
                        : "border-ink/12 text-ink/75 hover:border-navy hover:text-navy"
                    }`}
                  >
                    {s.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                  </button>
                );
              })}
            </div>
          )}

          {slot && (
            <div className="mt-7 border-t border-ink/10 pt-6">
              <p className="text-sm text-ink/70">
                <span className="font-semibold text-ink">{prettyWhen(slot.toISOString())}</span> —
                where should we send the invite? We'll need your email and name.
              </p>
              <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="h-12 rounded-none border-ink/20 bg-white"
                />
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="h-12 rounded-none border-ink/20 bg-white"
                />
              </div>
              <Button
                onClick={submit}
                disabled={busy || !email.trim().includes("@") || !name.trim()}
                className="mt-5 h-13 w-full rounded-none bg-navy px-8 text-[12px] font-bold uppercase tracking-[0.2em] text-paper shadow-[6px_6px_0_0_var(--crimson)] hover:bg-navy-deep sm:w-auto"
              >
                {busy ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CalendarClock className="mr-2 h-4 w-4" />
                )}
                Confirm this time
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
