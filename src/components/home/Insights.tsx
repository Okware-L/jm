import React from "react";
import Link from "next/link";
import Section, { Eyebrow } from "@/components/ds/Section";
import Reveal from "@/components/ds/Reveal";
import Image from "next/image";
import ContourField from "@/components/art/ContourField";
import { Arrow } from "@/components/ds/Button";
import { getFeaturedBlogPosts, getSpotlightBlogPost } from "@/lib/blog-content";

export default function Insights() {
  const spotlight = getSpotlightBlogPost();
  const rest = getFeaturedBlogPosts(5).filter((p) => p.slug !== spotlight.slug).slice(0, 3);

  return (
    <Section tone="paper2">
      <Reveal className="mb-14 flex flex-wrap items-end justify-between gap-6">
        <div>
          <Eyebrow className="mb-6">Research &amp; insights</Eyebrow>
          <h2 className="display max-w-2xl text-[clamp(2.2rem,4.6vw,4rem)]">Perspective from the people <em className="text-brand">who do the work.</em></h2>
        </div>
        <Link href="/blog" className="group inline-flex items-center gap-3 text-[12px] font-medium uppercase tracking-[0.14em] text-brand">All research <Arrow /></Link>
      </Reveal>

      <div className="grid gap-px border border-rule bg-rule lg:grid-cols-[1.3fr_1fr]">
        <Link href={`/blog/${spotlight.slug}`} className="group relative isolate flex min-h-[420px] flex-col justify-end overflow-hidden bg-ink p-8 text-paper md:p-12">
          {spotlight.coverImage ? (
            <Image src={spotlight.coverImage} alt={spotlight.coverAlt ?? ""} fill sizes="(min-width: 1024px) 55vw, 100vw" className="-z-10 object-cover opacity-70 transition-transform duration-700 group-hover:scale-[1.03]" />
          ) : (
            <ContourField seed={33} rings={15} peaks={3} stroke="#7e93bd" className="absolute inset-0 -z-10 h-full w-full opacity-40 transition-opacity duration-700 group-hover:opacity-70" />
          )}
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/60 to-ink/10" />
          <p className="eyebrow text-brass-light">Featured · {spotlight.category}</p>
          <h3 className="display mt-4 max-w-xl text-[clamp(1.8rem,3.2vw,2.8rem)] text-paper">{spotlight.title}</h3>
          <p className="mt-4 line-clamp-3 max-w-xl text-[14px] leading-relaxed text-paper/70">{spotlight.excerpt}</p>
          <span className="mt-8 inline-flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em] text-brass-light">Read the research <Arrow /></span>
        </Link>

        <ul className="grid bg-paper">
          {rest.map((post) => (
            <li key={post.slug} className="border-b border-rule last:border-0">
              <Link href={`/blog/${post.slug}`} className="group block h-full p-8 transition-colors hover:bg-white">
                <p className="eyebrow text-slate-400">{post.category} · {post.readingTime} min read</p>
                <h3 className="display mt-3 text-[1.45rem] leading-[1.2] text-ink transition-colors group-hover:text-brand">{post.title}</h3>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
