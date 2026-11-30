"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/ds/Button";
import type { BlogPostRecord } from "@/lib/blog-content";

const PER_PAGE = 6;
const stripHtml = (html: string) => html.replace(/<[^>]+>/g, " ");

export default function SearchAndPagination({ blogs }: { blogs: BlogPostRecord[] }) {
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase();
    if (!needle) return blogs;
    return blogs.filter((b) => b.title.toLowerCase().includes(needle) || stripHtml(b.content).toLowerCase().includes(needle));
  }, [blogs, term]);

  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  return (
    <>
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
        <div className="w-full max-w-md">
          <label htmlFor="blog-search" className="eyebrow mb-3 block text-slate-500">Search the journal</label>
          <input
            id="blog-search"
            type="search"
            placeholder="Search titles and text…"
            value={term}
            onChange={(e) => { setTerm(e.target.value); setPage(1); }}
            className="w-full border-0 border-b border-slate-300 bg-transparent py-3 text-[15px] outline-none transition-colors focus:border-brand"
          />
        </div>
        <p className="text-sm text-slate-500">{filtered.length} {filtered.length === 1 ? "article" : "articles"}</p>
      </div>

      {visible.length === 0 ? (
        <p className="border border-dashed border-slate-300 p-12 text-center text-slate-500">No articles match your search.</p>
      ) : (
        <ul className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((blog) => (
            <li key={blog.id}>
              <Link href={`/blog/${blog.slug}`} className="group block">
                <div className="relative aspect-[3/2] overflow-hidden bg-ink">
                  {blog.coverImage ? (
                    <Image
                      src={blog.coverImage}
                      alt={blog.coverAlt ?? ""}
                      fill
                      sizes="(min-width: 1024px) 30vw, (min-width: 768px) 45vw, 100vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="grid h-full place-items-center">
                      <span className="display text-5xl text-paper/20">JM</span>
                    </div>
                  )}
                </div>
                <p className="eyebrow mt-5 text-brass">{blog.category} · {blog.readingTime} min read</p>
                <h3 className="display mt-3 text-[1.55rem] leading-[1.15] text-ink transition-colors group-hover:text-brand">{blog.title}</h3>
                <p className="mt-3 line-clamp-3 text-[14px] leading-[1.75] text-slate-500">{stripHtml(blog.excerpt)}</p>
                <span className="mt-4 inline-flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em] text-brand">
                  Read <Arrow />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-16 flex justify-center gap-2">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              aria-current={current === i + 1 ? "page" : undefined}
              className={`h-10 w-10 text-sm transition-colors ${current === i + 1 ? "bg-ink text-paper" : "border border-slate-300 text-slate-600 hover:border-ink"}`}
            >
              {i + 1}
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
