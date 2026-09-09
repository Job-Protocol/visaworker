import { createFileRoute } from "@tanstack/react-router";

import BlogIndexPage from "@/components/blog/BlogIndexPage";
import BlogError from "@/components/blog/BlogError";
import { blogIndexQuery } from "@/lib/blog/queryOptions";
import { blogIndexHead } from "@/lib/blog/blogHead";

export const Route = createFileRoute("/blog/")({
  component: BlogIndexPage,
  loader: ({ context }) => context.queryClient.ensureQueryData(blogIndexQuery()),
  head: ({ loaderData }) => blogIndexHead(loaderData ?? []),
  errorComponent: () => <BlogError message="Couldn't load the blog right now." />,
  notFoundComponent: () => <BlogError />,
});
