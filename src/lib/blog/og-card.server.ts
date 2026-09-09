/**
 * Branded 1200x630 social share card renderer for blog posts.
 *
 * Server-only: rendering needs the edge runtime's wasm. Used both by the
 * /api/public/og-blog route (live rendering for crawlers) and by the blog
 * studio, which renders once and stores the PNG on the post.
 */

const SERIF_URL =
  "https://raw.githubusercontent.com/google/fonts/main/ofl/instrumentserif/InstrumentSerif-Regular.ttf";

let serifCache: ArrayBuffer | null = null;

async function loadSerif(): Promise<ArrayBuffer | null> {
  if (serifCache) return serifCache;
  try {
    const res = await fetch(SERIF_URL);
    if (!res.ok) return null;
    serifCache = await res.arrayBuffer();
    return serifCache;
  } catch {
    return null;
  }
}

/** Tiny hyperscript: satori only reads `type` and `props`. */
interface SatoriNode {
  type: string;
  props: Record<string, unknown>;
}

function h(type: string, props: Record<string, unknown>, ...children: unknown[]): SatoriNode {
  return {
    type,
    props: { ...props, children: children.length <= 1 ? children[0] : children },
  };
}

function clamp(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

const INK = "#0a2540";
const CREAM = "#f5efe0";
const CRIMSON = "#b22234";
const BRASS = "#c9a34a";

/**
 * satori's own image fetching is unreliable in the edge runtime, so we fetch the
 * cover here and inline it as a data URL. Failure just drops the photo layer.
 */
async function inlineImage(src: string): Promise<string | null> {
  if (!/^https?:\/\//i.test(src)) return null;
  try {
    const res = await fetch(src, { headers: { accept: "image/*" } });
    if (!res.ok) return null;
    const type = (res.headers.get("content-type") || "").split(";")[0]?.trim();
    if (!type || !/^image\/(png|jpeg|jpg|webp|gif)$/i.test(type)) return null;
    const buf = new Uint8Array(await res.arrayBuffer());
    if (!buf.byteLength || buf.byteLength > 4_000_000) return null;
    let binary = "";
    for (let i = 0; i < buf.length; i += 8192) {
      binary += String.fromCharCode(...buf.subarray(i, i + 8192));
    }
    return `data:${type};base64,${btoa(binary)}`;
  } catch {
    return null;
  }
}

export interface OgCardParams {
  title?: string | null;
  category?: string | null;
  /** Absolute URL of the cover photo, used as a tinted background. */
  imageUrl?: string | null;
  minutes?: string | number | null;
}

/** Render the card. Throws when the runtime cannot rasterise. */
export async function renderOgCard(params: OgCardParams): Promise<Response> {
  const title = clamp((params.title || "VisaWorker Blog").trim(), 110);
  const category = (params.category || "").trim().toUpperCase();
  const image = await inlineImage(params.imageUrl || "");
  const minutes = params.minutes ? String(params.minutes) : "";

  const titleSize = title.length > 78 ? 58 : title.length > 52 ? 68 : 80;

  const layers: unknown[] = [];

  if (image) {
    layers.push(
      h("img", {
        src: image,
        width: 1200,
        height: 630,
        style: {
          position: "absolute",
          top: 0,
          left: 0,
          width: "1200px",
          height: "630px",
          objectFit: "cover",
          objectPosition: "center",
        },
      }),
    );

    layers.push(
      h("div", {
        style: {
          position: "absolute",
          top: 0,
          left: 0,
          width: "1200px",
          height: "630px",
          backgroundImage:
            "linear-gradient(180deg, rgba(10,37,64,0.25) 0%, rgba(10,37,64,0.68) 46%, rgba(10,37,64,0.95) 100%)",
        },
      }),
    );
  }

  const meta: unknown[] = [];
  if (category) {
    meta.push(
      h(
        "div",
        {
          style: {
            display: "flex",
            fontSize: 22,
            letterSpacing: "0.24em",
            color: BRASS,
          },
        },
        category,
      ),
    );
  }

  // The real brand mark: navy/gold seal ring with a crimson star, same as the
  // site header. Cream ring so it reads on the dark card.
  const seal = h(
    "svg",
    { width: 44, height: 44, viewBox: "0 0 40 40", fill: "none" },
    h("circle", { cx: 20, cy: 20, r: 18.5, stroke: CREAM, strokeWidth: 1.2 }),
    h("circle", { cx: 20, cy: 20, r: 14.5, stroke: BRASS, strokeWidth: 0.6 }),
    h("path", {
      d: "M20 8l2.5 5.2 5.7.6-4.2 3.9 1.2 5.6L20 20.5 14.8 23.3l1.2-5.6L11.8 13.8l5.7-.6L20 8z",
      fill: CRIMSON,
    }),
  );

  const footer: unknown[] = [
    h(
      "div",
      { style: { display: "flex", alignItems: "center", gap: "12px" } },
      seal,
      h(
        "div",
        {
          style: {
            display: "flex",
            fontFamily: "Instrument Serif",
            fontSize: 32,
            color: CREAM,
            letterSpacing: "-0.01em",
          },
        },
        "visaworker",
      ),
      h(
        "div",
        {
          style: {
            display: "flex",
            fontFamily: "Instrument Serif",
            fontStyle: "italic",
            fontSize: 32,
            color: CRIMSON,
            letterSpacing: "-0.01em",
          },
        },
        ".ai",
      ),
      h(
        "div",
        {
          style: {
            display: "flex",
            fontSize: 20,
            letterSpacing: "0.16em",
            color: "rgba(245,239,224,0.55)",
            marginLeft: "18px",
          },
        },
        "IMMIGRATION DRAFTING AGENT",
      ),
    ),
  ];
  if (minutes) {
    footer.push(
      h(
        "div",
        { style: { display: "flex", fontSize: 24, color: "rgba(245,239,224,0.6)" } },
        `${minutes} min read`,
      ),
    );
  }

  const content = h(
    "div",
    {
      style: {
        position: "relative",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        width: "1200px",
        height: "630px",
        padding: "64px",
      },
    },
    h(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "20px" } },
      ...meta,
      h(
        "div",
        {
          style: {
            display: "flex",
            fontFamily: "Instrument Serif",
            fontSize: titleSize,
            lineHeight: 1.08,
            letterSpacing: "-0.02em",
            color: CREAM,
            maxWidth: "1000px",
          },
        },
        title,
      ),
    ),
    h(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: "44px",
          paddingTop: "26px",
          borderTop: `1px solid ${BRASS}`,
        },
      },
      ...footer,
    ),
  );

  const rootStyle: Record<string, unknown> = {
    position: "relative",
    display: "flex",
    width: "1200px",
    height: "630px",
    backgroundColor: INK,
  };
  if (!image) {
    rootStyle["backgroundImage"] =
      "linear-gradient(135deg, #0a2540 0%, #123054 55%, #1a3a63 100%)";
  }

  const root = h("div", { style: rootStyle }, ...layers, content);

  // The headline serif is a nicety: when the font host is unreachable we still
  // render the card with the bundled fallback face rather than giving up.
  const serif = await loadSerif();

  const { ImageResponse } = await import("@vercel/og");
  return new ImageResponse(root as unknown as React.ReactElement, {
    width: 1200,
    height: 630,
    ...(serif
      ? {
          fonts: [
            {
              name: "Instrument Serif",
              data: serif,
              weight: 400 as const,
              style: "normal" as const,
            },
          ],
        }
      : {}),
    headers: {
      "Cache-Control":
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
