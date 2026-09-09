import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SealMark } from "@/components/SealMark";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SectionTag } from "@/components/SectionTag";
import {
  ArrowUpRight,
  Check,
  ClipboardCheck,
  Code2,
  Copy,
  GitBranch,
  KeyRound,
  Scale,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";

const GITHUB_URL = "https://github.com/Job-Protocol/visaworker";

export const Route = createFileRoute("/open-source")({
  component: OpenSourcePage,
  head: () => ({
    meta: [
      { title: "Open source — visaworker.ai" },
      {
        name: "description",
        content:
          "VisaWorker is open source under BUSL 1.1. Self-host the full drafting workspace, bring your own Anthropic key, read every prompt. The hosted service pays the bills.",
      },
      { property: "og:title", content: "Open source — visaworker.ai" },
      {
        property: "og:description",
        content:
          "Self-host the full drafting workspace, bring your own Anthropic key, read every prompt. BUSL 1.1 open-core.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://visaworker.ai/open-source" },
      { property: "og:image", content: "https://visaworker.ai/og-image.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "visaworker.ai — the AI drafting agent for your immigration petition." },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://visaworker.ai/og-image.png" },
      { name: "twitter:title", content: "Open source — visaworker.ai" },
      {
        name: "twitter:description",
        content:
          "Self-host the full drafting workspace, bring your own Anthropic key, read every prompt.",
      },
    ],
    links: [{ rel: "canonical", href: "https://visaworker.ai/open-source" }],
  }),
});

function OpenSourcePage() {
  return (
    <div className="relative min-h-screen bg-paper text-ink">
      <div className="h-1 w-full bg-gradient-to-r from-navy via-paper to-crimson" />

      <SiteHeader
        current="open-source"
        cta={{ label: "View on GitHub", href: GITHUB_URL, external: true }}
      />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-ink/10 bg-paper">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.4]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 15% 8%, oklch(0.78 0.13 82 / 0.16), transparent 55%), radial-gradient(circle at 85% 92%, oklch(0.51 0.19 27 / 0.09), transparent 60%)",
          }}
        />
        <div className="relative mx-auto max-w-[1100px] px-6 pt-20 pb-20 text-center md:px-10 md:pt-28 md:pb-28">
          <div className="mx-auto flex max-w-[520px] items-center gap-4 text-[10px] font-bold uppercase tracking-[0.32em] text-ink/50">
            <span className="h-px flex-1 bg-ink/20" />
            <span>Open source · BUSL 1.1</span>
            <span className="h-px flex-1 bg-ink/20" />
          </div>

          <h1 className="mx-auto mt-10 max-w-[900px] font-serif text-[46px] leading-[1.02] text-ink sm:text-[64px] md:text-[84px] md:leading-[0.98]">
            Read the prompts{" "}
            <span className="italic text-crimson">that draft your petition.</span>
          </h1>

          <p className="mx-auto mt-8 max-w-[640px] text-[15px] leading-relaxed text-ink/70 md:text-lg">
            Every prompt, tool call, and petition template behind an O-1A, EB-1A, or NIW draft is
            published. Audit it, fork it, or self-host with your own Anthropic key.
          </p>

          <div className="mx-auto mt-10 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Button
              asChild
              size="lg"
              className="group h-14 rounded-none bg-crimson px-8 text-[12px] font-bold uppercase tracking-[0.2em] text-paper shadow-[6px_6px_0_0_var(--navy)] transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-crimson-deep hover:shadow-[8px_8px_0_0_var(--navy)]"
            >
              <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                Clone the repo
                <ArrowUpRight className="ml-1.5 h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="ghost"
              className="h-14 rounded-none border-2 border-ink/20 bg-transparent px-6 text-[12px] font-bold uppercase tracking-[0.2em] text-ink hover:bg-ink hover:text-paper"
            >
              <Link to="/auth">Try the hosted version</Link>
            </Button>
          </div>

          <p className="mt-8 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-ink/50">
            One repo — Two licenses — Zero telemetry when self-hosted
          </p>

          <div className="mx-auto mt-14 max-w-[820px] border-t border-ink/15 pt-8">
            <dl className="grid grid-cols-1 gap-8 text-left sm:grid-cols-3">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.24em] text-ink/50">
                  The licence
                </dt>
                <dd className="mt-2 font-serif text-[22px] leading-tight text-navy">
                  Source <span className="italic text-crimson">available.</span>
                </dd>
                <p className="mt-1 text-[12px] text-ink/60">BUSL 1.1 → Apache 2.0 after four years.</p>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.24em] text-ink/50">
                  The key
                </dt>
                <dd className="mt-2 font-serif text-[22px] leading-tight text-navy">
                  Bring your <span className="italic text-crimson">own.</span>
                </dd>
                <p className="mt-1 text-[12px] text-ink/60">Your case never touches our servers.</p>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.24em] text-ink/50">
                  The output
                </dt>
                <dd className="mt-2 font-serif text-[22px] leading-tight text-navy">
                  Filing-ready <span className="italic text-crimson">petitions.</span>
                </dd>
                <p className="mt-1 text-[12px] text-ink/60">O-1A · EB-1A · NIW.</p>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Why open source */}
      <section className="border-b border-ink/10 bg-paper py-20 md:py-24">
        <div className="mx-auto max-w-[1100px] px-6 md:px-10">
          <div className="max-w-[720px]">
            <SectionTag color="navy">Why open source</SectionTag>
            <h2 className="mt-4 font-serif text-3xl leading-[1.05] text-ink sm:text-4xl md:text-5xl">
              The prompts are the product,{" "}
              <br className="hidden sm:block" />
              <span className="italic text-crimson">so we published them.</span>
            </h2>
            <p className="mt-5 text-[15px] leading-relaxed text-ink/70 md:text-lg">
              An AI that drafts a legal filing has to earn trust, and you can't earn it behind a
              curtain. Read the system prompt, the tool schemas, and the LaTeX skeleton — then decide.
            </p>
          </div>

          <div className="mt-12 grid gap-px overflow-hidden border border-ink/15 bg-ink/15 md:grid-cols-3">
            <Pillar
              icon={KeyRound}
              title="BYOK by default"
              body="Self-host with your own Anthropic key. Your prompts and case data go straight to Anthropic — we're not in the loop."
            />
            <Pillar
              icon={Code2}
              title="Prompts published"
              body="Agent turns, tools, petition templates, exhibit review, letters — all in the tree. Fork, tune, or audit."
            />
            <Pillar
              icon={ShieldCheck}
              title="Trust you can test"
              body="No black box for the part that matters. If a section drafts badly, you can see exactly why and fix it."
            />
          </div>
        </div>
      </section>

      {/* Red-white-blue stripe divider */}
      <div className="relative z-20 flex h-2 w-full">
        <div className="flex-1 bg-navy" />
        <div className="flex-1 bg-paper" />
        <div className="flex-1 bg-crimson" />
      </div>

      {/* What's open vs closed */}
      <section className="border-b border-ink/10 bg-parchment py-20 md:py-24">
        <div className="mx-auto max-w-[1100px] px-6 md:px-10">
          <div className="max-w-[720px]">
            <SectionTag color="crimson">Open core</SectionTag>
            <h2 className="mt-4 font-serif text-3xl leading-[1.05] text-ink sm:text-4xl md:text-5xl">
              What's in the repo.{" "}
              <span className="italic text-crimson">What isn't.</span>
            </h2>
            <p className="mt-5 text-[15px] leading-relaxed text-ink/70 md:text-lg">
              Everything that drafts a petition is open. Everything that runs the hosted business —
              Stripe, referrals, the lawyer network, email — lives in a{" "}
              <code className="border border-ink/15 bg-paper px-1.5 py-0.5 font-mono text-[13px] text-crimson">
                /ee
              </code>{" "}
              folder under a proprietary licence. Self-hosters get working stubs.
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-2">
            <SplitCard
              tag="Open · BUSL 1.1"
              title="The drafting workspace"
              items={[
                "Agent turn loop + full tool schemas",
                "O-1A / EB-1A / NIW petition templates",
                "Exhibit ingestion, OCR, review prompts",
                "Recommendation-letter drafting",
                "LaTeX pipeline (SwiftLaTeX WASM, in-browser)",
                "BYOK Anthropic client + AES-GCM key storage",
                "Supabase schema for projects, sections, exhibits, chat",
              ]}
            />
            <SplitCard
              tag="Enterprise · proprietary"
              title="What pays for the hosted service"
              items={[
                "Managed Anthropic billing (per-case Stripe checkout)",
                "Referral engine + credits + payouts",
                "Partner law-firm directory + discounted review-and-file intros",
                "Lifecycle + transactional email",
                "Admin console",
                "Analytics wiring",
              ]}
              muted
            />
          </div>

          <p className="mt-10 text-sm leading-relaxed text-ink/60">
            The boundary is enforced by CI. Delete{" "}
            <code className="border border-ink/15 bg-paper px-1.5 py-0.5 font-mono text-[12px] text-crimson">
              /ee
            </code>{" "}
            and the app still builds and still drafts petitions — it just doesn't send emails or
            charge cards.
          </p>
        </div>
      </section>

      {/* Self-host quickstart */}
      <section className="border-b border-ink/10 bg-paper py-20 md:py-24">
        <div className="mx-auto max-w-[1100px] px-6 md:px-10">
          <div className="grid gap-14 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
            <div>
              <SectionTag color="navy">Self-host</SectionTag>
              <h2 className="mt-4 font-serif text-3xl leading-[1.05] text-ink sm:text-4xl md:text-5xl">
                Your own copy in{" "}
                <span className="italic text-crimson">ten minutes.</span>
              </h2>
              <p className="mt-5 text-[15px] leading-relaxed text-ink/70 md:text-lg">
                Supabase for storage. Bun for the dev server. Your own Anthropic key. That's the whole
                stack.
              </p>
              <ul className="mt-8 space-y-4 text-[15px] text-ink/80">
                <li className="flex items-start gap-3">
                  <Server className="mt-0.5 h-5 w-5 shrink-0 text-crimson" strokeWidth={1.5} />
                  <span>Deploy anywhere that runs a Cloudflare Worker or Node process.</span>
                </li>
                <li className="flex items-start gap-3">
                  <GitBranch className="mt-0.5 h-5 w-5 shrink-0 text-crimson" strokeWidth={1.5} />
                  <span>Two-way sync with GitHub — edit locally, ship from Actions, or both.</span>
                </li>
                <li className="flex items-start gap-3">
                  <Scale className="mt-0.5 h-5 w-5 shrink-0 text-crimson" strokeWidth={1.5} />
                  <span>BUSL 1.1 converts to Apache 2.0 after four years. No lock-in.</span>
                </li>
              </ul>
            </div>

            <div className="border border-ink/15 bg-ink/[0.02] p-6 font-mono text-[13px] leading-relaxed text-ink/80 shadow-plate md:p-8">
              <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-ink/50">
                <span className="h-2 w-2 rounded-full bg-crimson" />
                Terminal
              </div>
              <pre className="whitespace-pre-wrap break-words">
                <span className="text-ink/40"># clone</span>
                {"\n"}git clone {GITHUB_URL}.git
                {"\n"}cd visaworker
                {"\n\n"}<span className="text-ink/40"># install</span>
                {"\n"}bun install
                {"\n\n"}<span className="text-ink/40"># wire Supabase (local or hosted)</span>
                {"\n"}supabase link --project-ref $YOUR_REF
                {"\n"}supabase db push
                {"\n\n"}<span className="text-ink/40"># drop your Anthropic key in .env</span>
                {"\n"}<span className="text-crimson">BYOK_ENCRYPTION_KEY</span>=$(openssl rand -hex 32)
                {"\n\n"}<span className="text-ink/40"># go</span>
                {"\n"}bun run dev
              </pre>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-3">
            <Button
              asChild
              variant="outline"
              className="rounded-none border-2 border-ink/20 bg-transparent px-5 py-5 text-[11px] font-bold uppercase tracking-[0.2em] text-ink shadow-none hover:border-ink hover:bg-transparent hover:text-ink"
            >
              <a
                href={`${GITHUB_URL}/blob/main/docs/self-host.md`}
                target="_blank"
                rel="noreferrer"
              >
                Self-host guide
                <ArrowUpRight className="ml-2 h-3.5 w-3.5" />
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-none border-2 border-ink/20 bg-transparent px-5 py-5 text-[11px] font-bold uppercase tracking-[0.2em] text-ink shadow-none hover:border-ink hover:bg-transparent hover:text-ink"
            >
              <a href={`${GITHUB_URL}/blob/main/docs/byok.md`} target="_blank" rel="noreferrer">
                BYOK setup
                <ArrowUpRight className="ml-2 h-3.5 w-3.5" />
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-none border-2 border-ink/20 bg-transparent px-5 py-5 text-[11px] font-bold uppercase tracking-[0.2em] text-ink shadow-none hover:border-ink hover:bg-transparent hover:text-ink"
            >
              <a
                href={`${GITHUB_URL}/blob/main/docs/architecture.md`}
                target="_blank"
                rel="noreferrer"
              >
                Architecture
                <ArrowUpRight className="ml-2 h-3.5 w-3.5" />
              </a>
            </Button>
          </div>
        </div>
      </section>

      {/* Instruct your coding agent */}
      <section className="relative overflow-hidden border-b border-ink/10 bg-navy py-20 text-paper md:py-24">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-crimson via-paper to-crimson" />
        <div className="mx-auto max-w-[1100px] px-6 md:px-10">
          <div className="grid gap-14 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
            <div>
              <SectionTag color="gold" onDark>
                Skip the reading
              </SectionTag>
              <h2 className="mt-5 font-serif text-3xl leading-[1.05] sm:text-4xl md:text-5xl">
                Let your coding agent{" "}
                <span className="italic text-gold">do the setup.</span>
              </h2>
              <p className="mt-5 text-[15px] leading-relaxed text-paper/70 md:text-lg">
                Paste this into Cursor, Claude Code, Codex, or any shell-capable agent. It installs,
                wires Supabase, asks for your keys, and boots the dev server.
              </p>

              <div className="mt-8">
                <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-paper/40">
                  Works with
                </div>
                <ul className="mt-4 flex flex-wrap items-center gap-2">
                  {AGENTS.map((a) => (
                    <li key={a.name}>
                      <a
                        href={a.href(AGENT_PROMPT)}
                        target="_blank"
                        rel="noreferrer"
                        title={a.note ? `Open in ${a.name} — ${a.note}` : `Open in ${a.name} with the prompt`}
                        className="group inline-flex items-center gap-2 border border-paper/15 bg-paper/[0.04] px-3 py-2 transition-colors hover:border-crimson hover:bg-paper/[0.08]"
                      >
                        <img
                          src={`https://www.google.com/s2/favicons?domain=${a.domain}&sz=64`}
                          alt=""
                          aria-hidden
                          className="h-4 w-4"
                          loading="lazy"
                        />
                        <span className="text-[12px] font-medium text-paper/85 group-hover:text-paper">{a.name}</span>
                        <ArrowUpRight className="h-3 w-3 text-paper/40 group-hover:text-crimson" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <ul className="mt-8 space-y-3 text-[14px] text-paper/70">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" strokeWidth={3} />
                  <span>Stops for your API key — nothing is auto-committed.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" strokeWidth={3} />
                  <span>Leaves you with a running dev server, ready to draft.</span>
                </li>
              </ul>
            </div>

            <AgentPromptCard />
          </div>
        </div>
      </section>

      {/* Hosted vs self-hosted */}
      <section className="border-b border-ink/10 bg-parchment py-20 md:py-24">
        <div className="mx-auto max-w-[1100px] px-6 md:px-10">
          <div className="max-w-[720px]">
            <SectionTag color="crimson">Two ways to use it</SectionTag>
            <h2 className="mt-4 font-serif text-3xl leading-[1.05] text-ink sm:text-4xl md:text-5xl">
              Run it yourself, <span className="italic text-crimson">or let us.</span>
            </h2>
            <p className="mt-5 text-[15px] leading-relaxed text-ink/70 md:text-lg">
              Same codebase either way. The hosted version funds the open one.
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-2">
            <PlanCard
              tag="Self-hosted · free"
              title="You run it"
              price="$0 + your Anthropic bill"
              body="Everything in the open repo. Your infra, your key, your data. Community support."
              items={[
                "Full drafting workspace",
                "Bring your own Anthropic API key",
                "All prompts and templates included",
                "No telemetry, no lifecycle email",
                "Community support via GitHub Issues",
              ]}
              cta={{ label: "Clone on GitHub", href: GITHUB_URL, external: true }}
            />
            <PlanCard
              tag="Hosted · $249 / case"
              title="We run it"
              price="Flat, per petition"
              body="Managed billing, human support, and a free strategy call before you start."
              items={[
                "No key, no infra, no setup",
                "Free strategy call to pick your route",
                "Human support during your filing",
                "Partner attorney review at a discounted rate",
                "Same open codebase underneath",
              ]}
              cta={{ label: "Start a case", href: "/", external: false }}
              highlight
            />
          </div>
        </div>
      </section>

      {/* Trust / security */}
      <section className="border-b border-ink/10 bg-paper py-20 md:py-24">
        <div className="mx-auto max-w-[900px] px-6 text-center md:px-10">
          <div className="flex justify-center">
            <SectionTag color="navy">Data &amp; security</SectionTag>
          </div>
          <h2 className="mt-5 font-serif text-3xl leading-[1.05] text-ink sm:text-4xl md:text-5xl">
            Your case belongs <span className="italic text-crimson">to you.</span>
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-ink/70 md:text-lg">
            Self-hosted, your prompts hit Anthropic directly with your key — nothing routes through
            us. Hosted, BYOK keys are encrypted at rest with AES-256-GCM before they touch the
            database, and the source is public so you can verify it.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button
              asChild
              variant="outline"
              className="rounded-none border-2 border-ink/20 bg-transparent px-5 py-5 text-[11px] font-bold uppercase tracking-[0.2em] text-ink shadow-none hover:border-ink hover:bg-transparent hover:text-ink"
            >
              <Link to="/privacy">Privacy policy</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-none border-2 border-ink/20 bg-transparent px-5 py-5 text-[11px] font-bold uppercase tracking-[0.2em] text-ink shadow-none hover:border-ink hover:bg-transparent hover:text-ink"
            >
              <a href={`${GITHUB_URL}/blob/main/SECURITY.md`} target="_blank" rel="noreferrer">
                Security policy
                <ArrowUpRight className="ml-2 h-3.5 w-3.5" />
              </a>
            </Button>
          </div>
        </div>
      </section>

      <SiteFooter
        links={[
          { label: "Home", to: "/" },
          { label: "GitHub", href: GITHUB_URL, external: true },
          { label: "Terms", to: "/terms" },
          { label: "Privacy", to: "/privacy" },
        ]}
      />
    </div>
  );
}

function Pillar({
  icon: Icon,
  title,
  body,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  body: string;
}) {
  return (
    <div className="bg-paper p-8 md:p-10">
      <Icon className="h-6 w-6 text-crimson" strokeWidth={1.5} />
      <h3 className="mt-5 font-serif text-xl leading-tight text-ink md:text-2xl">{title}</h3>
      <p className="mt-3 text-[14px] leading-relaxed text-ink/70">{body}</p>
    </div>
  );
}

function SplitCard({
  tag,
  title,
  items,
  muted,
}: {
  tag: string;
  title: string;
  items: string[];
  muted?: boolean;
}) {
  return (
    <div
      className={`border p-8 shadow-plate md:p-10 ${
        muted ? "border-ink/15 bg-paper" : "border-crimson bg-paper"
      }`}
    >
      <div
        className={`inline-block text-[10px] font-bold uppercase tracking-[0.24em] ${
          muted ? "text-navy" : "text-crimson"
        }`}
      >
        {tag}
      </div>
      <h3 className="mt-3 font-serif text-2xl leading-tight text-ink md:text-3xl">{title}</h3>
      <ul className="mt-6 space-y-3">
        {items.map((it) => (
          <li key={it} className="flex items-start gap-2 text-sm text-ink/80">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-crimson" strokeWidth={3} />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PlanCard({
  tag,
  title,
  price,
  body,
  items,
  cta,
  highlight,
}: {
  tag: string;
  title: string;
  price: string;
  body: string;
  items: string[];
  cta: { label: string; href: string; external: boolean };
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex flex-col border p-8 shadow-plate md:p-10 ${
        highlight ? "border-crimson bg-paper" : "border-ink/15 bg-paper"
      }`}
    >
      <div
        className={`inline-block text-[10px] font-bold uppercase tracking-[0.24em] ${
          highlight ? "text-crimson" : "text-navy"
        }`}
      >
        {tag}
      </div>
      <h3 className="mt-3 font-serif text-2xl leading-tight text-ink md:text-3xl">{title}</h3>
      <p className="mt-4 font-serif text-2xl text-crimson">{price}</p>
      <p className="mt-4 text-[15px] leading-relaxed text-ink/70">{body}</p>
      <ul className="mt-6 space-y-3">
        {items.map((it) => (
          <li key={it} className="flex items-start gap-2 text-sm text-ink/80">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-crimson" strokeWidth={3} />
            <span>{it}</span>
          </li>
        ))}
      </ul>
      <div className="mt-8">
        <Button
          asChild
          className={
            highlight
              ? "w-full rounded-none border-b-2 border-crimson-deep bg-crimson px-5 py-5 text-[11px] font-bold uppercase tracking-[0.2em] text-paper shadow-none hover:-translate-y-px hover:bg-crimson-deep"
              : "w-full rounded-none border-2 border-ink/20 bg-transparent px-5 py-5 text-[11px] font-bold uppercase tracking-[0.2em] text-ink shadow-none hover:border-ink hover:bg-transparent"
          }
          variant={highlight ? "default" : "outline"}
        >
          {cta.external ? (
            <a href={cta.href} target="_blank" rel="noreferrer">
              {cta.label}
              <ArrowUpRight className="ml-2 h-3.5 w-3.5" />
            </a>
          ) : (
            <Link to={cta.href}>{cta.label}</Link>
          )}
        </Button>
      </div>
    </div>
  );
}

const AGENTS: { name: string; domain: string; href: (prompt: string) => string; note?: string }[] = [
  {
    name: "Claude",
    domain: "claude.com",
    href: (p) => `https://claude.ai/new?q=${encodeURIComponent(p)}`,
  },
  {
    name: "ChatGPT",
    domain: "openai.com",
    href: (p) => `https://chatgpt.com/?q=${encodeURIComponent(p)}`,
  },
  {
    name: "Cursor",
    domain: "cursor.com",
    href: (p) => `cursor://anysphere.cursor-deeplink/prompt?text=${encodeURIComponent(p)}`,
    note: "Opens the Cursor desktop app",
  },
  {
    name: "Windsurf",
    domain: "windsurf.com",
    href: () => "https://windsurf.com/",
  },
  {
    name: "Zed",
    domain: "zed.dev",
    href: () => "https://zed.dev/",
  },
];


const AGENT_PROMPT = `Self-host VisaWorker for me. It's a TanStack Start app on Cloudflare Workers, Supabase for data, BYOK Anthropic key.

1. Clone https://github.com/Job-Protocol/visaworker and cd into it.
2. Run \`bun install\` (or \`npm install\` if bun is missing).
3. Create .env from .env.example. Ask me for:
   - Supabase URL, publishable key, service-role key, and project ref
   - Anthropic API key
   Then generate BYOK_ENCRYPTION_KEY with \`openssl rand -hex 32\` and write it to .env.
4. Run \`supabase link --project-ref <ref>\` and \`supabase db push\`. Show the migration list first.
5. Run \`bun run dev\` and report the preview URL.

Rules:
- Never commit secrets. Confirm .env is in .gitignore before any git add.
- /ee is proprietary and stubbed in the open build. \`ee_required\` errors are expected; note and continue.
- Ask before installing anything outside the lockfile.`;


function AgentPromptCard() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(AGENT_PROMPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard denied — select-all fallback would go here.
    }
  }

  return (
    <div className="border border-paper/15 bg-paper/[0.03] shadow-plate">
      <div className="flex items-center justify-between gap-3 border-b border-paper/10 px-5 py-3">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-paper/50">
          <Terminal className="h-3.5 w-3.5" />
          Agent prompt
        </div>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy prompt"
          className="inline-flex items-center gap-2 rounded-none border border-paper/20 bg-transparent px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-paper transition-colors hover:border-crimson hover:text-crimson"
        >
          {copied ? (
            <>
              <ClipboardCheck className="h-3.5 w-3.5" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap break-words px-5 py-5 font-mono text-[12.5px] leading-relaxed text-paper/85">
        {AGENT_PROMPT}
      </pre>
      <div className="border-t border-paper/10 px-5 py-3 text-[11px] text-paper/50">
        Paste into Cursor, Claude Code, Codex, Windsurf, or your terminal-based agent of choice.
      </div>
    </div>
  );
}
