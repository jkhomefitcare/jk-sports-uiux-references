import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BLOG_CATEGORIES, getBlogPosts, type BlogCategory } from "@/lib/blog";
import { SITE_URL } from "@/lib/site";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import Reveal from "@/components/Reveal";

export function generateStaticParams() {
  return Object.keys(BLOG_CATEGORIES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cat = BLOG_CATEGORIES[slug];
  if (!cat) return {};
  return {
    title: `${cat.label} | JK Home Fitcare`,
    description: cat.description,
    alternates: { canonical: `${SITE_URL}/blog/category/${slug}` },
    openGraph: {
      title: `${cat.label} | JK Home Fitcare`,
      description: cat.description,
      url: `${SITE_URL}/blog/category/${slug}`,
      type: "website",
    },
  };
}

export default async function BlogCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = BLOG_CATEGORIES[slug];
  if (!cat) notFound();

  const posts = [...getBlogPosts(slug as BlogCategory)].sort(
    (a, b) => new Date(b.publishedDate).getTime() - new Date(a.publishedDate).getTime()
  );

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 sm:px-6 lg:py-20 lg:px-8">
      <Reveal enter>
        <header className="mb-12">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary">Blog category</span>
          <h1 className="mt-2 font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
            {cat.label}
          </h1>
          <p className="mt-4 max-w-2xl font-body-lg text-body-lg text-on-surface-variant">{cat.description}</p>
          <p className="mt-3 font-body-sm text-body-sm text-on-surface-variant">
            {posts.length} article{posts.length === 1 ? "" : "s"} ·{" "}
            <Link href="/blog" className="text-primary hover:underline">All articles</Link>
          </p>
        </header>
      </Reveal>

      {posts.length === 0 ? (
        <p className="font-body-md text-body-md text-on-surface-variant">No articles in this category yet — check back soon.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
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
                <h2 className="font-headline-sm text-headline-sm text-on-surface">{p.title}</h2>
                <p className="mt-2 line-clamp-2 font-body-sm text-body-sm text-on-surface-variant">{p.excerpt}</p>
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
      )}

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
