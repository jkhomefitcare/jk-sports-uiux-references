import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getLatestBlogPosts, getFeaturedBlogPosts, BLOG_CATEGORIES, type BlogCategory } from "@/lib/blog";
import { SITE_URL } from "@/lib/site";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import Reveal from "@/components/Reveal";

export const metadata: Metadata = {
  title: "Blog — Physiotherapy, Massage & Wellness in Rourkela | JK Home Fitcare",
  description:
    "Read expert guides on physiotherapy, massage, sports injury recovery, fitness, and local health in Rourkela. Verified advice from JK Home Fitcare.",
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    title: "Blog — JK Home Fitcare, Rourkela",
    description:
      "Expert guides on physiotherapy, massage, sports injury recovery, fitness, and local health in Rourkela.",
    url: `${SITE_URL}/blog`,
    type: "website",
  },
};

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { category: rawCategory } = await searchParams;
  const category =
    typeof rawCategory === "string" && rawCategory in BLOG_CATEGORIES ? (rawCategory as BlogCategory) : "";
  const posts = category ? getLatestBlogPosts(100).filter((p) => p.category === category) : getLatestBlogPosts(100);
  const featured = getFeaturedBlogPosts(6);

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 sm:px-6 lg:py-20 lg:px-8">
      <Reveal enter>
        <header className="mb-12 text-center">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary">Journal</span>
          <h1 className="mt-2 font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
            Expert guides for your wellness journey
          </h1>
          <p className="mt-4 font-body-lg text-body-lg text-on-surface-variant max-w-2xl mx-auto">
            Verified advice on physiotherapy, massage, sports recovery, fitness, and local health — written for Rourkela.
          </p>
        </header>
      </Reveal>

      {/* Category navigation */}
      <nav className="mb-10 flex flex-wrap justify-center gap-2">
        {Object.entries(BLOG_CATEGORIES).map(([key, cat]) => (
          <Link
            key={key}
            href={`/blog/category/${key}`}
            className={`rounded-full border px-4 py-1.5 font-label-sm text-label-sm ${
              category === key
                ? "border-primary-container bg-primary-container text-on-primary-container"
                : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
            }`}
          >
            {cat.label}
          </Link>
        ))}
      </nav>

      {/* Featured posts */}
      <section className="mb-14">
        <h2 className="mb-6 font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
          Featured
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featured.map((p) => (
            <article key={p.id} className="group rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
              <Image
                src={p.featuredImage}
                alt={p.title}
                width={400}
                height={250}
                className="h-40 w-full object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
              <div className="p-5">
                <span className="font-label-xs text-label-xs text-primary uppercase tracking-wider">
                  {BLOG_CATEGORIES[p.category].label}
                </span>
                <h3 className="mt-2 font-headline-sm text-headline-sm text-on-surface group-hover:text-primary">
                  {p.title}
                </h3>
                <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant line-clamp-2">{p.excerpt}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-label-sm text-label-sm text-on-surface-variant">{p.readingTime} min read</span>
                  <Link href={`/blog/post/${p.slug}`} className="font-label-sm text-label-sm text-primary hover:underline">
                    Read →
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Latest posts */}
      <section>
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
              Latest articles
            </h2>
          </div>
          <Link href="/blog" className="font-label-sm text-label-sm text-primary hover:underline">
            View all
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((p) => (
            <article key={p.id} className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
              <Image
                src={p.featuredImage}
                alt={p.title}
                width={400}
                height={250}
                className="h-40 w-full object-cover"
                loading="lazy"
              />
              <div className="p-5">
                <span className="font-label-xs text-label-xs text-primary uppercase tracking-wider">
                  {BLOG_CATEGORIES[p.category].label}
                </span>
                <h3 className="mt-2 font-headline-sm text-headline-sm text-on-surface">
                  {p.title}
                </h3>
                <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant line-clamp-2">{p.excerpt}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-label-sm text-label-sm text-on-surface-variant">{p.readingTime} min read</span>
                  <Link href={`/blog/post/${p.slug}`} className="font-label-sm text-label-sm text-primary hover:underline">
                    Read →
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Booking CTA band */}
      <section className="mt-16 bg-primary-container rounded-2xl p-8 text-on-primary text-center sm:p-12">
        <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg mb-4">
          Ready to feel better?
        </h2>
        <p className="font-body-lg text-body-lg mb-6 max-w-xl mx-auto text-on-primary/90">
          Book physiotherapy, massage, or personal training in Rourkela — no account needed.
        </p>
        <ArrowFillButton btnText="Book a session" href="/book" />
      </section>
    </div>
  );
}
