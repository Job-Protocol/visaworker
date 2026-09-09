import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Copy, Download } from "lucide-react";

import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/media")({
  head: () => ({
    meta: [
      { title: "Media kit — logos, screenshots & brand assets · visaworker.ai" },
      {
        name: "description",
        content:
          "Download visaworker.ai logos, product screenshots and brand assets for press, partners and reviews. Includes usage notes, boilerplate copy and open-source details.",
      },
      { property: "og:title", content: "Media kit — visaworker.ai brand assets" },
      {
        property: "og:description",
        content:
          "Logos, product screenshots, boilerplate copy and open-source details for press, partners and reviews of visaworker.ai.",
      },
      { property: "og:url", content: "https://visaworker.ai/media" },
      { property: "og:image", content: "https://visaworker.ai/og-image.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "visaworker.ai — the AI drafting agent for your immigration petition." },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://visaworker.ai/og-image.png" },
      { name: "twitter:title", content: "Media kit — visaworker.ai brand assets" },
      {
        name: "twitter:description",
        content:
          "Logos, product screenshots, boilerplate copy and open-source details for press, partners and reviews of visaworker.ai.",
      },
    ],
    links: [{ rel: "canonical", href: "https://visaworker.ai/media" }],
  }),
  component: MediaPage,
});

const GITHUB_URL = "https://github.com/Job-Protocol/visaworker";

const BOILERPLATE = {
  oneLiner:
    "visaworker.ai is the AI drafting agent for O-1A, EB-1A and NIW immigration petitions.",
  short:
    "visaworker.ai turns a founder's, researcher's or engineer's record into a filing-ready petition: real drafted sections, labelled exhibits, recommendation letters and a compiled PDF. Free to start; $249 to unlock a full petition.",
  company:
    "visaworker.ai is a product of Hiringagents, Inc., based in San Francisco, California. It is not a law firm and does not provide legal advice.",
  openSource: `visaworker.ai is open source under the BUSL 1.1 licence. Anyone can self-host the full drafting workspace, bring their own Anthropic key, and read every prompt. The hosted service at visaworker.ai pays the bills and keeps the project sustainable. Source code: ${GITHUB_URL}`,
};


const LOGOS: { label: string; note: string; src: string; dark?: boolean }[] = [
  { label: "Primary logo (SVG)", note: "Vector · light backgrounds", src: "/brand/logo.svg" },
  { label: "Primary logo (PNG)", note: "Raster 1200×1500 · light backgrounds", src: "/brand/logo.png" },
  { label: "Dark logo (SVG)", note: "Vector · dark backgrounds", src: "/brand/logo-dark.svg", dark: true },
  { label: "Dark logo (PNG)", note: "Raster 1200×1500 · dark backgrounds", src: "/brand/logo-dark.png", dark: true },
  { label: "Primary mark (SVG)", note: "Seal only, no wordmark · light backgrounds", src: "/brand/logo-mark.svg" },
  { label: "Primary mark (PNG)", note: "Seal only, 1024×1024 · light backgrounds", src: "/brand/logo-mark.png" },
  { label: "Dark mark (SVG)", note: "Seal only, no wordmark · dark backgrounds", src: "/brand/logo-mark-dark.svg", dark: true },
  { label: "Dark mark (PNG)", note: "Seal only, 1024×1024 · dark backgrounds", src: "/brand/logo-mark-dark.png", dark: true },
];


const SCREENS: { label: string; src: string }[] = [
  { label: "Hero", src: "/product-hunt/brand-assets-01-hero.png" },
  { label: "How it works", src: "/product-hunt/brand-assets-02-how-it-works.png" },
  { label: "Workspace", src: "/product-hunt/brand-assets-03-workspace.png" },
  { label: "Agent vs. attorney", src: "/product-hunt/brand-assets-04-vs-attorney.png" },
  { label: "Features", src: "/product-hunt/brand-assets-05-features.png" },
  { label: "Testimonials", src: "/product-hunt/brand-assets-06-testimonials.png" },
];

const COLORS: { name: string; hex: string }[] = [
  { name: "Ink", hex: "#111C33" },
  { name: "Paper", hex: "#F7F3EA" },
  { name: "Crimson", hex: "#8E2230" },
  { name: "Brass", hex: "#B08A3E" },
];

function MediaPage() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader />

      <main className="mx-auto max-w-[1100px] px-6 py-14 md:px-10 md:py-20">
        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-crimson">Press kit</p>
        <h1 className="mt-3 max-w-3xl font-serif text-4xl leading-tight sm:text-5xl">
          Media assets for visaworker.ai
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink/70">
          Logos, product imagery and boilerplate copy for journalists, partners and reviewers. These
          files may be used to write about visaworker.ai without asking us first — please don&apos;t
          alter, recolour or stretch them. Questions:{" "}
          <a href="mailto:press@visaworker.ai" className="text-crimson underline underline-offset-4">
            press@visaworker.ai
          </a>
          .
        </p>

        <section className="mt-16">
          <h2 className="font-serif text-2xl">Logos</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LOGOS.map((logo) => (
              <a
                key={logo.src}
                href={logo.src}
                download
                className="group border border-ink/10 bg-background p-5 transition-colors hover:border-crimson/50"
              >
                <div
                  className={`flex h-28 items-center justify-center overflow-hidden ${logo.dark ? "bg-ink" : ""}`}
                >
                  <img
                    src={logo.src}
                    alt={`visaworker.ai ${logo.label}`}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>

                <div className="mt-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{logo.label}</p>
                    <p className="mt-0.5 text-xs text-ink/55">{logo.note}</p>
                  </div>
                  <Download className="mt-1 h-4 w-4 shrink-0 text-ink/40 transition-colors group-hover:text-crimson" />
                </div>
              </a>
            ))}
          </div>
        </section>

        <section className="mt-16">
          <h2 className="font-serif text-2xl">Boilerplate</h2>
          <div className="mt-6 divide-y divide-ink/10 border border-ink/10 bg-background">
            <BoilerplateRow label="One-liner" text={BOILERPLATE.oneLiner} />
            <BoilerplateRow label="Short" text={BOILERPLATE.short} />
            <BoilerplateRow label="Company" text={BOILERPLATE.company} />
            <div className="p-6 text-sm leading-relaxed text-ink/75">
              <p className="flex items-start justify-between gap-4">
                <strong className="text-ink">Open source.</strong>
                <CopySnippetButton text={BOILERPLATE.openSource} />
              </p>
              <p className="mt-2">
                {BOILERPLATE.openSource.replace(GITHUB_URL, "")}
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="text-crimson underline underline-offset-4"
                >
                  {GITHUB_URL}
                </a>
                .
              </p>
            </div>
          </div>
        </section>

        <section className="mt-16">
          <h2 className="font-serif text-2xl">Product imagery</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {SCREENS.map((shot) => (
              <a
                key={shot.src}
                href={shot.src}
                download
                className="group border border-ink/10 bg-background transition-colors hover:border-crimson/50"
              >
                <img
                  src={shot.src}
                  alt={`visaworker.ai — ${shot.label}`}
                  loading="lazy"
                  className="w-full object-cover"
                />
                <div className="flex items-center justify-between gap-3 border-t border-ink/10 px-4 py-3">
                  <p className="text-sm font-semibold">{shot.label}</p>
                  <Download className="h-4 w-4 shrink-0 text-ink/40 transition-colors group-hover:text-crimson" />
                </div>
              </a>
            ))}
          </div>
        </section>

        <section className="mt-16">
          <h2 className="font-serif text-2xl">Colours</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-4">
            {COLORS.map((color) => (
              <div key={color.hex} className="border border-ink/10">
                <div className="h-20" style={{ backgroundColor: color.hex }} aria-hidden />
                <div className="px-4 py-3">
                  <p className="text-sm font-semibold">{color.name}</p>
                  <p className="mt-0.5 font-mono text-xs text-ink/55">{color.hex}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

      </main>

      <SiteFooter />
    </div>
  );
}

function BoilerplateRow({ label, text }: { label: string; text: string }) {
  return (
    <div className="p-6 text-sm leading-relaxed text-ink/75">
      <p className="flex items-start justify-between gap-4">
        <strong className="text-ink">{label}.</strong>
        <CopySnippetButton text={text} />
      </p>
      <p className="mt-2">{text}</p>
    </div>
  );
}

function CopySnippetButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore unsupported browsers
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy ${text.slice(0, 20)}... to clipboard`}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-ink/10 bg-background px-2.5 py-1.5 text-xs font-medium text-ink/70 transition-colors hover:border-crimson/50 hover:text-crimson"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}
