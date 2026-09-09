/**
 * Turn an article title into a URL-safe slug.
 * Lowercases, strips accents (so "Épître" becomes "epitre"), collapses any run
 * of non-alphanumeric characters to a single hyphen, and trims stray hyphens.
 */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip diacritics
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 80);
}
