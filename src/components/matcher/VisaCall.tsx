// The live voice call. Browser-only: microphone + WebRTC straight to OpenAI
// Realtime with a short-lived client secret minted server-side.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  finishVisaCall,
  getVisaBooking,
  startVisaCall,
  emailVisaShortlist,
} from "@/lib/visa-matcher.functions";
import {
  MAX_CALL_SECONDS,
  ROUTE_BLURB,
  SUPPORTED_ROUTES,
  ShortlistSchema,
  TOPICS,
  type Answers,
  type RouteId,
  type Shortlist,
  type TopicId,
} from "@/lib/visa-matcher";
import { getAttribution } from "@/lib/utm";
import { rememberClaim } from "@/lib/pending-claim";
import StrategyCallScheduler, { type BookingInfo } from "./StrategyCallScheduler";
import { track } from "@/ee";
import {
  ArrowUpRight,
  Check,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  Phone,
  Mail,
  CalendarClock,
  Globe,

} from "lucide-react";



type Phase = "idle" | "connecting" | "live" | "thinking" | "done";

function CallForm({
  email,
  setEmail,
  name,
  setName,
  onStart,
  onBack,
}: {
  email: string;
  setEmail: (v: string) => void;
  name: string;
  setName: (v: string) => void;
  onStart: () => void;
  onBack: () => void;
}) {
  const canStart = email.trim().includes("@") && name.trim().length > 0;
  return (
    <div className="border-2 border-ink/15 bg-white shadow-[8px_8px_0_0_var(--navy)] max-w-full">
      <div className="grid min-w-0 md:grid-cols-[330px_1fr]">
        <div className="border-b border-ink/10 p-6 sm:p-9 md:border-b-0 md:border-r">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/45">
            visaworker.ai
          </p>
          <h2 className="mt-3 font-serif text-[1.9rem] leading-tight text-ink">
            Ready when you are
          </h2>
          <ul className="mt-6 space-y-3 text-sm text-ink/65">
            <li className="flex items-center gap-3">
              <Phone className="h-4 w-4 shrink-0 text-crimson" /> Voice call in your browser
            </li>
            <li className="flex items-center gap-3">
              <CalendarClock className="h-4 w-4 shrink-0 text-crimson" /> A short conversation
            </li>
          </ul>
          <p className="mt-6 text-sm leading-relaxed text-ink/60">
            We need your email and name so we can send you your ranked shortlist and booking
            confirmation.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-6 text-xs font-semibold text-navy underline decoration-crimson/40 underline-offset-4 hover:text-crimson"
          >
            Back to scheduling
          </button>
        </div>
        <div className="min-w-0 p-6 sm:p-9">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/45">
            Your details
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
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
            onClick={onStart}
            disabled={!canStart}
            className="mt-6 h-13 w-full rounded-none bg-navy px-8 text-[12px] font-bold uppercase tracking-[0.2em] text-paper shadow-[6px_6px_0_0_var(--crimson)] hover:bg-navy-deep sm:w-auto"
          >
            <Phone className="mr-2 h-4 w-4" /> Start the call
          </Button>
        </div>
      </div>
    </div>
  );
}

const FIT_STYLES: Record<string, string> = {
  strong: "bg-navy text-paper",
  possible: "bg-gold/25 text-ink",
  unlikely: "bg-ink/8 text-ink/60",
};

const FIT_LABEL: Record<string, string> = {
  strong: "Strong fit",
  possible: "Possible",
  unlikely: "Unlikely",
};


function mmss(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function VisaCall() {
  const start = useServerFn(startVisaCall);
  const finish = useServerFn(finishVisaCall);
  const saveEmail = useServerFn(emailVisaShortlist);

  const loadBooking = useServerFn(getVisaBooking);

  const [phase, setPhase] = useState<Phase>("idle");

  const [booking, setBooking] = useState<BookingInfo | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [shortlist, setShortlist] = useState<Shortlist | null>(null);
  const [claimToken, setClaimToken] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [email, setEmail] = useState("");
  const [emailSaved, setEmailSaved] = useState(false);

  const [callName, setCallName] = useState("");
  const [callEmail, setCallEmail] = useState("");
  const [callFormOpen, setCallFormOpen] = useState(false);
  const openCallForm = useCallback(() => setCallFormOpen(true), []);
  const closeCallForm = useCallback(() => setCallFormOpen(false), []);

  // Someone arriving from the calendar invite: greet them by their booking.
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("call");
    if (!token) return;
    loadBooking({ data: { token } })
      .then((row) => {
        if (row) setBooking(row);
      })
      .catch(() => {
        /* a stale link is not worth an error */
      });
  }, [loadBooking]);


  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const callerRef = useRef<{ email: string; name: string }>({ email: "", name: "" });
  const answersRef = useRef<Answers>({});
  const startedAtRef = useRef<number>(0);
  const submittedRef = useRef(false);
  // Each realtime function call arrives on two different events; handle once.
  const handledCallsRef = useRef<Set<string>>(new Set());
  // A response.create while a response is running is rejected by the API.
  const responseActiveRef = useRef(false);
  const pendingResponseRef = useRef(false);
  const repairedRef = useRef(false);

  const teardown = useCallback(() => {
    try {
      dcRef.current?.close();
    } catch {
      /* ignore */
    }
    try {
      pcRef.current?.getSenders().forEach((s) => s.track?.stop());
      pcRef.current?.close();
    } catch {
      /* ignore */
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    if (audioRef.current) {
      audioRef.current.srcObject = null;
      audioRef.current.remove();
      audioRef.current = null;
    }
    dcRef.current = null;
    pcRef.current = null;
    streamRef.current = null;
  }, []);

  useEffect(() => teardown, [teardown]);

  // Call timer + hard cap so a forgotten tab cannot bill forever.
  useEffect(() => {
    if (phase !== "live") return;
    const id = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
      setSeconds(elapsed);
      if (elapsed >= MAX_CALL_SECONDS) {
        teardown();
        setPhase("done");
        toast.info("The call reached its time limit.");
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, teardown]);

  // Ask the model to speak again, but never while a response is running —
  // the API rejects that and the turn is lost.
  const requestResponse = useCallback((dc: RTCDataChannel | null) => {
    if (!dc || dc.readyState !== "open") return;
    if (responseActiveRef.current) {
      pendingResponseRef.current = true;
      return;
    }
    responseActiveRef.current = true;
    dc.send(JSON.stringify({ type: "response.create" }));
  }, []);

  const submitShortlist = useCallback(
    async (raw: unknown) => {
      if (submittedRef.current) return true;
      const parsed = ShortlistSchema.safeParse(raw);
      if (!parsed.success) {
        console.error("[visa-matcher] invalid shortlist", parsed.error);
        return false;
      }
      submittedRef.current = true;
      const ordered = {
        ...parsed.data,
        routes: [...parsed.data.routes].sort((a, b) => {
          const rank = { strong: 0, possible: 1, unlikely: 2 } as const;
          return rank[a.fit] - rank[b.fit];
        }),
      };
      setShortlist(ordered);
      setPhase("done");
      teardown();
      const attribution = getAttribution();
      try {
        const res = await finish({
          data: {
            sessionId: sessionIdRef.current,
            answers: answersRef.current as Record<string, string>,
            shortlist: ordered,
            durationSeconds: Math.floor((Date.now() - startedAtRef.current) / 1000),
            email: callerRef.current.email,
            name: callerRef.current.name,
            utm: attribution ? (attribution as Record<string, string>) : null,
          },
        });
        if (res?.claimToken) {
          setClaimToken(res.claimToken);
          rememberClaim(res.claimToken);
        }
      } catch (err) {
        console.error("[visa-matcher] could not save session", err);
      }
      track("visa_matcher_shortlist_ready", {
        top_route: ordered.routes[0]?.route,
      });
      return true;
    },
    [finish, teardown],
  );

  const handleEvent = useCallback(
    (event: any, dc: RTCDataChannel) => {
      switch (event.type) {
        case "response.created":
          responseActiveRef.current = true;
          break;
        case "output_audio_buffer.started":
        case "response.output_audio.delta":
          setSpeaking(true);
          break;
        case "output_audio_buffer.stopped":
          setSpeaking(false);
          break;
        case "response.done":
          setSpeaking(false);
          responseActiveRef.current = false;
          if (pendingResponseRef.current) {
            pendingResponseRef.current = false;
            requestResponse(dc);
          }
          break;
        case "error":
          console.error("[visa-matcher] realtime error", event.error ?? event);
          break;
        default:
          break;
      }

      const isCall =
        event.type === "response.function_call_arguments.done" ||
        (event.type === "conversation.item.done" && event.item?.type === "function_call");
      if (!isCall) return;

      const name: string = event.name ?? event.item?.name;
      const rawArgs: string = event.arguments ?? event.item?.arguments ?? "{}";
      const callId: string | undefined = event.call_id ?? event.item?.call_id;

      // The same function call is announced twice; only act on it once.
      const dedupeKey = callId ?? `${name}:${rawArgs}`;
      if (handledCallsRef.current.has(dedupeKey)) return;
      handledCallsRef.current.add(dedupeKey);

      let args: any = {};
      try {
        args = JSON.parse(rawArgs);
      } catch {
        args = {};
      }

      const sendOutput = (output: string) => {
        if (!callId || dc.readyState !== "open") return;
        dc.send(
          JSON.stringify({
            type: "conversation.item.create",
            item: { type: "function_call_output", call_id: callId, output },
          }),
        );
      };

      if (name === "record_answer" && typeof args.topic === "string") {
        const topic = args.topic as TopicId;
        answersRef.current = { ...answersRef.current, [topic]: String(args.value ?? "") };
        setAnswers(answersRef.current);
        sendOutput('{"ok":true}');
        requestResponse(dc);
        return;
      }

      if (name === "submit_shortlist") {
        setPhase("thinking");
        void submitShortlist(args).then((ok) => {
          if (ok) {
            sendOutput('{"ok":true}');
            return;
          }
          if (repairedRef.current) {
            teardown();
            setPhase("idle");
            toast.error("We couldn't finish your shortlist. Please try the call again.");
            return;
          }
          repairedRef.current = true;
          sendOutput(
            '{"ok":false,"error":"The shortlist was malformed. Call submit_shortlist again with a summary and at least two routes, each with route, fit, why, tradeoff, timeline and sponsor_needed."}',
          );
          requestResponse(dc);
        });
        return;
      }

      sendOutput('{"ok":true}');
      requestResponse(dc);
    },
    [requestResponse, submitShortlist, teardown],
  );

  // Never leave the caller staring at a spinner.
  useEffect(() => {
    if (phase !== "thinking") return;
    const id = window.setTimeout(() => {
      if (submittedRef.current) return;
      teardown();
      setPhase("idle");
      toast.error("We didn't get a shortlist from the call. Please try again.");
    }, 30000);
    return () => window.clearTimeout(id);
  }, [phase, teardown]);


  const beginCall = useCallback(async () => {
    if (phase === "connecting" || phase === "live") return;
    const callerEmail = callEmail.trim();
    const callerName = callName.trim();
    if (!callerEmail || !callerEmail.includes("@")) {
      toast.error("Please enter a valid email before starting the call.");
      return;
    }
    if (!callerName) {
      toast.error("Please enter your name before starting the call.");
      return;
    }
    setCallFormOpen(false);
    setPhase("connecting");
    setAnswers({});
    answersRef.current = {};
    setShortlist(null);
    submittedRef.current = false;
    handledCallsRef.current = new Set();
    responseActiveRef.current = false;
    pendingResponseRef.current = false;
    repairedRef.current = false;
    setSeconds(0);
    callerRef.current = { email: callerEmail, name: callerName };
    setEmail(callerEmail);
    setEmailSaved(true);
    track("visa_matcher_call_started", {});

    try {
      const session = await start({
        data: { email: callerEmail, name: callerName },
      });
      sessionIdRef.current = session.sessionId;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;

      const pc = new RTCPeerConnection();
      pcRef.current = pc;

      const audio = document.createElement("audio");
      audio.autoplay = true;
      audioRef.current = audio;
      pc.ontrack = (e) => {
        audio.srcObject = e.streams[0]!;
      };

      pc.addTrack(stream.getTracks()[0]!, stream);

      const dc = pc.createDataChannel("oai-events");
      dcRef.current = dc;
      dc.addEventListener("message", (e) => {
        try {
          handleEvent(JSON.parse(e.data), dc);
        } catch (err) {
          console.error("[visa-matcher] bad event", err);
        }
      });

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
          if (!submittedRef.current) {
            teardown();
            setPhase("idle");
            toast.error("The call dropped. You can start it again.");
          }
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const res = await fetch(`https://api.openai.com/v1/realtime/calls?model=${session.model}`, {
        method: "POST",
        body: offer.sdp,
        headers: {
          Authorization: `Bearer ${session.clientSecret}`,
          "Content-Type": "application/sdp",
        },
      });
      if (!res.ok) throw new Error(await res.text());
      await pc.setRemoteDescription({ type: "answer", sdp: await res.text() });

      startedAtRef.current = Date.now();
      setPhase("live");

      // Nudge the model to open the conversation rather than wait for us.
      if (dc.readyState === "open") requestResponse(dc);
      else dc.addEventListener("open", () => requestResponse(dc));
    } catch (err) {
      console.error("[visa-matcher] could not start call", err);
      teardown();
      setPhase("idle");
      const message =
        err instanceof Error && err.message && !err.message.startsWith("{")
          ? err.message
          : "Couldn't start the call. Check that your browser can use the microphone.";
      toast.error(message);
    }
  }, [callEmail, callName, handleEvent, phase, requestResponse, start, teardown]);


  const endCall = useCallback(() => {
    // Ask for the shortlist with what we have; if the model does not answer in
    // time, the call still closes.
    const dc = dcRef.current;
    if (dc?.readyState === "open" && Object.keys(answersRef.current).length >= 3) {
      setPhase("thinking");
      dc.send(
        JSON.stringify({
          type: "conversation.item.create",
          item: {
            type: "message",
            role: "user",
            content: [
              {
                type: "input_text",
                text: "I need to stop here. Please submit my shortlist now with what you have.",
              },
            ],
          },
        }),
      );
      requestResponse(dc);
      return;
    }
    teardown();
    setPhase("idle");
  }, [requestResponse, teardown]);


  const toggleMute = useCallback(() => {
    const track0 = streamRef.current?.getAudioTracks()[0];
    if (!track0) return;
    track0.enabled = !track0.enabled;
    setMuted(!track0.enabled);
  }, []);

  const sendEmail = useCallback(async () => {
    if (!sessionIdRef.current || !email) return;
    try {
      await saveEmail({ data: { sessionId: sessionIdRef.current, email } });
      setEmailSaved(true);
      track("visa_matcher_email_captured", {});
    } catch {
      toast.error("Couldn't save that email.");
    }
  }, [email, saveEmail]);

  if (phase === "done" && shortlist) {
    const topSupported = shortlist.routes.find(
      (r) => SUPPORTED_ROUTES.includes(r.route) && r.fit !== "unlikely",
    );
    return (
      <Shortlist_ shortlist={shortlist} answers={answers}>
        <div className="mt-10 border-t border-ink/10 pt-6">
          {emailSaved ? (
            <p className="flex items-center gap-2 text-sm text-ink/60">
              <Check className="h-4 w-4 text-navy" /> We'll send this shortlist to {email}.
            </p>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/50">
                Send it to me
              </span>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="h-11 max-w-xs rounded-none border-ink/20 bg-white"
              />
              <Button
                onClick={sendEmail}
                disabled={!email}
                variant="outline"
                className="h-11 rounded-none border-2 border-ink/20 text-[11px] font-bold uppercase tracking-[0.18em] hover:border-ink hover:bg-ink hover:text-paper"
              >
                <Mail className="mr-2 h-4 w-4" /> Send
              </Button>
            </div>
          )}
        </div>
        <p className="mt-10 max-w-2xl text-sm leading-relaxed text-ink/60">
          For now we draft <span className="font-semibold text-ink">O-1A, EB-1A and EB-2 NIW</span>{" "}
          petitions — the exceptional-ability routes. If your shortlist points to L-1, E-2 or H-1B,
          a lawyer is the right next step.
        </p>
        <div className="mt-6 flex flex-wrap gap-4">
          {topSupported && (
            <Button
              asChild
              className="h-13 rounded-none bg-navy px-7 text-[11px] font-bold uppercase tracking-[0.18em] text-paper shadow-[6px_6px_0_0_var(--crimson)] hover:bg-navy-deep"
            >
              <Link
                to="/auth"
                search={claimToken ? ({ claim: claimToken } as never) : undefined}
                onClick={() =>
                  track("strategy_call_case_cta_clicked", { route: topSupported.route })
                }
              >
                Start my {topSupported.route} case
                <ArrowUpRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          )}
          <Button
            asChild
            variant={topSupported ? "outline" : "default"}
            className={
              topSupported
                ? "h-13 rounded-none border-2 border-ink/20 px-7 text-[11px] font-bold uppercase tracking-[0.18em] hover:border-ink hover:bg-ink hover:text-paper"
                : "h-13 rounded-none bg-navy px-7 text-[11px] font-bold uppercase tracking-[0.18em] text-paper shadow-[6px_6px_0_0_var(--crimson)] hover:bg-navy-deep"
            }
          >
            <Link to="/find-a-lawyer">Find a lawyer</Link>
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setPhase("idle");
              setShortlist(null);
            }}
            className="h-13 rounded-none px-4 text-[11px] font-bold uppercase tracking-[0.18em] text-ink/50 hover:text-ink"
          >
            Run it again
          </Button>
        </div>
      </Shortlist_>
    );
  }

  if (phase === "idle" && callFormOpen) {
    return (
      <CallForm
        email={callEmail}
        setEmail={setCallEmail}
        name={callName}
        setName={setCallName}
        onStart={beginCall}
        onBack={closeCallForm}
      />
    );
  }

  if (phase === "idle") {
    return <StrategyCallScheduler booking={booking} onCallNow={openCallForm} />;
  }

  return (

    <div className="border-2 border-ink/15 bg-white p-6 shadow-[8px_8px_0_0_var(--navy)] sm:p-10">
      <div className="flex flex-col gap-8 md:flex-row md:items-start md:gap-12">
        <div className="md:w-[46%]">
          <div className="mb-6 flex items-center gap-3">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                phase === "live" ? (speaking ? "animate-pulse bg-crimson" : "bg-navy") : "bg-ink/20"
              }`}
            />
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/55">
              
              {phase === "connecting" && "Connecting…"}
              {phase === "live" && (speaking ? "Speaking" : "Listening")}
              {phase === "thinking" && "Writing up your call"}
              {phase === "done" && "Call ended"}
            </span>
            {phase === "live" && (
              <span className="ml-auto font-mono text-xs text-ink/45">{mmss(seconds)}</span>
            )}
          </div>





          {(phase === "connecting" || phase === "thinking") && (
            <p className="flex items-center gap-3 text-base text-ink/70">
              <Loader2 className="h-4 w-4 animate-spin" />
              {phase === "connecting" ? "Opening the line…" : "Putting together your shortlist…"}
            </p>
          )}

          {phase === "live" && (
            <>
              <p className="mb-8 text-base leading-relaxed text-ink/70">
                Just talk. Interrupt whenever you like — we'll follow you.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={toggleMute}
                  variant="outline"
                  className="h-12 rounded-none border-2 border-ink/20 text-[11px] font-bold uppercase tracking-[0.18em] hover:border-ink"
                >
                  {muted ? <MicOff className="mr-2 h-4 w-4" /> : <Mic className="mr-2 h-4 w-4" />}
                  {muted ? "Unmute" : "Mute"}
                </Button>
                <Button
                  onClick={endCall}
                  variant="outline"
                  className="h-12 rounded-none border-2 border-crimson/40 text-[11px] font-bold uppercase tracking-[0.18em] text-crimson hover:bg-crimson hover:text-paper"
                >
                  <PhoneOff className="mr-2 h-4 w-4" /> End call
                </Button>
              </div>
            </>
          )}
        </div>

        <div className="md:flex-1 md:border-l md:border-ink/10 md:pl-12">
          <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/45">
            What we've covered
          </p>
          <ol className="space-y-3">
            {TOPICS.map((topic, i) => {
              const value = answers[topic.id];
              return (
                <li key={topic.id} className="flex gap-3">
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border text-[10px] font-bold ${
                      value
                        ? "border-navy bg-navy text-paper"
                        : "border-ink/20 text-ink/35"
                    }`}
                  >
                    {value ? <Check className="h-3 w-3" /> : i + 1}
                  </span>
                  <span className="min-w-0">
                    <span
                      className={`block text-sm font-medium ${value ? "text-ink" : "text-ink/45"}`}
                    >
                      {topic.label}
                    </span>
                    {value && (
                      <span className="mt-0.5 block text-sm leading-snug text-ink/60">{value}</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}

function Shortlist_({
  shortlist,
  answers,
  children,
}: {
  shortlist: Shortlist;
  answers: Answers;
  children: React.ReactNode;
}) {
  return (
    <div className="border-2 border-ink/15 bg-white p-6 shadow-[8px_8px_0_0_var(--navy)] sm:p-10">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/45">
        Your shortlist
      </p>
      <p className="mt-4 max-w-2xl font-serif text-2xl leading-snug text-ink sm:text-[1.75rem]">
        {shortlist.summary}
      </p>

      <ol className="mt-10 space-y-0 border-t border-ink/10">
        {shortlist.routes.map((r, i) => (
          <li
            key={`${r.route}-${i}`}
            className="grid gap-4 border-b border-ink/10 py-6 md:grid-cols-[auto_1fr_1fr]"
          >
            <div className="flex items-start gap-4 md:w-56">
              <span className="font-mono text-xs text-ink/35">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <span className="block font-serif text-2xl leading-none text-ink">{r.route}</span>
                <span
                  className={`mt-2 inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] ${
                    FIT_STYLES[r.fit] ?? FIT_STYLES.unlikely
                  }`}
                >
                  {FIT_LABEL[r.fit] ?? r.fit}
                </span>
                {SUPPORTED_ROUTES.includes(r.route) ? (
                  <span className="mt-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-crimson">
                    We draft this
                  </span>
                ) : (
                  <span className="mt-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/35">
                    We don't draft this
                  </span>
                )}
              </div>
            </div>
            <div>
              <p className="text-sm leading-relaxed text-ink/75">{r.why}</p>
              <p className="mt-2 text-xs leading-relaxed text-ink/45">
                {ROUTE_BLURB[r.route as RouteId]}
              </p>
            </div>
            <div className="md:pl-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/40">
                Trade-off
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink/75">{r.tradeoff}</p>
              <p className="mt-3 text-xs text-ink/50">
                {r.timeline} · {r.sponsor_needed ? "Employer or sponsor needed" : "You can self-petition"}
              </p>
            </div>
          </li>
        ))}
      </ol>

      {Object.keys(answers).length > 0 && (
        <details className="mt-8 text-sm">
          <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/45">
            What you told us
          </summary>
          <ul className="mt-4 space-y-2">
            {TOPICS.filter((t) => answers[t.id]).map((t) => (
              <li key={t.id} className="text-ink/70">
                <span className="text-ink/45">{t.label}: </span>
                {answers[t.id]}
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="mt-8 text-xs leading-relaxed text-ink/45">
        This is a starting point, not legal advice. A shortlist is based only on what you said on
        the call.
      </p>

      {children}
    </div>
  );
}
