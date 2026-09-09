// Server-only helpers for booked matcher calls: calendar file + emails.
import { sendEmail } from "@/ee/server";

export const SITE_URL = "https://visaworker.ai";

export type BookingRow = {
  id: string;
  email: string;
  name: string | null;
  scheduled_at: string;
  timezone: string;
  token: string;
};

function icsStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function esc(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export function callLink(token: string): string {
  return `${SITE_URL}/strategy-call?call=${token}`;
}

export function buildIcs(booking: BookingRow): string {
  const start = new Date(booking.scheduled_at);
  const end = new Date(start.getTime() + 15 * 60_000);
  const link = callLink(booking.token);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//visaworker.ai//visa matcher//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:visa-strategy-call-${booking.id}@visaworker.ai`,
    `DTSTAMP:${icsStamp(new Date())}`,
    `DTSTART:${icsStamp(start)}`,
    `DTEND:${icsStamp(end)}`,
    `SUMMARY:${esc("Visa strategy call — visaworker.ai")}`,
    `LOCATION:${esc(link)}`,
    `DESCRIPTION:${esc(
      `Your visa strategy call with visaworker.ai. Open your private call link at the scheduled time and press "Start the call":\n${link}\n\nWe'll talk through your work, your track record and your timing, then rank the routes that fit.\n\nGuidance only — not legal advice.`,
    )}`,
    `URL:${link}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT10M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Visa strategy call in 10 minutes",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}

function humanTime(booking: BookingRow): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: booking.timezone || "UTC",
      timeZoneName: "short",
    }).format(new Date(booking.scheduled_at));
  } catch {
    return new Date(booking.scheduled_at).toUTCString();
  }
}

const SANS = "font-family:Helvetica,Arial,sans-serif";

function button(link: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 8px"><tr><td style="background:#14213d">
    <a href="${link}" style="display:inline-block;${SANS};color:#ffffff;text-decoration:none;padding:14px 26px;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase">${label}</a>
  </td></tr></table>`;
}

function shell(kicker: string, title: string, bodyHtml: string): string {
  return `<div style="background:#f7f4ed;padding:28px 16px;${SANS}">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;margin:0 auto">
    <tr><td style="background:#14213d;padding:22px 28px">
      <p style="margin:0;${SANS};font-size:11px;font-weight:700;letter-spacing:.24em;text-transform:uppercase;color:#ffffff">visaworker.ai</p>
      <p style="margin:6px 0 0;${SANS};font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#c8ccd8">${kicker}</p>
    </td></tr>
    <tr><td style="height:3px;background:#b3122c"></td></tr>
    <tr><td style="background:#ffffff;padding:30px 28px 26px;border:1px solid #e5e1d6;border-top:none">
      <h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.15;color:#14213d">${title}</h1>
      ${bodyHtml}
    </td></tr>
    <tr><td style="padding:18px 28px 0">
      <p style="margin:0;${SANS};font-size:12px;line-height:1.6;color:#8a8f9c">
        Your host is an AI, not a lawyer, and the shortlist is guidance rather than legal advice.
      </p>
      <p style="margin:12px 0 0;${SANS};font-size:12px;color:#a9adb8">visaworker.ai · Open-source drafting for exceptional-ability petitions</p>
    </td></tr>
  </table>
</div>`;
}


export async function sendBookingConfirmation(booking: BookingRow): Promise<void> {
  const when = humanTime(booking);
  const link = callLink(booking.token);
  const ics = buildIcs(booking);
  const content =
    typeof Buffer !== "undefined"
      ? Buffer.from(ics, "utf8").toString("base64")
      : btoa(unescape(encodeURIComponent(ics)));

  const greeting = booking.name?.trim() ? `${booking.name.trim()},` : "Hi,";

  await sendEmail({
    to: booking.email,
    subject: `Your visa strategy call — ${when}`,
    text: `Your visa strategy call is booked for ${when}.\n\nOpen your private call link at that time and press "Start the call":\n${link}\n\nWe'll talk through your work, your track record and your timing, then rank the routes that fit.\n\nGuidance only — not legal advice.`,
    html: shell(
      "Strategy call",
      "Your call is booked",
      `<p style="margin:0 0 20px;${SANS};font-size:15px;line-height:1.6;color:#4b5060">${greeting} here's your confirmation.</p>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 22px;background:#f7f4ed;border-left:3px solid #b3122c">
        <tr><td style="padding:16px 18px">
          <p style="margin:0;${SANS};font-size:10px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#8a8f9c">When</p>
          <p style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:18px;color:#14213d">${when}</p>
          <p style="margin:10px 0 0;${SANS};font-size:13px;line-height:1.6;color:#4b5060">In your browser — no download, just somewhere quiet with a microphone.</p>
        </td></tr>
      </table>
      ${button(link, "Join the call")}
      <p style="margin:16px 0 0;${SANS};font-size:14px;line-height:1.7;color:#4b5060">
        We'll talk through your field, your track record and how fast you need to be in the US, then
        rank the routes that fit with the trade-off that matters for each.
      </p>
      <p style="margin:16px 0 0;${SANS};font-size:14px;line-height:1.7;color:#4b5060">
        The calendar invite is attached, and your link works earlier too if you'd rather talk now.
      </p>`,
    ),
    attachments: [{ filename: "visa-strategy-call.ics", content, contentType: "text/calendar" }],
    tags: [{ name: "kind", value: "visa_matcher_booking" }],
  });
}

export async function sendBookingReminder(booking: BookingRow): Promise<void> {
  const when = humanTime(booking);
  const link = callLink(booking.token);
  await sendEmail({
    to: booking.email,
    subject: "Your visa strategy call starts soon",
    text: `Your visa strategy call is at ${when}. Open ${link} and press "Start the call".`,
    html: shell(
      "Strategy call",
      "Starting soon",
      `<p style="margin:0 0 20px;${SANS};font-size:15px;line-height:1.6;color:#4b5060">Your call is at <strong style="color:#14213d">${when}</strong>. Somewhere quiet with a microphone is ideal.</p>
      ${button(link, "Join the call")}
      <p style="margin:16px 0 0;${SANS};font-size:14px;line-height:1.7;color:#4b5060">
        Bring the short version of your story — what you work on, what you're known for, and when you
        need to be in the US.
      </p>`,
    ),
    tags: [{ name: "kind", value: "visa_matcher_reminder" }],
  });
}

/** Sends reminders for calls starting in the next 30 minutes. Cron-driven. */
export async function runVisaCallReminders(): Promise<{ sent: number }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const now = Date.now();
  const { data, error } = await supabaseAdmin
    .from("visa_matcher_bookings")
    .select("id,email,name,scheduled_at,timezone,token")
    .eq("status", "booked")
    .is("reminder_sent_at", null)
    .gte("scheduled_at", new Date(now - 15 * 60_000).toISOString())
    .lte("scheduled_at", new Date(now + 35 * 60_000).toISOString())
    .limit(50);
  if (error) throw error;

  let sent = 0;
  for (const row of data ?? []) {
    try {
      await sendBookingReminder(row as BookingRow);
      await supabaseAdmin
        .from("visa_matcher_bookings")
        .update({ reminder_sent_at: new Date().toISOString() })
        .eq("id", row.id);
      sent += 1;
    } catch (e) {
      console.error("[visa-matcher] reminder failed", row.id, e);
    }
  }
  return { sent };
}

export async function sendBookingNoShow(booking: BookingRow): Promise<void> {
  const when = humanTime(booking);
  const link = `${SITE_URL}/strategy-call`;
  await sendEmail({
    to: booking.email,
    subject: "We missed you on the strategy call",
    text: `We had you down for a visa strategy call at ${when} and didn't get to talk.\n\nNo problem — you can pick a new time (or hop on right away) here:\n${link}\n\nGuidance only — not legal advice.`,
    html: shell(
      "Strategy call",
      "We missed you",
      `<p style="margin:0 0 20px;${SANS};font-size:15px;line-height:1.6;color:#4b5060">${
        booking.name?.trim() ? `${booking.name.trim()},` : "Hi,"
      } we had you down for <strong style="color:#14213d">${when}</strong> and didn't get to talk.</p>
      <p style="margin:0 0 20px;${SANS};font-size:14px;line-height:1.7;color:#4b5060">
        Nothing lost — pick a new time below, or start the call right away if now suits you better.
      </p>
      ${button(link, "Pick a new time")}
      <p style="margin:16px 0 0;${SANS};font-size:14px;line-height:1.7;color:#4b5060">
        It takes a few minutes: your field, your track record and your timing, then a ranked shortlist
        of the routes that fit.
      </p>`,
    ),
    tags: [{ name: "kind", value: "visa_matcher_no_show" }],
  });
}

/**
 * Marks bookings whose slot passed without a call as no-shows and sends one
 * follow-up email inviting them to rebook. Cron-driven.
 */
export async function runVisaCallNoShows(): Promise<{ noShows: number }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const now = Date.now();
  const { data, error } = await supabaseAdmin
    .from("visa_matcher_bookings")
    .select("id,email,name,scheduled_at,timezone,token")
    .eq("status", "booked")
    .is("session_id", null)
    .is("no_show_email_sent_at", null)
    // slot ended at least 20 minutes ago, but not more than 3 days ago
    .lte("scheduled_at", new Date(now - 20 * 60_000).toISOString())
    .gte("scheduled_at", new Date(now - 3 * 24 * 60 * 60_000).toISOString())
    .limit(50);
  if (error) throw error;

  let noShows = 0;
  for (const row of data ?? []) {
    try {
      await sendBookingNoShow(row as BookingRow);
      await supabaseAdmin
        .from("visa_matcher_bookings")
        .update({ status: "no_show", no_show_email_sent_at: new Date().toISOString() })
        .eq("id", row.id);
      noShows += 1;
    } catch (e) {
      console.error("[visa-matcher] no-show follow-up failed", row.id, e);
    }
  }
  return { noShows };
}
