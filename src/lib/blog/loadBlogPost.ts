import type { QueryClient } from "@tanstack/react-query";

import { blogPostQuery } from "./queryOptions";
import { blogPostHeadData, type BlogPostHeadData } from "./blogHead";

/**
 * Route loader for a blog post: primes the Query cache so the article is
 * server-rendered, and returns the head() metadata. Null when the slug
 * is not live.
 */
export async function loadBlogPost(
  queryClient: QueryClient,
  slug: string,
): Promise<BlogPostHeadData | null> {
  const post = await queryClient.ensureQueryData(blogPostQuery(slug));
  if (!post) return null;
  return blogPostHeadData(post);
}
