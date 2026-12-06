"use client";

import Image from "next/image";
import { SectionTitle } from "@/components/ui";
import { useApi, dataMode, httpGet } from "@/lib/api";
import { getPublicPosts } from "@/lib/api";
import { POSTS } from "@/lib/data";
import { useDemo } from "@/lib/store";
import { fmtDate } from "@/lib/utils";

export default function GalleryPage() {
  const s = useDemo();
  const isHttp = dataMode() === "http";

  const { data: postsData } = useApi(() => getPublicPosts(), []);
  const { data: galleryData } = useApi(() => httpGet<{ id: string; src: string; caption?: string; addedAt: string }[]>("/api/gallery"), []);

  const posts = isHttp ? (postsData ?? []) : POSTS;
  const items = isHttp
    ? (galleryData ?? []).map((g) => ({ id: g.id, src: g.src, caption: g.caption, addedAt: g.addedAt }))
    : s.gallery.map((g) => ({ id: g.id, src: g.src, caption: g.caption, addedAt: new Date(g.addedAt).toISOString() }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <SectionTitle as="h1" eyebrow="News & blog" title="Wellness tips & updates" sub="Articles by our physiotherapists and announcements from the JK team. Fully editable by the owner from the CRM." />
      <div className="grid gap-6 md:grid-cols-3">
        {posts.map((p) => (
          <article key={(p as { id: string }).id} className="card overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <Image src={(p as { imageUrl?: string }).imageUrl ?? (p as { image?: string }).image ?? ""} alt="" width={400} height={176} loading="lazy" className="h-44 w-full object-cover" />
            <div className="p-5">
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-full bg-clay-soft px-2.5 py-1 font-semibold text-clay">{(p as { tag?: string }).tag ?? "News"}</span>
                <span className="text-sage-500">{(p as { publishedAt?: string }).publishedAt ? fmtDate((p as { publishedAt: string }).publishedAt.slice(0, 10)) : ""}</span>
              </div>
              <h3 className="font-display mt-3 text-lg font-semibold leading-snug text-sage-900">{(p as { title: string }).title}</h3>
              <p className="mt-2 text-sm text-sage-700/80">{(p as { excerpt?: string }).excerpt ?? ""}</p>
              {(p as { body?: string }).body && <span className="mt-4 inline-block text-sm font-semibold text-sage-700">Read more →</span>}
            </div>
          </article>
        ))}
        {posts.length === 0 && (
          <p className="col-span-full rounded-xl border border-outline-variant bg-surface-container-lowest p-10 text-center font-body-md text-body-md text-on-surface-variant">
            No articles published yet — check back soon.
          </p>
        )}
      </div>
      <div className="mt-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <SectionTitle eyebrow="Gallery" title="Moments from JK Sports & Wellness" />
          <span className="mb-10 inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label-sm text-label-sm text-on-surface-variant">
            <span className="material-symbols-outlined text-[16px] text-primary">photo_library</span>
            {items.length} photos · updated live by the owner
          </span>
        </div>
        {items.length === 0 ? (
          <p className="rounded-xl border border-outline-variant bg-surface-container-lowest p-10 text-center font-body-md text-body-md text-on-surface-variant">
            No photos published yet — check back soon.
          </p>
        ) : (
          <div className="columns-2 gap-4 md:columns-4">
            {items.map((g) => (
              <figure key={g.id} className="mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <Image src={g.src} alt={g.caption ?? ""} width={400} height={300} loading="lazy" className="w-full object-cover" />
                {g.caption && (
                  <figcaption className="flex items-center justify-between gap-2 px-3 py-2">
                    <span className="truncate font-label-sm text-label-sm text-on-surface">{g.caption}</span>
                    <span className="shrink-0 text-[0.65rem] text-on-surface-variant">{fmtDate((g.addedAt || "").slice(0, 10))}</span>
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
