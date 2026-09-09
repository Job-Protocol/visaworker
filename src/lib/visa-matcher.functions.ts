// Public server functions for the visa matcher voice call.
//
// startVisaCall mints a short-lived OpenAI Realtime client secret so the
// browser can open a WebRTC session directly with OpenAI. OPENAI_API_KEY
// never leaves the server. Each mint also opens a row in
// public.visa_matcher_sessions, which doubles as the rate-limit ledger, so a
// single visitor cannot use this page as free model access.
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  DEFAULT_VOICE,
  INSTRUCTIONS,
  MAX_CALL_SECONDS,
  REALTIME_MODEL,
  REALTIME_TOOLS,
  ShortlistSchema,
  TOPIC_IDS,
  VOICES,
} from "./visa-matcher";

// A visitor may start this many calls per rolling 24 hours, and the page as a
// whole this many per rolling hour.
const PER_VISITOR_PER_DAY = 5;
const GLOBAL_PER_HOUR = 200;

function clientIp(): string {
  try {
    const request = getRequest();
    const h = request?.headers;
    if (!h) return "unknown";
    const fwd = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for") ?? h.get("x-real-ip");
    if (!fwd) return "unknown";
    return fwd.split(",")[0]!.trim() || "unknown";
  } catch {
    return "unknown";
  }
}

async function hashIp(ip: string): Promise<string> {
  const salt = process.env["SB_SERVICE_ROLE_KEY"] ?? process.env["SUPABASE_URL"] ?? "visaworker";
  const data = new TextEncoder().encode(`visa-matcher:${salt}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

const StartSchema = z.object({
  voice: z.enum(VOICES).optional(),
  email: z.string().trim().email().max(320),
  name: z.string().trim().min(1).max(120),
});

export const startVisaCall = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => StartSchema.parse(data ?? {}))
  .handler(async ({ data }) => {
    const apiKey = process.env["OPENAI_API_KEY"];
    if (!apiKey) throw new Error("Voice calls are not configured yet.");

    const voice = data.voice ?? DEFAULT_VOICE;
    const ipHash = await hashIp(clientIp());

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const dayAgo = new Date(Date.now() - 24 * 3600_000).toISOString();
    const hourAgo = new Date(Date.now() - 3600_000).toISOString();

    const [mine, all] = await Promise.all([
      supabaseAdmin
        .from("visa_matcher_sessions")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gte("created_at", dayAgo),
      supabaseAdmin
        .from("visa_matcher_sessions")
        .select("id", { count: "exact", head: true })
        .gte("created_at", hourAgo),
    ]);

    if ((mine.count ?? 0) >= PER_VISITOR_PER_DAY) {
      throw new Error(
        "You've already run several matcher calls today. Try again tomorrow, or start a case and talk to the agent instead.",
      );
    }
    if ((all.count ?? 0) >= GLOBAL_PER_HOUR) {
      throw new Error("The matcher is busy right now. Please try again in a few minutes.");
    }

    const res = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "OpenAI-Safety-Identifier": ipHash,
      },
      body: JSON.stringify({
        expires_after: { anchor: "created_at", seconds: 600 },
        session: {
          type: "realtime",
          model: REALTIME_MODEL,
          instructions: INSTRUCTIONS,
          audio: {
            input: {
              transcription: { model: "gpt-4o-mini-transcribe" },
              turn_detection: { type: "semantic_vad" },
            },
            output: { voice },
          },
          tools: REALTIME_TOOLS,
          tool_choice: "auto",
        },
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error(`[visa-matcher] client secret failed [${res.status}]: ${body}`);
      throw new Error("Couldn't start the call. Please try again in a moment.");
    }

    const payload = (await res.json()) as { value?: string; expires_at?: number };
    if (!payload.value) throw new Error("Couldn't start the call. Please try again in a moment.");

    const { data: row, error } = await supabaseAdmin
      .from("visa_matcher_sessions")
      .insert({
        ip_hash: ipHash,
        voice,
        status: "started",
        email: data.email.trim(),
        name: data.name.trim(),
      })
      .select("id")
      .single();
    if (error) console.error("[visa-matcher] session insert failed", error);

    return {
      clientSecret: payload.value,
      model: REALTIME_MODEL,
      voice,
      sessionId: row?.id ?? null,
      maxSeconds: MAX_CALL_SECONDS,
    };
  });

const FinishSchema = z.object({
  sessionId: z.string().uuid().nullable().optional(),
  answers: z.record(z.enum(TOPIC_IDS as [string, ...string[]]), z.string().max(1200)).default({}),
  shortlist: ShortlistSchema,
  durationSeconds: z.number().int().min(0).max(4 * 3600).optional(),
  email: z.string().email().max(320),
  name: z.string().trim().min(1).max(120),
  utm: z.record(z.string(), z.string().max(500)).optional().nullable(),
});

export const finishVisaCall = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => FinishSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // A claim token lets the caller turn this call into a real case: it
    // carries the prefill through sign-up without exposing the session id.
    const claimToken = randomToken();
    const patch = {
      answers: data.answers,
      shortlist: data.shortlist,
      duration_seconds: data.durationSeconds ?? null,
      email: data.email ?? null,
      name: data.name ?? null,
      utm: data.utm ?? null,
      status: "completed",
      claim_token: claimToken,
      claim_expires_at: new Date(Date.now() + CLAIM_TTL_DAYS * 24 * 3600_000).toISOString(),
    };

    if (data.sessionId) {
      const { error } = await supabaseAdmin
        .from("visa_matcher_sessions")
        .update(patch)
        .eq("id", data.sessionId);
      if (error) console.error("[visa-matcher] session update failed", error);
      return { ok: true, id: data.sessionId, claimToken };
    }

    const { data: row, error } = await supabaseAdmin
      .from("visa_matcher_sessions")
      .insert({ ...patch, ip_hash: await hashIp(clientIp()) })
      .select("id")
      .single();
    if (error) console.error("[visa-matcher] session insert failed", error);
    return { ok: true, id: row?.id ?? null, claimToken };
  });

// ---------------------------------------------------------------------------
// Turning a finished call into a real case
// ---------------------------------------------------------------------------

const CLAIM_TTL_DAYS = 30;

type ClaimVisa = "O-1A" | "EB-1A" | "NIW";

function visaForRoute(route: string | undefined): ClaimVisa {
  if (route === "O-1A") return "O-1A";
  if (route === "EB-2 NIW") return "NIW";
  return "EB-1A";
}

// Public: reads only what the sign-up / new-case screens need to prefill.
export const getStrategyCallClaim = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z.object({ token: z.string().min(8).max(64) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("visa_matcher_sessions")
      .select("id,name,email,answers,shortlist,claim_expires_at,claimed_at,project_id")
      .eq("claim_token", data.token)
      .maybeSingle();
    if (!row) return null;
    if (row.claim_expires_at && new Date(row.claim_expires_at).getTime() < Date.now()) return null;

    const shortlist = (row.shortlist ?? {}) as {
      summary?: string;
      routes?: { route?: string; fit?: string }[];
    };
    const answers = (row.answers ?? {}) as Record<string, string>;
    const supported = ["O-1A", "EB-1A", "EB-2 NIW"];
    const top = shortlist.routes?.find(
      (r) => r.route && supported.includes(r.route) && r.fit !== "unlikely",
    );

    return {
      name: row.name ?? "",
      email: row.email ?? "",
      field: answers["field"] ?? "",
      summary: shortlist.summary ?? "",
      topRoute: top?.route ?? null,
      visaType: visaForRoute(top?.route),
      alreadyClaimed: !!row.claimed_at,
      projectId: row.project_id ?? null,
    };
  });

// Authenticated: bind the call to the signed-in user and seed their case with
// everything the call learned.
export const claimStrategyCall = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({ token: z.string().min(8).max(64), projectId: z.string().uuid() }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: project, error: pErr } = await supabase
      .from("projects")
      .select("id, owner_id, profile_data")
      .eq("id", data.projectId)
      .maybeSingle();
    if (pErr) throw pErr;
    if (!project || project.owner_id !== userId) throw new Response("Not found", { status: 404 });

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("visa_matcher_sessions")
      .select("id,name,email,answers,shortlist,claim_expires_at")
      .eq("claim_token", data.token)
      .maybeSingle();
    if (!row) return { ok: false as const };
    if (row.claim_expires_at && new Date(row.claim_expires_at).getTime() < Date.now()) {
      return { ok: false as const };
    }

    const answers = (row.answers ?? {}) as Record<string, string>;
    const shortlist = (row.shortlist ?? {}) as { summary?: string; routes?: unknown };
    const current = (project.profile_data ?? {}) as Record<string, unknown>;

    const notesLines = [
      shortlist.summary ? `From the strategy call: ${shortlist.summary}` : null,
      answers["evidence"] ? `Evidence of standing: ${answers["evidence"]}` : null,
      answers["employer"] ? `Employer situation: ${answers["employer"]}` : null,
      answers["status"] ? `Citizenship / US status: ${answers["status"]}` : null,
      answers["timing"] ? `Timing: ${answers["timing"]}` : null,
      answers["preference"] ? `Preference: ${answers["preference"]}` : null,
    ].filter(Boolean) as string[];

    const merged = {
      ...current,
      nationality: answers["status"] || (current["nationality"] as string | undefined) || "",
      intake_notes: notesLines.join("\n") || (current["intake_notes"] as string | undefined) || "",
      intake_completed_at: new Date().toISOString(),
      strategy_call: {
        session_id: row.id,
        summary: shortlist.summary ?? "",
        shortlist: shortlist.routes ?? [],
        answers,
      },
    };

    const { error: uErr } = await supabase
      .from("projects")
      .update({ profile_data: merged as unknown as Record<string, never> })
      .eq("id", data.projectId);
    if (uErr) throw uErr;

    const { error: sErr } = await supabaseAdmin
      .from("visa_matcher_sessions")
      .update({
        claimed_user_id: userId,
        user_id: userId,
        claimed_at: new Date().toISOString(),
        project_id: data.projectId,
      })
      .eq("id", row.id);
    if (sErr) console.error("[visa-matcher] claim update failed", sErr);

    return { ok: true as const };
  });

// Attach an email to a finished call, so the caller can ask for their
// shortlist without having given an address up front.
export const emailVisaShortlist = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ sessionId: z.string().uuid(), email: z.string().email().max(320) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("visa_matcher_sessions")
      .update({ email: data.email })
      .eq("id", data.sessionId);
    if (error) throw new Error("Couldn't save that email. Please try again.");
    return { ok: true };
  });

// ---------------------------------------------------------------------------
// Booking a call for later
// ---------------------------------------------------------------------------

const BOOKING_WINDOW_DAYS = 14;
const PER_VISITOR_BOOKINGS_PER_DAY = 3;

const BookSchema = z.object({
  email: z.string().email().max(320),
  name: z.string().trim().min(1).max(120),
  // ISO instant chosen in the visitor's own timezone by the browser.
  scheduledAt: z.string().datetime({ offset: true }),
  timezone: z.string().max(80).default("UTC"),
  utm: z.record(z.string(), z.string().max(500)).optional().nullable(),
});

function randomToken(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const bookVisaCall = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => BookSchema.parse(data))
  .handler(async ({ data }) => {
    const when = new Date(data.scheduledAt);
    const now = Date.now();
    if (Number.isNaN(when.getTime())) throw new Error("Please pick a valid date and time.");
    if (when.getTime() < now + 5 * 60_000) {
      throw new Error("Pick a time at least five minutes from now — or just start the call.");
    }
    if (when.getTime() > now + BOOKING_WINDOW_DAYS * 24 * 3600_000) {
      throw new Error(`You can book up to ${BOOKING_WINDOW_DAYS} days ahead.`);
    }

    const ipHash = await hashIp(clientIp());
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { count } = await supabaseAdmin
      .from("visa_matcher_bookings")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .gte("created_at", new Date(now - 24 * 3600_000).toISOString());
    if ((count ?? 0) >= PER_VISITOR_BOOKINGS_PER_DAY) {
      throw new Error("You've already booked a few calls today. Check your inbox for the link.");
    }

    const { data: row, error } = await supabaseAdmin
      .from("visa_matcher_bookings")
      .insert({
        email: data.email,
        name: data.name.trim(),
        scheduled_at: when.toISOString(),
        timezone: data.timezone || "UTC",
        token: randomToken(),
        ip_hash: ipHash,
        utm: data.utm ?? null,
      })
      .select("id,email,name,scheduled_at,timezone,token")
      .single();
    if (error || !row) {
      console.error("[visa-matcher] booking insert failed", error);
      throw new Error("Couldn't save that booking. Please try again.");
    }

    let emailed = true;
    try {
      const { sendBookingConfirmation } = await import("@/lib/visa-booking.server");
      await sendBookingConfirmation(row);
    } catch (e) {
      emailed = false;
      console.error("[visa-matcher] booking email failed", e);
    }

    return {
      ok: true,
      id: row.id,
      token: row.token,
      scheduledAt: row.scheduled_at,
      emailed,
    };
  });

// Look up a booking from the link in the confirmation email, so the page can
// greet the caller and mark the call as taken.
export const getVisaBooking = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ token: z.string().min(8).max(64) }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("visa_matcher_bookings")
      .select("id,email,name,scheduled_at,timezone,status")
      .eq("token", data.token)
      .maybeSingle();
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      scheduledAt: row.scheduled_at,
      timezone: row.timezone,
      status: row.status,
    };
  });

export const cancelVisaBooking = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ token: z.string().min(8).max(64) }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("visa_matcher_bookings")
      .update({ status: "cancelled" })
      .eq("token", data.token);
    if (error) throw new Error("Couldn't cancel that booking.");
    return { ok: true };
  });

