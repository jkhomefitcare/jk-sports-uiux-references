import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getBlogPost, getBlogPosts, getRelatedBlogPosts, BLOG_CATEGORIES } from "@/lib/blog";
import { SITE_URL } from "@/lib/site";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import Reveal from "@/components/Reveal";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getBlogPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};

  return {
    title: post.seoTitle,
    description: post.seoDescription,
    alternates: { canonical: post.canonicalUrl ?? `${SITE_URL}/blog/post/${post.slug}` },
    openGraph: {
      title: post.seoTitle,
      description: post.seoDescription,
      url: `${SITE_URL}/blog/post/${post.slug}`,
      type: "article",
      publishedTime: post.publishedDate,
      modifiedTime: post.updatedDate ?? post.publishedDate,
      authors: [post.author],
      images: [{ url: post.featuredImage, width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.seoTitle,
      description: post.seoDescription,
      images: [post.featuredImage],
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  const related = getRelatedBlogPosts(slug, 3);
  const categoryLabel = BLOG_CATEGORIES[post.category].label;

  // Parse HTML content into sections for rendering
  const contentSections = post.content.split(/(<h2[^>]*>.*?<\/h2>)/).filter(Boolean);

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 sm:px-6 lg:py-16 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            description: post.seoDescription,
            url: `${SITE_URL}/blog/post/${post.slug}`,
            image: post.featuredImage,
            author: {
              "@type": "Person",
              name: post.author,
            },
            ...(post.reviewer
              ? {
                  reviewer: {
                    "@type": "Person",
                    name: post.reviewer,
                  },
                }
              : {}),
            publisher: {
              "@type": "Organization",
              name: "JK Home Fitcare",
              url: SITE_URL,
              logo: `${SITE_URL}/favicon.svg`,
            },
            datePublished: post.publishedDate,
            dateModified: post.updatedDate ?? post.publishedDate,
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": `${SITE_URL}/blog/post/${post.slug}`,
            },
            articleSection: categoryLabel,
            keywords: post.tags.join(", "),
          }),
        }}
      />
      {post.faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: post.faqs.map((faq) => ({
                "@type": "Question",
                name: faq.q,
                acceptedAnswer: { "@type": "Answer", text: faq.a },
              })),
            }),
          }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: SITE_URL,
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Blog",
                item: `${SITE_URL}/blog`,
              },
              {
                "@type": "ListItem",
                position: 3,
                name: categoryLabel,
                item: `${SITE_URL}/blog/category/${post.category}`,
              },
              {
                "@type": "ListItem",
                position: 4,
                name: post.title,
                item: `${SITE_URL}/blog/post/${post.slug}`,
              },
            ],
          }),
        }}
      />

      <Reveal enter>
        <article className="mx-auto max-w-3xl px-6 py-10 sm:px-6 lg:py-16 lg:px-8">
          <header className="mb-12">
            <div className="flex items-center gap-2 mb-3">
              <span className="font-label-xs text-label-xs text-primary uppercase tracking-wider">
                {categoryLabel}
              </span>
              {post.mainService && (
                <Link
                  href={`/services/${post.mainService}`}
                  className="font-label-xs text-label-xs text-primary hover:underline"
                >
                  → {post.mainService.replace("-", " ").replace(/\b\w/g, (c) => c.toUpperCase())} service
                </Link>
              )}
            </div>
            <h1 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-sage-900 mb-4">
              {post.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-sm font-body-sm text-sage-700">
              <span>By {post.author}</span>
              {post.reviewer && <span>· Reviewed by {post.reviewer}</span>}
              <span>· {new Date(post.publishedDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span>
              {post.updatedDate && <span>· Updated {new Date(post.updatedDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span>}
              <span>· {post.readingTime} min read</span>
            </div>
          </header>

          <div className="mb-10 rounded-xl border border-outline-variant overflow-hidden">
            <Image
              src={post.featuredImage}
              alt={post.title}
              width={800}
              height={533}
              className="w-full h-auto object-cover"
              loading="lazy"
            />
          </div>
        </article>
      </Reveal>

        <nav className="mb-10 p-4 rounded-lg border border-outline-variant bg-surface-container-lowest">
          <h3 className="font-label-sm text-label-sm text-sage-900 mb-3">In this article</h3>
          <ul className="space-y-1 text-sm font-body-sm">
            {contentSections
              .filter((s) => s.startsWith("<h2"))
              .map((s, i) => {
                const match = s.match(/<h2[^>]*>(.*?)<\/h2>/);
                const headingText = match?.[1] ?? `Section ${i + 1}`;
                const anchor = headingText.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                return (
                  <li key={i}>
                    <a href={`#${anchor}`} className="text-sage-700 hover:text-primary">
                      {headingText}
                    </a>
                  </li>
                );
              })}
          </ul>
        </nav>

        <div className="prose-lg max-w-none text-sage-700 space-y-8">
          {contentSections.map((section, i) => {
            if (section.startsWith("<h2")) {
              const match = section.match(/<h2[^>]*>(.*?)<\/h2>/);
              const headingText = match?.[1] ?? `Section ${i + 1}`;
              const anchor = headingText.toLowerCase().replace(/[^a-z0-9]+/g, "-");
              return (
                <section key={i} id={anchor} className="space-y-4">
                  <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-sage-900">
                    {headingText}
                  </h2>
                  <div dangerouslySetInnerHTML={{ __html: section.replace(/<h2[^>]*>.*?<\/h2>/, "") }} />
                </section>
              );
            }
            return <div key={i} dangerouslySetInnerHTML={{ __html: section }} />;
          })}
        </div>

        {post.internalLinks.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4 font-headline-sm text-headline-sm text-sage-900">
              Related services &amp; guides
            </h2>
            <ul className="flex flex-wrap gap-2">
              {[...new Map(post.internalLinks.map((l) => [l.href, l])).values()].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="inline-block rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-1.5 font-label-sm text-label-sm text-on-surface-variant hover:bg-surface-container-low hover:text-primary transition-colors"
                  >
                    {l.text} →
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {post.faqs.length > 0 && (
          <section className="mt-16">
            <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-sage-900 mb-6">
              Frequently Asked Questions
            </h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {post.faqs.map((faq, i) => (
                <article key={i} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                  <h3 className="font-headline-sm text-headline-sm text-sage-900">{faq.q}</h3>
                  <p className="mt-2 font-body-sm text-body-sm text-sage-700">{faq.a}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-16">
            <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-sage-900 mb-6">
              Related articles
            </h2>
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((r) => (
                <article key={r.id} className="group rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
                  <Image
                    src={r.featuredImage}
                    alt={r.title}
                    width={300}
                    height={200}
                    className="h-36 w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  <div className="p-4">
                    <span className="font-label-xs text-label-xs text-primary uppercase tracking-wider">
                      {BLOG_CATEGORIES[r.category].label}
                    </span>
                    <h3 className="mt-2 font-headline-sm text-headline-sm text-sage-900 group-hover:text-primary">
                      {r.title}
                    </h3>
                    <Link href={`/blog/post/${r.slug}`} className="mt-2 inline-block font-label-sm text-label-sm text-primary hover:underline">
                      Read article →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="mt-16 bg-primary-container rounded-2xl p-8 text-on-primary sm:p-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div>
              <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg mb-3">
                Book a {post.mainService?.replace("-", " ") ?? "session"} in Rourkela
              </h2>
              <p className="font-body-md text-body-md mb-6 max-w-md text-on-primary/90">
                {post.mainService ? `Verified professionals for ${post.mainService.replace("-", " ")} at home, hospital, or JK Centre.` : "ID-verified professionals, transparent pricing, OTP-secured visits."}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center sm:justify-end">
              <ArrowFillButton btnText="Book now" href={post.mainService ? `/book?service=${post.mainService}` : "/book"} />
              <a
                href={`https://wa.me/919776414450?text=${encodeURIComponent(`Hi JK Home Fitcare, I'm interested in booking ${post.title.toLowerCase()}.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#25d366] text-white font-label-lg text-label-lg hover:bg-[#128c7e]"
              >
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </section>
      <nav className="mx-auto max-w-3xl px-6 py-4 sm:px-6 lg:px-8" aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-xs font-label-xs text-sage-600">
          <li>
            <Link href="/" className="hover:text-primary">Home</Link>
          </li>
          <li><span className="mx-1">/</span></li>
          <li>
            <Link href="/blog" className="hover:text-primary">Blog</Link>
          </li>
          <li><span className="mx-1">/</span></li>
          <li>
            <Link href={`/blog/category/${post.category}`} className="hover:text-primary">
              {categoryLabel}
            </Link>
          </li>
          <li><span className="mx-1">/</span></li>
          <li><span className="text-sage-900">{post.title}</span></li>
        </ol>
      </nav>
    </div>
  );
}
