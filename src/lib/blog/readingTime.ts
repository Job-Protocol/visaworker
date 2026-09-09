/**
 * Estimate reading time in whole minutes from an HTML body.
 * Strips tags, counts words, and divides by an average adult reading speed
 * (~220 wpm). Always returns at least 1 for any non-empty text.
 */
export function readingTime(html: string, wordsPerMinute = 220): number {
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .trim();
  if (!text) return 0;
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / wordsPerMinute));
}
