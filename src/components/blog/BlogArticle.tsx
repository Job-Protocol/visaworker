import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { sanitizeArticleHtml } from "@/lib/blog/sanitize";
import { parseResearchSources, type BlogPost } from "@/lib/blog/types";

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

interface BlogArticleProps {
  post: BlogPost;
  /** Renders the article exactly as readers will see it, with a staff-only banner. */
  previewNotice?: React.ReactNode;
}

/** Presentational article view shared by the public route and the admin preview. */
export default function BlogArticle({ post, previewNotice }: BlogArticleProps) {
  const sanitizedBody = useMemo(() => sanitizeArticleHtml(post.body_html), [post.body_html]);
  const sources = useMemo(() => parseResearchSources(post.research_sources), [post.research_sources]);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="h-1 w-full bg-gradient-to-r from-navy via-paper to-crimson" />
      <SiteHeader current={null} />

      {previewNotice}

      <main className="mx-auto max-w-3xl px-6 pb-24 pt-16 md:px-10 md:pt-20">
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-sm text-ink/60 transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> All articles
        </Link>

        <article className="mt-8">
          <header className="mb-10">
            {post.category && (
              <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.24em] text-crimson">
                {post.category}
              </p>
            )}
            <h1 className="font-serif text-4xl font-normal leading-[1.08] tracking-tight text-ink md:text-5xl">
              {post.title}
            </h1>
            {post.excerpt && (
              <p className="mt-6 text-xl font-light leading-relaxed text-ink/70">{post.excerpt}</p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink/55">
              {post.author_name && <span>By {post.author_name}</span>}
              {post.author_name && <span aria-hidden>·</span>}
              <span>{formatDate(post.published_at)}</span>
              {post.reading_minutes ? (
                <>
                  <span aria-hidden>·</span>
                  <span>{post.reading_minutes} min read</span>
                </>
              ) : null}
            </div>
          </header>

          {post.cover_image_url && (
            <figure className="relative mb-12 aspect-[1.91/1] w-full overflow-hidden rounded-none border border-ink/10 bg-parchment">
              <img
                src={post.cover_image_url}
                alt={post.cover_image_alt ?? ""}
                className="absolute inset-0 h-full w-full object-cover"
                loading="eager"
              />
            </figure>
          )}

          <div
            className="blog-prose max-w-none break-words text-[17px] leading-relaxed text-ink/85 [&_a]:break-words [&_a]:text-crimson [&_a]:underline [&_a]:underline-offset-4 hover:[&_a]:text-crimson-deep [&_blockquote]:border-l-2 [&_blockquote]:border-ink/20 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-ink/70 [&_h2]:mt-10 [&_h2]:mb-4 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:text-ink [&_h3]:mt-8 [&_h3]:mb-3 [&_h3]:font-serif [&_h3]:text-xl [&_h3]:text-ink [&_img]:my-6 [&_img]:w-full [&_img]:rounded-none [&_li]:my-1 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-4 [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-6"
            dangerouslySetInnerHTML={{ __html: sanitizedBody }}
          />

          {post.tags && post.tags.length > 0 && (
            <div className="mt-12 flex flex-wrap gap-2 border-t border-ink/10 pt-8">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-none border border-ink/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/60"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {sources.length > 0 && (
            <div className="mt-10 border-t border-ink/10 pt-8">
              <h2 className="mb-4 text-[11px] font-bold uppercase tracking-[0.22em] text-ink/50">
                Sources
              </h2>
              <ul className="space-y-2 text-sm">
                {sources.map((source) => (
                  <li key={source.url} className="break-words">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="break-all text-crimson underline underline-offset-4 hover:text-crimson-deep"
                    >
                      {source.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
