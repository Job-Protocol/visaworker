import { createFileRoute } from "@tanstack/react-router";

import BlogPostPage from "@/components/blog/BlogPostPage";
import BlogError from "@/components/blog/BlogError";
import { loadBlogPost } from "@/lib/blog/loadBlogPost";
import { blogPostHead } from "@/lib/blog/blogHead";

export const Route = createFileRoute("/blog/$slug")({
  component: BlogPostPage,
  loader: ({ context, params }) => loadBlogPost(context.queryClient, params.slug),
  head: ({ loaderData }) => blogPostHead(loaderData ?? null),
  errorComponent: BlogError,
  notFoundComponent: BlogError,
});
