import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import ContourField from "@/components/art/ContourField";
import { repo } from "@/lib/server/repo";
import { User, Calendar, Clock } from "lucide-react";
import Link from "next/link";
import ShareButtons from "../components/ShareButtons"; // We'll create this client component
import { BlogPostRecord, findSeededBlogPostBySlug } from "@/lib/blog-content";

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getPost(slug: string): Promise<BlogPostRecord | null> {
  try {
    const seededPost = findSeededBlogPostBySlug(slug);
    if (seededPost) {
      return seededPost;
    }

    const [data] = await repo.list<Record<string, any>>("blogs", [{ field: "slug", op: "==", value: slug }]);

    if (data) {
      return {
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
      };
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching post:", error);
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "Article not found" };
  return {
    title: post.title,
    description: post.excerpt.replace(/<[^>]+>/g, " ").trim(),
    openGraph: post.coverImage ? { images: [post.coverImage] } : undefined,
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPost(slug);

  if (!post) notFound();

  return (
    <article className="min-h-screen bg-paper text-ink">
      <header className="on-ink relative isolate overflow-hidden bg-ink text-paper">
        <ContourField seed={37} rings={12} peaks={2} stroke="#7e93bd" className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.2]" />
        <div className="container-x max-w-5xl pb-14 pt-[calc(var(--header-h)+clamp(40px,6vw,88px))]">
          <Link href="/blog" className="eyebrow inline-flex items-center gap-3 text-paper/60 hover:text-white">← The Journal</Link>
          <p className="eyebrow eyebrow-rule mb-5 mt-10 text-brass-light">{post.category}</p>
          <h1 className="display text-[clamp(2.2rem,5vw,4.4rem)] text-paper">{post.title}</h1>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] uppercase tracking-[0.14em] text-paper/60">
            <span className="flex items-center"><User size={14} className="mr-2" /> {post.author}</span>
            <span className="flex items-center"><Calendar size={14} className="mr-2" /> {post.date}</span>
            <span className="flex items-center"><Clock size={14} className="mr-2" /> {post.readingTime} min read</span>
          </div>
        </div>
      </header>

      {post.coverImage && !post.content.includes('class="video"') && (
        <div className="container-x -mt-1 max-w-5xl">
          <figure className="relative aspect-[16/9] overflow-hidden bg-ink shadow-[0_30px_60px_-30px_rgba(10,22,48,0.5)]">
            <Image src={post.coverImage} alt={post.coverAlt ?? ""} fill priority sizes="(min-width: 1024px) 960px, 100vw" className="object-cover" />
          </figure>
        </div>
      )}

      <section className="container-x max-w-[52rem] py-[clamp(48px,7vw,96px)]">
        <div className="blog-content" dangerouslySetInnerHTML={{ __html: post.content }} />
        <div className="mt-14 flex items-center justify-between gap-6 border-t border-rule pt-8">
          <Link href="/blog" className="eyebrow text-brand hover:text-ink">← All articles</Link>
          <ShareButtons title={post.title} />
        </div>
      </section>
    </article>
  );
}
