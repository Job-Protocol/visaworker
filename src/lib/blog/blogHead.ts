import type { BlogPost } from "./types";
import { blogOgImageUrl, SITE_URL } from "./ogImage";

export interface BlogPostHeadData {
  title: string;
  description: string;
  canonical: string;
  image: string;
  jsonLd: Record<string, unknown>;
}

type Meta = Record<string, string>[];

function baseMeta(
  title: string,
  description: string,
  image: string,
  canonical: string,
  imageAlt?: string,
): Meta {
  const alt = imageAlt || title;
  return [
    { title },
    { name: "description", content: description },
    { property: "og:site_name", content: "VisaWorker" },
    { property: "og:locale", content: "en_US" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "article" },
    { property: "og:url", content: canonical },
    { property: "og:image", content: image },
    { property: "og:image:secure_url", content: image },
    { property: "og:image:type", content: "image/png" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: alt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
    { name: "twitter:image:alt", content: alt },
  ];
}


function countWords(html: string): number {
  const text = html.replace(/<[^>]*>/g, " ").replace(/&[a-z]+;/gi, " ").trim();
  return text ? text.split(/\s+/).filter(Boolean).length : 0;
}

function breadcrumbJsonLd(trail: { name: string; url: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
      ...trail.map((t, i) => ({
        "@type": "ListItem",
        position: 3 + i,
        name: t.name,
        item: t.url,
      })),
    ],
  };
}

/** Everything the $slug route head() needs, built from the loader's post. */
export function blogPostHeadData(post: BlogPost): BlogPostHeadData {
  const canonical = post.canonical_url || `${SITE_URL}/blog/${post.slug}`;
  const title = `${post.meta_title || post.title} | VisaWorker`;
  const description = post.meta_description || post.excerpt || "";
  const image = blogOgImageUrl({
    title: post.meta_title || post.title,
    category: post.category,
    readingMinutes: post.reading_minutes,
    coverImageUrl: post.cover_image_url,
    ogImageUrl: post.og_image_url,
  });

  return {
    title,
    description,
    canonical,
    image,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BlogPosting",
          headline: post.meta_title || post.title,
          description,
          image,
          datePublished: post.published_at,
          dateModified: post.updated_at,
          wordCount: countWords(post.body_html),
          keywords: (post.tags ?? []).join(", ") || undefined,
          articleSection: post.category || undefined,
          author: { "@type": "Organization", name: post.author_name || "VisaWorker" },
          publisher: {
            "@type": "Organization",
            name: "VisaWorker",
            url: SITE_URL,
            logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/logo.png` },
          },
          mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
          inLanguage: "en",
        },
        breadcrumbJsonLd([{ name: post.meta_title || post.title, url: canonical }]),
      ],
    },
  };
}

/** head() for /blog/$slug. */
export function blogPostHead(data: BlogPostHeadData | null) {
  if (!data) {
    return {
      meta: [
        { title: "Article not found | VisaWorker" },
        { name: "robots", content: "noindex" },
      ],
    };
  }
  return {
    meta: baseMeta(data.title, data.description, data.image, data.canonical),
    links: [{ rel: "canonical", href: data.canonical }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(data.jsonLd) }],
  };
}

/** head() for /blog. */
export function blogIndexHead(posts: BlogPost[]) {
  const title = "EB-1A, O-1 and NIW insights | VisaWorker Blog";
  const description =
    "Practical guides on building an extraordinary-ability petition: evidence strategy, exhibits, recommendation letters and USCIS expectations.";
  const canonical = `${SITE_URL}/blog`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        name: "VisaWorker Blog",
        url: canonical,
        inLanguage: "en",
        blogPost: posts.slice(0, 20).map((p) => ({
          "@type": "BlogPosting",
          headline: p.meta_title || p.title,
          url: `${SITE_URL}/blog/${p.slug}`,
          datePublished: p.published_at,
        })),
      },
      breadcrumbJsonLd([]),
    ],
  };
  const image = blogOgImageUrl({
    title: "EB-1A, O-1 and NIW insights",
    category: "Blog",
  });
  return {
    meta: baseMeta(title, description, image, canonical, "VisaWorker Blog social card").map((m) =>
      m["property"] === "og:type" ? { property: "og:type", content: "website" } : m,
    ),

    links: [{ rel: "canonical", href: canonical }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(jsonLd) }],
  };
}
