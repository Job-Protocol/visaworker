/**
 * Isomorphic sanitizer for admin-authored article HTML.
 *
 * DOMPurify needs a DOM, so it cannot run during SSR. Using DOMPurify on the
 * client and something else on the server would also produce hydration
 * mismatches inside dangerouslySetInnerHTML. So we use one deterministic,
 * conservative pass on both sides: drop executable elements, event handlers,
 * and javascript:/data: URLs.
 */
const DANGEROUS_TAGS = ["script", "style", "iframe", "object", "embed", "form", "link", "meta", "base"];

export function sanitizeArticleHtml(html: string): string {
  if (!html) return "";
  let out = html;

  for (const tag of DANGEROUS_TAGS) {
    out = out.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}\\s*>`, "gi"), "");
    out = out.replace(new RegExp(`<\\/?${tag}\\b[^>]*>`, "gi"), "");
  }

  // Inline event handlers: on*="..." / on*='...' / on*=value
  out = out.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  // Executable / data URLs in href, src, srcset, xlink:href
  out = out.replace(
    /\s(href|src|srcset|xlink:href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (match, attr: string, dq?: string, sq?: string, bare?: string) => {
      const value = (dq ?? sq ?? bare ?? "").trim();
      if (/^(?:javascript|vbscript):/i.test(value)) return "";
      if (/^data:/i.test(value) && !/^data:image\/(png|jpe?g|gif|webp|avif);/i.test(value)) return "";
      return match;
    },
  );

  return out;
}
