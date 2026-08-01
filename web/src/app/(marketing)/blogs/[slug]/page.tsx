import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  BLOGS,
  blogAbsoluteImage,
  blogAbsoluteUrl,
  blogImage,
  getBlog,
  relatedBlogs,
  rewriteBlogHtml,
} from "@/data/blogs";
import { appInternshipsUrl, SITE } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return BLOGS.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlog(slug);
  if (!post) return { title: "Blog" };
  const url = blogAbsoluteUrl(post.slug);
  const image = blogAbsoluteImage(post.slug);
  return {
    title: post.title,
    description: post.summary,
    keywords: [
      post.topic,
      "Syncpedia news",
      "technology news",
      "AI news India",
      "student careers",
      "internships",
    ],
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.summary,
      siteName: SITE.name,
      publishedTime: post.iso_date,
      authors: [post.publisher || "Syncpedia Newsroom"],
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

export default async function BlogDetailPage({ params }: Props) {
  const { slug } = await params;
  const post = getBlog(slug);
  if (!post) notFound();

  const html = rewriteBlogHtml(post.body);
  const related = relatedBlogs(post, 5);
  const url = blogAbsoluteUrl(post.slug);
  const image = blogAbsoluteImage(post.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: post.summary,
    image: [image],
    datePublished: post.iso_date,
    dateModified: post.iso_date,
    author: {
      "@type": "Organization",
      name: post.publisher || "Syncpedia Newsroom",
    },
    publisher: {
      "@type": "Organization",
      name: SITE.name,
      logo: {
        "@type": "ImageObject",
        url: `${SITE.url}/favicon.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    articleSection: post.topic,
    keywords: [post.topic, "Syncpedia", "technology", "careers"],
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
            <Link href="/blogs">Newsroom</Link>
            {" / "}
            <span>{post.topic}</span>
          </p>

          <div className="blog-card-meta" style={{ marginBottom: 8 }}>
            <span className="blog-live-pill" aria-hidden>
              Live
            </span>
            <span className={`blog-tag ${post.color}`}>{post.topic}</span>
            <time dateTime={post.iso_date}>{post.date}</time>
            <span>{post.read_minutes} min read</span>
          </div>

          <h1>{post.title}</h1>
          <p className="blog-byline">
            {post.publisher || "Syncpedia Newsroom"}
            {post.source ? ` · Via ${post.source}` : ""}
          </p>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="blog-article-cover"
            src={blogImage(post.slug)}
            alt=""
            width={1200}
            height={630}
          />

          <div
            className="blog-body"
            dangerouslySetInnerHTML={{ __html: html }}
          />

          <div className="blog-next-actions">
            <Link className="button button-dark" href="/blogs">
              ← All blogs
            </Link>
            <a className="button button-orange" href={appInternshipsUrl()}>
              Apply for Job
            </a>
            <Link className="button button-dark" href="/courses">
              Explore courses
            </Link>
          </div>
        </article>

        <aside className="blog-related" aria-label="Related and trending">
          <h2>More deep reads</h2>
          <p>Related full-length blogs students and professionals are reading.</p>
          <div className="blog-related-list">
            {related.map((r) => (
              <Link key={r.slug} href={`/blogs/${r.slug}`} className="blog-related-item">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={blogImage(r.slug)} alt="" loading="lazy" />
                <span className={`blog-tag ${r.color}`}>{r.topic}</span>
                <strong>{r.title}</strong>
              </Link>
            ))}
          </div>
        </aside>
      </section>
    </main>
  );
}
