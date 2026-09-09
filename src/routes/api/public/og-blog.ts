/**
 * /api/public/og-blog — live social share card renderer for blog posts.
 *
 * Composes the article cover photo with the headline into a real 1200x630 PNG
 * (crawlers cannot render HTML). Query params: title, category, image, minutes.
 * Lives under /api/public/* so crawlers are never gated by site auth. Posts
 * saved from the blog studio get a stored PNG instead; this stays as the
 * fallback for anything without one.
 */
import { createFileRoute } from "@tanstack/react-router";

async function renderFromRequest(request: Request): Promise<Response> {
  const q = new URL(request.url).searchParams;
  const { renderOgCard } = await import("@/lib/blog/og-card.server");
  return renderOgCard({
    title: q.get("title"),
    category: q.get("category"),
    imageUrl: q.get("image"),
    minutes: q.get("minutes"),
  });
}

/** Never 500: fall back to the post cover, else the static brand card. */
async function handleCard(request: Request): Promise<Response> {
  try {
    return await renderFromRequest(request);
  } catch {
    const src = new URL(request.url);
    const cover = src.searchParams.get("image");
    const fallback =
      cover && /^https?:\/\//i.test(cover)
        ? cover
        : new URL("/brand/logo.png", src.origin).toString();
    return new Response(null, {
      status: 302,
      headers: { Location: fallback, "Cache-Control": "public, max-age=300" },
    });
  }
}

export const Route = createFileRoute("/api/public/og-blog")({
  server: {
    handlers: {
      GET: ({ request }) => handleCard(request),
    },
  },
});
