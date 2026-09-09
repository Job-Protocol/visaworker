import { useParams } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { blogPostQuery } from "@/lib/blog/queryOptions";
import BlogArticle from "./BlogArticle";
import BlogError from "./BlogError";

export default function BlogPostPage() {
  const { slug } = useParams({ from: "/blog/$slug" });
  const { data: post } = useSuspenseQuery(blogPostQuery(slug));

  if (!post) return <BlogError />;
  return <BlogArticle post={post} />;
}
