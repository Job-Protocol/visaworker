// Cron endpoint: emails reminders for matcher calls starting soon.
// Caller must present the Supabase anon key in the `apikey` header.
import { createFileRoute } from "@tanstack/react-router";
import { timingSafeEqual } from "node:crypto";

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export const Route = createFileRoute("/api/public/hooks/visa-call-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const anonKey =
          process.env.SUPABASE_ANON_KEY ||
          process.env.SUPABASE_PUBLISHABLE_KEY ||
          process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
          "";
        const provided = request.headers.get("apikey") ?? "";
        if (!anonKey || !provided || !safeEqual(provided, anonKey)) {
          return new Response(JSON.stringify({ ok: false, error: "unauthorized" }), {
            status: 401,
            headers: { "content-type": "application/json" },
          });
        }
        try {
          const { runVisaCallReminders, runVisaCallNoShows } = await import(
            "@/lib/visa-booking.server"
          );
          const result = await runVisaCallReminders();
          const noShow = await runVisaCallNoShows();
          return new Response(JSON.stringify({ ok: true, ...result, ...noShow }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        } catch (e) {
          console.error("[visa-matcher] reminder run failed", e);
          return new Response(
            JSON.stringify({ ok: false, error: e instanceof Error ? e.message : "unknown" }),
            { status: 500, headers: { "content-type": "application/json" } },
          );
        }
      },
    },
  },
});
