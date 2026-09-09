import { supabase } from "@/integrations/supabase/client";
import type { BlogPost, BlogPostInsert } from "./types";

/** Columns needed for list/card views (skips the heavy body). */
const LIST_COLUMNS =
  "id, slug, status, featured, title, excerpt, cover_image_url, cover_image_alt, og_image_url, author_name, category, tags, reading_minutes, published_at, updated_at";

/** A post is live when it is published, or scheduled and its moment has passed. */
const LIVE_STATUSES = ["published", "scheduled"];

/**
 * Live posts, featured first then newest first. RLS also hides drafts and
 * future-dated posts, so this is safe from the anon client.
 */
export async function listPublishedPosts(): Promise<BlogPost[]> {
  const { data, error } = await supabase
    .from("blog_posts")
    .select(LIST_COLUMNS)
    .in("status", LIVE_STATUSES)
    .lte("published_at", new Date().toISOString())
    .order("featured", { ascending: false })
    .order("published_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as BlogPost[];
}

/** A single live post by slug (null if not found / not live yet). */
export async function getPublishedPost(slug: string): Promise<BlogPost | null> {
  const { data, error } = await supabase
    .from("blog_posts")
    .select("*")
    .eq("slug", slug)
    .in("status", LIVE_STATUSES)
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  return (data as BlogPost) ?? null;
}

// ---------------------------------------------------------------------------
// Admin (RLS restricts these to site admins)
// ---------------------------------------------------------------------------

/** Every post, any status, newest edits first. */
export async function listAllPosts(): Promise<BlogPost[]> {
  const { data, error } = await supabase
    .from("blog_posts")
    .select(LIST_COLUMNS)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as BlogPost[];
}

export async function getPostById(id: string): Promise<BlogPost | null> {
  const { data, error } = await supabase
    .from("blog_posts")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as BlogPost) ?? null;
}

export async function upsertPost(post: BlogPostInsert): Promise<BlogPost> {
  const { data, error } = await supabase
    .from("blog_posts")
    .upsert(post)
    .select("*")
    .single();
  if (error) throw error;
  return data as BlogPost;
}

export async function deletePost(id: string): Promise<void> {
  const { error } = await supabase.from("blog_posts").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Upload an image to the blog-media bucket and return the app URL that serves
 * it. The bucket is private (public buckets are disabled for this workspace),
 * so reads go through /api/public/blog-media/<path>.
 */
export async function uploadBlogImage(file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  const rand = Math.round(Math.random() * 1e9).toString(36);
  const path = `${rand}-${slugifyFilename(file.name)}.${ext}`;
  const { error } = await supabase.storage.from("blog-media").upload(path, file, {
    cacheControl: "31536000",
    upsert: false,
    ...(file.type ? { contentType: file.type } : {}),
  });
  if (error) throw error;
  return blogMediaUrl(path);
}

/** Public URL for an object inside the private blog-media bucket. */
export function blogMediaUrl(path: string): string {
  return `/api/public/blog-media/${path.replace(/^\/+/, "")}`;
}

function slugifyFilename(name: string): string {
  return name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/** Patch an existing post (admin only, RLS enforced). */
export async function updatePost(
  id: string,
  patch: Partial<BlogPostInsert>,
): Promise<BlogPost> {
  const { data, error } = await supabase
    .from("blog_posts")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as BlogPost;
}
