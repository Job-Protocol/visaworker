import { Link } from "@tanstack/react-router";

import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

/** Friendly not-found/error state for the public blog surface. */
export default function BlogError({ message }: { message?: string; [key: string]: unknown } = {}) {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="h-1 w-full bg-gradient-to-r from-navy via-paper to-crimson" />
      <SiteHeader current={null} />
      <main className="mx-auto max-w-2xl px-6 py-24 text-center md:px-10">
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink">
          Article not found
        </h1>
        <p className="mt-4 text-ink/70">
          {message ?? "That article isn't available anymore, or the link is wrong."}
        </p>
        <Link
          to="/blog"
          className="mt-8 inline-block text-sm font-semibold text-crimson underline underline-offset-4 hover:text-crimson-deep"
        >
          ← Back to all articles
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
