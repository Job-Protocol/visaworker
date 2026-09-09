import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SectionTag } from "@/components/SectionTag";
import { requestCompanyAccess } from "@/ee";
import { track } from "@/ee";
import statueOfLibertyAsset from "@/assets/statue-of-liberty.jpg.asset.json";
import {
  ArrowUpRight,
  Check,
  Building2,
  Users,
  Eye,
  Lock,
  Wallet,
  FileCheck2,
  Sparkles,
  ShieldCheck,
  Mail,
  Briefcase,
} from "lucide-react";

const TITLE = "Sponsor your team's visa petitions — visaworker.ai";
const DESC =
  "Buy visaworker.ai cases for your employees. One join code, full visibility for your HR or mobility team, and every case stays in your employee's hands.";

export const Route = createFileRoute("/for-companies")({
  component: ForCompanies,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://visaworker.ai/for-companies" },
      { property: "og:image", content: "https://visaworker.ai/og-image.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "visaworker.ai — the AI drafting agent for your immigration petition." },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://visaworker.ai/og-image.png" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [{ rel: "canonical", href: "https://visaworker.ai/for-companies" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "How does company pricing work?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "You buy a block of cases up front. Each employee uses one case when they enter your company join code. Cases start at $249 each, with lower per-case rates for larger teams. There are no monthly seat fees or subscriptions.",
              },
            },
            {
              "@type": "Question",
              name: "Who owns the petition?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "The employee does. They create their case under their own account and unlock it with your company code. If they leave the company, they keep their case and their work.",
              },
            },
            {
              "@type": "Question",
              name: "What can our HR team see?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "A company admin can see who has joined, how many seats are used, and the status of each case. Admins can also open a case to follow the work, because the employee has agreed to share access while they are sponsored.",
              },
            },
            {
              "@type": "Question",
              name: "Which visa types are covered?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "O-1A extraordinary ability, EB-1A extraordinary ability, and NIW petitions. The agent structures evidence, captures exhibits, and writes every criterion of the filing-ready packet.",
              },
            },
            {
              "@type": "Question",
              name: "Do we need a lawyer?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "visaworker.ai is not a law firm and does not provide legal advice. The employee can self-file the compiled packet, or hand the draft to a partner immigration attorney to review and file at a discounted rate.",
              },
            },
          ],
        }),
      },
    ],
  }),
});

const POINTS = [
  "You buy a number of cases up front — no per-seat subscription.",
  "We give you one join code to share with the people you're sponsoring.",
  "Your HR or mobility team can open every case and follow the work.",
  "The petition stays in your employee's account, so it travels with them.",
];

const BENEFITS = [
  {
    icon: Building2,
    title: "One simple bill.",
    body: "Buy cases in a block. No monthly software seats, no surprise legal invoices, no hourly review loops.",
  },
  {
    icon: Eye,
    title: "Full visibility.",
    body: "See who joined, which cases are open, and how far along each petition is — without chasing email threads.",
  },
  {
    icon: Users,
    title: "Built for mobility teams.",
    body: "A shared Team page gives HR and relocation leads the same view, so you can answer status questions in seconds.",
  },
  {
    icon: Lock,
    title: "The case stays with the employee.",
    body: "They own their account and their petition. If they leave, their work leaves with them — no data hostage situation.",
  },
  {
    icon: FileCheck2,
    title: "Filing-ready output.",
    body: "The agent drafts every criterion, ties each claim to exhibits, and compiles a USCIS-ready PDF they can self-file or hand to counsel.",
  },
  {
    icon: ShieldCheck,
    title: "Not a law firm.",
    body: "We are software, not counsel. Employees stay in control and can still engage their own attorney to review and file.",
  },
];

const STEPS = [
  {
    n: "01",
    icon: Wallet,
    title: "Buy a block of cases.",
    body: "Pick the number of people you're sponsoring. Cases start at $249 each, with volume pricing for larger teams.",
  },
  {
    n: "02",
    icon: Mail,
    title: "Share the join code.",
    body: "We give you one company code. Send it by Slack, email, or your relocation portal — however your team already communicates.",
  },
  {
    n: "03",
    icon: Sparkles,
    title: "Employees unlock and draft.",
    body: "They sign up, start their O-1A, EB-1A, or NIW case, and enter the code. Their case is unlocked and ready to draft.",
  },
  {
    n: "04",
    icon: Briefcase,
    title: "Track and support.",
    body: "Your Team page shows seats used, who's joined, and each case's progress. Open a case to follow the work or help move it forward.",
  },
];

const FAQS = [
  {
    q: "How does company pricing work?",
    a: "You buy a block of cases up front. Each employee uses one case when they enter your company join code. Cases start at $249 each, with lower per-case rates for larger teams. There are no monthly seat fees or subscriptions.",
  },
  {
    q: "Who owns the petition?",
    a: "The employee does. They create their case under their own account and unlock it with your company code. If they leave the company, they keep their case and their work.",
  },
  {
    q: "What can our HR team see?",
    a: "A company admin can see who has joined, how many seats are used, and the status of each case. Admins can also open a case to follow the work, because the employee has agreed to share access while they are sponsored.",
  },
  {
    q: "Which visa types are covered?",
    a: "O-1A extraordinary ability, EB-1A extraordinary ability, and NIW petitions. The agent structures evidence, captures exhibits, and writes every criterion of the filing-ready packet.",
  },
  {
    q: "Do we need a lawyer?",
    a: "visaworker.ai is not a law firm and does not provide legal advice. The employee can self-file the compiled packet, or hand the draft to a partner immigration attorney to review and file at a discounted rate.",
  },
];

function ForCompanies() {
  const submit = useServerFn(requestCompanyAccess);
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [size, setSize] = useState("");
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (company.trim().length < 2 || !email.includes("@")) {
      toast.error("Add your company name and a work email.");
      return;
    }
    setBusy(true);
    try {
      const parsed = Number(size);
      await submit({
        data: {
          companyName: company.trim(),
          contactEmail: email.trim(),
          ...(Number.isFinite(parsed) && parsed > 0 ? { teamSize: Math.round(parsed) } : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
        },
      });
      setSent(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-paper text-ink">
      <div className="h-1 w-full bg-gradient-to-r from-navy via-paper to-crimson" />

      <SiteHeader cta={{ label: "Request access", shortLabel: "Request", href: "#contact" }} />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-ink/10 bg-paper">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 12% 10%, oklch(0.78 0.13 82 / 0.16), transparent 55%), radial-gradient(circle at 88% 90%, oklch(0.51 0.19 27 / 0.09), transparent 60%)",
          }}
        />
        <img
          src={statueOfLibertyAsset.url}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute right-[-16%] top-1/2 hidden h-[90%] w-auto -translate-y-1/2 select-none object-contain opacity-[0.10] grayscale lg:right-[-8%] lg:block lg:opacity-[0.14]"
          style={{
            maskImage: "linear-gradient(to left, rgba(0,0,0,1) 30%, rgba(0,0,0,0) 85%)",
            WebkitMaskImage: "linear-gradient(to left, rgba(0,0,0,1) 30%, rgba(0,0,0,0) 85%)",
          }}
        />
        <div className="relative mx-auto max-w-[1100px] px-6 pt-20 pb-24 text-center md:px-10 md:pt-28 md:pb-32">
          <div className="mx-auto flex max-w-[520px] items-center gap-4 text-[10px] font-bold uppercase tracking-[0.32em] text-ink/50">
            <span className="h-px flex-1 bg-ink/20" />
            <span>For companies</span>
            <span className="h-px flex-1 bg-ink/20" />
          </div>

          <h1 className="mx-auto mt-10 max-w-[900px] font-serif text-[46px] leading-[1.02] text-ink sm:text-[64px] md:text-[84px] md:leading-[0.98]">
            Sponsor your team's petitions,{" "}
            <span className="italic text-crimson">without the overhead.</span>
          </h1>

          <p className="mx-auto mt-8 max-w-[640px] text-[15px] leading-relaxed text-ink/70 md:text-lg">
            Buy a block of cases for the people you're relocating or retaining. They draft with the
            agent; you keep full visibility and one simple bill.
          </p>

          <div className="mx-auto mt-11 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Button
              asChild
              size="lg"
              className="h-14 rounded-none bg-crimson px-8 text-[12px] font-bold uppercase tracking-[0.2em] text-paper shadow-[6px_6px_0_0_var(--navy)] transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-crimson-deep hover:shadow-[8px_8px_0_0_var(--navy)]"
            >
              <a href="#contact" onClick={() => track("for_companies_cta_clicked", { location: "hero" })}>
                Request access
                <ArrowUpRight className="ml-1.5 h-4 w-4" />
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="ghost"
              className="h-14 rounded-none border-2 border-ink/20 bg-transparent px-6 text-[12px] font-bold uppercase tracking-[0.2em] text-ink hover:bg-ink hover:text-paper"
            >
              <a href="#how">See how it works</a>
            </Button>
          </div>

          <div className="mx-auto mt-16 max-w-[820px] border-t border-ink/15 pt-8">
            <dl className="grid grid-cols-1 gap-8 text-left sm:grid-cols-3">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.24em] text-ink/50">The offer</dt>
                <dd className="mt-2 font-serif text-[22px] leading-tight text-navy">
                  Cases in a <span className="italic text-crimson">block.</span>
                </dd>
                <p className="mt-1 text-[12px] text-ink/60">No monthly seats. No surprise invoices.</p>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.24em] text-ink/50">The code</dt>
                <dd className="mt-2 font-serif text-[22px] leading-tight text-navy">
                  One join <span className="italic text-crimson">link.</span>
                </dd>
                <p className="mt-1 text-[12px] text-ink/60">Share it with everyone you sponsor.</p>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.24em] text-ink/50">The outcome</dt>
                <dd className="mt-2 font-serif text-[22px] leading-tight text-navy">
                  Filing-ready <span className="italic text-crimson">petitions.</span>
                </dd>
                <p className="mt-1 text-[12px] text-ink/60">O-1A · EB-1A · NIW.</p>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="bg-parchment py-20 md:py-24">
        <div className="mx-auto max-w-[1200px] px-6 md:px-10">
          <div className="mb-14 max-w-3xl">
            <SectionTag color="crimson">Why companies use it</SectionTag>
            <h2 className="mt-4 font-serif text-3xl leading-[1.05] text-ink sm:text-4xl md:text-5xl">
              Visibility without the <span className="italic text-crimson">overhead.</span>
            </h2>
            <p className="mt-5 text-[15px] leading-relaxed text-ink/70 md:text-lg">
              You get the control of a traditional law-firm engagement — without the retainers, hourly
              billing, or status-update meetings.
            </p>
          </div>

          <div className="grid gap-px bg-ink/10 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((b) => (
              <div
                key={b.title}
                className="group border border-ink/5 bg-paper p-8 transition-colors hover:bg-parchment"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-none bg-navy text-paper">
                  <b.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-serif text-xl text-ink">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{b.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Red-white-blue stripe divider */}
      <div className="relative z-20 flex h-2 w-full">
        <div className="flex-1 bg-navy" />
        <div className="flex-1 bg-paper" />
        <div className="flex-1 bg-crimson" />
      </div>


      {/* How it works */}
      <section id="how" className="relative z-10 bg-paper py-20 md:py-24">
        <div className="mx-auto max-w-[1200px] px-6 md:px-10">
          <div className="mb-14 grid gap-10 md:grid-cols-[1fr_1.3fr] md:items-end">
            <div>
              <SectionTag color="navy">How it works</SectionTag>
              <h2 className="mt-5 font-serif text-3xl leading-[1.05] text-ink sm:text-4xl md:text-5xl">
                Four steps to a
                <br />
                <span className="italic text-crimson">sponsored case.</span>
              </h2>
            </div>
            <p className="text-[15px] leading-relaxed text-ink/70 md:text-lg">
              You handle the buying. They handle the drafting. Everyone can see where things stand.
            </p>
          </div>

          <ol className="grid gap-px bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <li key={s.n} className="border border-ink/5 bg-paper p-8">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-none bg-crimson text-paper">
                    <s.icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-ink/40">
                    {s.n}
                  </span>
                </div>
                <h3 className="mt-6 font-serif text-xl text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pricing */}
      <section className="border-y border-ink/10 bg-parchment py-20 md:py-24">
        <div className="mx-auto max-w-[1200px] px-6 md:px-10">
          <div className="grid gap-12 md:grid-cols-[1.1fr_1fr] md:items-start">
            <div>
              <SectionTag color="crimson">Pricing</SectionTag>
              <h2 className="mt-4 font-serif text-3xl leading-[1.05] text-ink sm:text-4xl md:text-5xl">
                Per case. <span className="italic text-crimson">No monthly fees.</span>
              </h2>
              <p className="mt-5 text-[15px] leading-relaxed text-ink/70 md:text-lg">
                You pay for completed petitions, not software seats. Buy a block of cases for your
                team and use them as people are ready.
              </p>

              <div className="mt-8 space-y-4">
                {[
                  "Cases start at $249 each",
                  "Volume pricing for 5+ cases",
                  "No subscription or seat minimum",
                  "Unused cases do not expire",
                  "One simple invoice, not hourly legal bills",
                ].map((it) => (
                  <div key={it} className="flex items-start gap-3 text-sm text-ink/80">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-crimson" strokeWidth={3} />
                    <span>{it}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-ink/15 bg-paper p-8 shadow-plate md:p-10">
              <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-navy">Company block</div>
              <h3 className="mt-3 font-serif text-2xl leading-tight text-ink md:text-3xl">
                Start with <span className="italic text-crimson">five cases.</span>
              </h3>
              <p className="mt-5 font-serif text-4xl text-crimson md:text-5xl">$249</p>
              <p className="mt-1 text-sm text-ink/60">per case · lower rates at larger volumes</p>
              <ul className="mt-6 space-y-3">
                {[
                  "One company join code",
                  "Team page with seats used and left",
                  "Open and follow every sponsored case",
                  "Email support from the visaworker team",
                  "Volume pricing as you grow",
                ].map((it) => (
                  <li key={it} className="flex items-start gap-2 text-sm text-ink/80">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-crimson" strokeWidth={3} />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
              <Button
                asChild
                className="mt-8 h-12 w-full rounded-none bg-ink px-6 text-[11px] font-bold uppercase tracking-[0.2em] text-paper hover:bg-crimson"
              >
                <a href="#contact" onClick={() => track("for_companies_pricing_cta_clicked")}>
                  Request a quote
                  <ArrowUpRight className="ml-1.5 h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="relative z-10 bg-paper py-20 md:py-24">
        <div className="mx-auto max-w-[1100px] px-6 md:px-10">
          <div className="mb-12">
            <SectionTag color="navy">Questions</SectionTag>
            <h2 className="mt-5 font-serif text-3xl leading-[1.05] text-ink sm:text-4xl md:text-5xl">
              What companies <span className="italic text-crimson">ask.</span>
            </h2>
          </div>

          <dl className="border-t border-ink/15">
            {FAQS.map((f) => (
              <div key={f.q} className="border-b border-ink/15 py-7">
                <dt className="font-serif text-lg text-ink md:text-xl">{f.q}</dt>
                <dd className="mt-3 max-w-3xl text-[15px] leading-relaxed text-ink/70">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Contact / request form */}
      <section id="contact" className="border-t border-ink/10 bg-parchment py-20 md:py-24">
        <div className="mx-auto grid max-w-[1200px] gap-12 px-6 md:grid-cols-[1fr_1.1fr] md:px-10">
          <div>
            <SectionTag color="crimson">Talk to us</SectionTag>
            <h2 className="mt-4 font-serif text-3xl leading-[1.05] text-ink sm:text-4xl md:text-5xl">
              Get a quote for your <span className="italic text-crimson">team.</span>
            </h2>
            <p className="mt-5 text-[15px] leading-relaxed text-ink/70 md:text-lg">
              Tell us how many people you're sponsoring, which visa types, and when you'd like to get
              started. We reply within one business day.
            </p>

            <ul className="mt-8 space-y-4">
              {POINTS.map((p) => (
                <li key={p} className="flex gap-3 text-sm text-ink/75">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-crimson" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 space-y-2 text-sm text-ink/70">
              <p>Or email us directly:</p>
              <a href="mailto:companies@visaworker.ai" className="font-semibold text-crimson hover:text-crimson-deep">
                companies@visaworker.ai
              </a>
            </div>
          </div>

          <div className="border border-ink/10 bg-paper p-7 shadow-plate md:p-10">
            {sent ? (
              <div>
                <p className="eyebrow text-crimson">Request received</p>
                <p className="mt-3 font-serif text-2xl text-navy">We'll be in touch shortly.</p>
                <p className="mt-3 text-sm text-ink/65">
                  We'll email you a payment link and your company join code. Usually the same day.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="font-serif text-2xl text-navy">Ask for access</p>
                <div>
                  <Label htmlFor="co">Company</Label>
                  <Input
                    id="co"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Acme Robotics"
                  />
                </div>
                <div>
                  <Label htmlFor="em">Work email</Label>
                  <Input
                    id="em"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="people@acme.com"
                  />
                </div>
                <div>
                  <Label htmlFor="sz">How many people?</Label>
                  <Input
                    id="sz"
                    inputMode="numeric"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    placeholder="5"
                  />
                </div>
                <div>
                  <Label htmlFor="nt">Anything we should know?</Label>
                  <Textarea
                    id="nt"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                    placeholder="Two O-1A, three EB-1A, starting next month."
                  />
                </div>
                <Button className="w-full" onClick={() => void send()} disabled={busy}>
                  {busy ? "Sending…" : "Request access"}
                </Button>
                <p className="text-[11px] text-ink/45">
                  Already have a code?{" "}
                  <Link to="/projects" className="underline hover:text-crimson">
                    Enter it on your cases page.
                  </Link>
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
