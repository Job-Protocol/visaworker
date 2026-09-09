import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { blogIndexQuery } from "@/lib/blog/queryOptions";
import type { BlogPost } from "@/lib/blog/types";

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export default function BlogIndexPage() {
  const { data: posts } = useSuspenseQuery(blogIndexQuery());
  const [featured, ...rest] = posts ?? [];

  return (
    <div className="relative min-h-screen bg-paper text-ink">
      <div className="h-1 w-full bg-gradient-to-r from-navy via-paper to-crimson" />
      <SiteHeader current={null} />

      <main className="mx-auto max-w-6xl px-6 pb-24 pt-16 md:px-10 md:pt-24">
        <header className="max-w-3xl">
          <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.24em] text-crimson">
            VisaWorker Blog
          </p>
          <h1 className="font-serif text-4xl font-normal leading-[1.05] tracking-tight text-ink md:text-6xl">
            EB-1A, O-1, and NIW insights
          </h1>
          <p className="mt-6 max-w-xl text-lg font-light leading-relaxed text-ink/70">
            Practical guides on building an extraordinary-ability petition — evidence strategy,
            exhibits, and what USCIS actually expects.
          </p>
        </header>

        {!posts || posts.length === 0 ? (
          <div className="py-24 text-center text-ink/60">
            No articles are published yet — check back soon.
          </div>
        ) : (
          <div className="mt-16 md:mt-20">
            {featured && <FeaturedCard post={featured} />}
            {rest.length > 0 && (
              <div className="mt-16 grid gap-x-8 gap-y-14 border-t border-ink/10 pt-16 md:grid-cols-2 lg:grid-cols-3">
                {rest.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}

function FeaturedCard({ post }: { post: BlogPost }) {
  return (
    <Link
      to="/blog/$slug"
      params={{ slug: post.slug }}
      className="group grid gap-8 md:grid-cols-2 md:items-center"
    >
      <div className="overflow-hidden rounded-none border border-ink/10 bg-parchment">
        {post.cover_image_url ? (
          <img
            src={post.cover_image_url}
            alt={post.cover_image_alt ?? ""}
            className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            loading="eager"
          />
        ) : (
          <div className="aspect-[16/10] w-full" />
        )}
      </div>
      <div>
        {post.category && (
          <div className="mb-3 text-[11px] font-bold uppercase tracking-[0.22em] text-crimson">
            {post.category}
          </div>
        )}
        <h2 className="font-serif text-3xl font-normal leading-tight tracking-tight text-ink transition-colors group-hover:text-crimson md:text-4xl">
          {post.title}
        </h2>
        <p className="mt-4 line-clamp-3 text-base font-light leading-relaxed text-ink/70">
          {post.excerpt}
        </p>
        <div className="mt-5 flex items-center gap-3 text-xs text-ink/55">
          <span>{formatDate(post.published_at)}</span>
          {post.reading_minutes ? <span>· {post.reading_minutes} min read</span> : null}
        </div>
      </div>
    </Link>
  );
}

function PostCard({ post }: { post: BlogPost }) {
  return (
    <Link to="/blog/$slug" params={{ slug: post.slug }} className="group block">
      <div className="mb-5 overflow-hidden rounded-none border border-ink/10 bg-parchment">
        {post.cover_image_url ? (
          <img
            src={post.cover_image_url}
            alt={post.cover_image_alt ?? ""}
            className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="aspect-[16/10] w-full" />
        )}
      </div>
      {post.category && (
        <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.22em] text-crimson">
          {post.category}
        </div>
      )}
      <h3 className="font-serif text-2xl font-normal leading-snug tracking-tight text-ink transition-colors group-hover:text-crimson">
        {post.title}
      </h3>
      <p className="mt-2.5 line-clamp-2 text-sm font-light leading-relaxed text-ink/70">
        {post.excerpt}
      </p>
      <div className="mt-4 flex items-center gap-2 text-xs text-ink/55">
        <span>{formatDate(post.published_at)}</span>
        {post.reading_minutes ? <span>· {post.reading_minutes} min read</span> : null}
      </div>
    </Link>
  );
}
