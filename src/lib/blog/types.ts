import type { Database } from "@/integrations/supabase/types";

export type BlogPost = Database["public"]["Tables"]["blog_posts"]["Row"];
export type BlogPostInsert = Database["public"]["Tables"]["blog_posts"]["Insert"];
export type BlogPostUpdate = Database["public"]["Tables"]["blog_posts"]["Update"];

export type BlogStatus = "draft" | "published" | "scheduled";

/** One web source the research phase actually read and cited. */
export interface ResearchSource {
  url: string;
  title: string;
  published_at?: string;
  used_for?: string;
}

/** research_sources is stored as jsonb; normalise it for rendering. */
export function parseResearchSources(value: unknown): ResearchSource[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((s): s is Record<string, unknown> => !!s && typeof s === "object")
    .map((s) => ({
      url: String(s["url"] ?? ""),
      title: String(s["title"] ?? s["url"] ?? ""),
      published_at: s["published_at"] ? String(s["published_at"]) : undefined,
      used_for: s["used_for"] ? String(s["used_for"]) : undefined,
    }))
    .filter((s) => !!s.url);
}

export const BLOG_CATEGORIES = [
  "EB-1A",
  "O-1",
  "NIW",
  "Evidence",
  "Process",
  "Immigration news",
  "Guides",
] as const;
