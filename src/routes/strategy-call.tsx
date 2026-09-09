import { createFileRoute, Link } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ROUTES } from "@/lib/visa-matcher";
import { Mic, ListOrdered, CalendarClock } from "lucide-react";

const VisaCall = lazy(() => import("@/components/matcher/VisaCall"));

const TITLE = "Book a free visa strategy call — visaworker.ai";
const DESC =
  "Book a visa strategy call. We talk through your work, your track record and your timing, then rank O-1A, EB-1A, EB-2 NIW, L-1, E-2 and H-1B with the trade-offs of each.";

export const Route = createFileRoute("/strategy-call")({
  component: StrategyCallPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://visaworker.ai/strategy-call" },
      { property: "og:image", content: "https://visaworker.ai/og-image.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "visaworker.ai — the AI drafting agent for your immigration petition." },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://visaworker.ai/og-image.png" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [{ rel: "canonical", href: "https://visaworker.ai/strategy-call" }],
  }),
});

const STEPS = [
  {
    icon: CalendarClock,
    title: "Pick a time",
    body: "Any slot in the next two weeks. You get a calendar invite and your own private call link.",
  },
  {
    icon: Mic,
    title: "A real conversation",
    body: "We talk through your field, your track record, your employer situation and how fast you need to be in the US.",
  },
  {
    icon: ListOrdered,
    title: "A straight answer",
    body: "Every route that fits, ranked, with the trade-off that matters for each — speed, sponsorship and evidence bar.",
  },
];

function StrategyCallPage() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader />
      <div className="h-1 w-full bg-gradient-to-r from-navy via-paper to-crimson" />

      <main>
        <section className="mx-auto max-w-[1200px] px-6 pb-16 pt-16 md:px-10 md:pt-24">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-navy/25 bg-white/70 px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-navy">
            Free · No account
          </p>
          <h1 className="max-w-3xl font-serif text-[2.6rem] leading-[0.98] tracking-[-0.02em] text-ink sm:text-[3.75rem] sm:leading-[0.94]">
            Book your visa
            <br />
            <span className="italic text-crimson">strategy call.</span>
          </h1>
          <p className="mt-7 max-w-2xl text-base leading-relaxed text-ink/70 sm:text-lg">
            O-1A, EB-1A, EB-2 NIW, L-1, E-2 — they trade off speed, who has to sponsor you, and how
            hard the evidence bar is. Book a free strategy call and get them ranked for your
            situation.
          </p>

          <div className="mt-10 grid gap-6 border-y border-ink/10 py-8 sm:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.title} className="flex gap-4">
                <s.icon className="mt-0.5 h-5 w-5 shrink-0 text-crimson" />
                <div>
                  <p className="text-sm font-semibold text-ink">{s.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink/60">{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-[1200px] px-6 pb-24 md:px-10">
          <ClientOnly
            fallback={
              <div className="h-72 border-2 border-ink/15 bg-white shadow-[8px_8px_0_0_var(--navy)]" />
            }
          >
            <Suspense
              fallback={
                <div className="h-72 border-2 border-ink/15 bg-white shadow-[8px_8px_0_0_var(--navy)]" />
              }
            >
              <VisaCall />
            </Suspense>
          </ClientOnly>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-ink/45">
            <span className="font-semibold uppercase tracking-[0.2em]">Routes it covers</span>
            {ROUTES.map((r) => (
              <span key={r} className="font-mono">
                {r}
              </span>
            ))}
          </div>
          <p className="mt-3 w-full text-xs leading-relaxed text-ink/45">
            The call ranks every route so you see the trade-offs — but for now visaworker.ai
            drafts the exceptional-ability petitions: <span className="font-semibold">O-1A, EB-1A
            and EB-2 NIW</span>.
          </p>

          <p className="mt-12 max-w-2xl text-sm leading-relaxed text-ink/60">
            Already know your route?{" "}
            <Link to="/projects" className="font-semibold text-navy underline decoration-crimson/40 underline-offset-4">
              Start a petition
            </Link>
            . Sponsoring a team?{" "}
            <Link to="/for-companies" className="font-semibold text-navy underline decoration-crimson/40 underline-offset-4">
              See company access
            </Link>
            .
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
