import React from "react";
import { repo } from "@/lib/server/repo";
import SearchAndPagination from "./components/SearchAndPagination"; // We'll create this client component
import { BlogPostRecord, mergeBlogPosts } from "@/lib/blog-content";

import PageHero from "@/components/ds/PageHero";
// Render per request so posts published from the admin console appear immediately.
export const dynamic = "force-dynamic";

async function getBlogs(): Promise<BlogPostRecord[]> {
  try {
    const docs = await repo.list<Record<string, any>>("blogs");
    const firestoreBlogs = docs.map((data) => ({
      id: data.id,
      title: data.title,
      content: data.content,
      slug: data.slug,
      author: data.author || "JM Group",
      date: data.date || new Date().toISOString().split("T")[0],
      readingTime: Math.ceil(String(data.content || "").split(" ").length / 200) || 1,
      category: data.category || "Research",
      excerpt:
        data.excerpt ||
        String(data.content || "").replace(/<[^>]+>/g, " ").slice(0, 180).trim(),
    }));

    return mergeBlogPosts(firestoreBlogs);
  } catch (error) {
    console.error("Error fetching blogs:", error);
    return mergeBlogPosts([]);
  }
}

export default async function BlogPage() {
  const blogs = await getBlogs();

  return (
    <div className="min-h-screen bg-teal-50 text-slate-900">
      <PageHero eyebrow="Research & updates" title={<>JM-Qafri <em>Journal</em></>} seed={19} lede={"Current thinking, platform notes, and published research from across the JM-Qafri network."} />

      <section className="px-6 md:px-[var(--pad-x)] py-[var(--section-y)]">
        <SearchAndPagination blogs={blogs} />
      </section>
    </div>
  );
}
