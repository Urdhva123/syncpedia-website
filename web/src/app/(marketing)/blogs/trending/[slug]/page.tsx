import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { rewriteBlogHtml } from "@/data/blogs";
import { getDailyHotPosts, type DailyHotPost } from "@/lib/hot-news";
import { appInternshipsUrl, SITE } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";
export const revalidate = 1800;

async function findPost(slug: string): Promise<DailyHotPost | undefined> {
  const posts = await getDailyHotPosts(20);
  return posts.find((p) => p.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await findPost(slug);
  if (!post) return { title: "Trending blog" };
  const url = `${SITE.url}/blogs/trending/${post.slug}`;
  const image = post.coverImage || `${SITE.url}/assets/news/india-tech-hiring-trends-july-2026.svg`;
  return {
    title: post.title,
    description: post.summary,
    keywords: [
      post.topic,
      "Syncpedia trending",
      "daily tech news students",
      "AI careers India",
      post.source,
    ],
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.summary,
      siteName: SITE.name,
      publishedTime: post.iso_date,
      images: [{ url: image, width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.summary,
      images: [image],
    },
  };
}

export default async function TrendingBlogPage({ params }: Props) {
  const { slug } = await params;
  const post = await findPost(slug);
  if (!post) notFound();

  const html = rewriteBlogHtml(post.body);
  const url = `${SITE.url}/blogs/trending/${post.slug}`;
  const image = post.coverImage || `${SITE.url}/assets/news/india-tech-hiring-trends-july-2026.svg`;
  const related = (await getDailyHotPosts(10)).filter((p) => p.slug !== post.slug).slice(0, 5);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    image: [image],
    datePublished: post.iso_date,
    dateModified: post.iso_date,
    author: { "@type": "Organization", name: "Syncpedia Newsroom" },
    publisher: {
      "@type": "Organization",
      name: SITE.name,
      logo: { "@type": "ImageObject", url: `${SITE.url}/favicon.png` },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    articleSection: post.topic,
    keywords: [post.topic, "Syncpedia", "trending", "students"],
  };

  return (
    <main className="blogs-page blog-article-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="section blog-article" style={{ paddingTop: 112 }}>
        <article className="blog-article-inner">
          <p className="breadcrumb">
            <Link href="/blogs">Blogs</Link>
            {" / "}
            <Link href="/blogs#daily-trending">Daily trending</Link>
            {" / "}
            <span>{post.topic}</span>
          </p>

          <div className="blog-card-meta" style={{ marginBottom: 8 }}>
            <span className="blog-live-pill" aria-hidden>
              Daily
            </span>
            <span className={`blog-tag ${post.color}`}>{post.topic}</span>
            <time dateTime={post.iso_date}>{post.date}</time>
            <span>{post.read_minutes} min read</span>
          </div>

          <h1>{post.title}</h1>
          <p className="blog-byline">
            Syncpedia Newsroom · Via {post.source}
            {post.sourceUrl && /^https?:\/\//i.test(post.sourceUrl) ? (
              <>
                {" · "}
                <a href={post.sourceUrl} target="_blank" rel="noopener noreferrer">
                  Original source
                </a>
              </>
            ) : null}
          </p>

          {post.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="blog-article-cover"
              src={post.coverImage}
              alt=""
              width={1200}
              height={630}
            />
          ) : null}

          <div className="blog-body" dangerouslySetInnerHTML={{ __html: html }} />

          <div className="blog-next-actions">
            <Link className="button button-dark" href="/blogs#daily-trending">
              ← Daily trending
            </Link>
            <a className="button button-orange" href={appInternshipsUrl()}>
              Apply for Job
            </a>
            <Link className="button button-dark" href="/courses">
              Explore courses
            </Link>
          </div>
        </article>

        {related.length ? (
          <aside className="blog-related" aria-label="More daily trending">
            <h2>More today</h2>
            <p>Other Hot stories mirrored from the Syncpedia app.</p>
            <div className="blog-related-list">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/blogs/trending/${r.slug}`}
                  className="blog-related-item"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={r.coverImage || "/assets/news/india-tech-hiring-trends-july-2026.svg"}
                    alt=""
                    loading="lazy"
                  />
                  <span className={`blog-tag ${r.color}`}>{r.topic}</span>
                  <strong>{r.title}</strong>
                </Link>
              ))}
            </div>
          </aside>
        ) : null}
      </section>
    </main>
  );
}
