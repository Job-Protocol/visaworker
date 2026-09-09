import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { blogIndexQuery } from "@/lib/blog/queryOptions";
import type { BlogPost } from "@/lib/blog/types";

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

/**
 * Latest three articles surfaced on the landing page. Uses a plain useQuery
 * (not suspense) so a slow/failed blog query never breaks the landing page.
 */
export function BlogLandingSection() {
  const { data: posts } = useQuery(blogIndexQuery());
  const latest = (posts ?? []).slice(0, 3);
  if (latest.length === 0) return null;

  return (
    <section id="blog" className="relative z-10 bg-parchment py-24 md:py-32">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10">
        <div className="mb-14 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-crimson">
              From the blog
            </div>
            <h2 className="mt-5 font-serif text-3xl leading-[1.05] text-ink sm:text-4xl md:text-5xl">
              EB-1A, O-1, and NIW <span className="italic text-crimson">insights.</span>
            </h2>
          </div>
          <Link
            to="/blog"
            className="inline-flex shrink-0 items-center gap-2 border-2 border-ink/20 px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-ink transition-all hover:border-ink hover:bg-ink hover:text-paper"
          >
            All articles
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-x-8 gap-y-12 md:grid-cols-3">
          {latest.map((post) => (
            <BlogCard key={post.id} post={post} />
          ))}
        </div>
      </div>
    </section>
  );
}

function BlogCard({ post }: { post: BlogPost }) {
  const imageUrl = post.og_image_url ?? post.cover_image_url;
  return (
    <Link to="/blog/$slug" params={{ slug: post.slug }} className="group block">
      <div className="mb-5 overflow-hidden rounded-none border border-ink/10 bg-paper">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={post.cover_image_alt ?? post.title}
            width={1200}
            height={630}
            className="aspect-[40/21] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
          />

        ) : (
          <div className="aspect-[40/21] w-full" />
        )}
      </div>
      {post.category && (
        <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-crimson">
          {post.category}
        </div>
      )}
      <h3 className="font-serif text-xl leading-snug text-ink transition-colors group-hover:text-crimson">
        {post.title}
      </h3>
      <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-ink/70">{post.excerpt}</p>
      <div className="mt-3 flex items-center gap-2 text-xs text-ink/50">
        <span>{formatDate(post.published_at)}</span>
        {post.reading_minutes ? <span>· {post.reading_minutes} min read</span> : null}
      </div>
    </Link>
  );
}
