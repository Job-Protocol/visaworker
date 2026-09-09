import { queryOptions } from "@tanstack/react-query";

import { getPublishedPost, listPublishedPosts } from "./queries";

/** Published post list (blog index). */
export const blogIndexQuery = () =>
  queryOptions({
    queryKey: ["blog", "index"],
    queryFn: () => listPublishedPosts(),
    staleTime: 5 * 60_000,
  });

/** A single published post by slug. */
export const blogPostQuery = (slug: string) =>
  queryOptions({
    queryKey: ["blog", "post", slug],
    queryFn: () => getPublishedPost(slug),
    staleTime: 5 * 60_000,
  });
