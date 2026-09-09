export const SITE_URL = "https://visaworker.ai";

export interface OgCardInput {
  title?: string | null;
  category?: string | null;
  readingMinutes?: number | null;
  coverImageUrl?: string | null;
  ogImageUrl?: string | null;
}

/** Turn a possibly app-relative media URL into an absolute one. */
export function absoluteUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

/**
 * Absolute URL of the social share image for a post. An explicit og image wins;
 * otherwise we render a branded 1200x630 card with the headline over the cover
 * photo via /api/public/og-blog.
 */
export function blogOgImageUrl({
  title,
  category,
  readingMinutes,
  coverImageUrl,
  ogImageUrl,
}: OgCardInput): string {
  if (ogImageUrl) return absoluteUrl(ogImageUrl);

  const params = new URLSearchParams();
  params.set("title", (title || "VisaWorker Blog").trim());
  if (category) params.set("category", category);
  if (coverImageUrl) params.set("image", absoluteUrl(coverImageUrl));
  if (readingMinutes) params.set("minutes", String(readingMinutes));
  return `${SITE_URL}/api/public/og-blog?${params.toString()}`;
}
