import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { BLOGS, blogImage, blogsByDateDesc } from "@/data/blogs";
import { getDailyHotPosts } from "@/lib/hot-news";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Blogs — Deep Guides on AI, Careers & Tech",
  description:
    "Syncpedia blogs — long-form articles on AI, technology, careers, cybersecurity, science, and hiring in India. Plus ~10 daily trending uploads mirrored from the Syncpedia app with images.",
  alternates: { canonical: `${SITE.url}/blogs` },
  openGraph: {
    title: "Syncpedia Blogs",
    description:
      "Deep AI, tech, and career articles — plus daily trending stories from the Syncpedia student app.",
    url: `${SITE.url}/blogs`,
    siteName: SITE.name,
    type: "website",
  },
};

const TOPICS = [
  "Artificial Intelligence",
  "Careers",
  "Technology",
  "Cybersecurity",
  "Business",
  "Science",
  "Education",
  "Health",
  "Space",
  "Climate",
];

export const revalidate = 1800;

export default async function BlogsPage() {
  const trending = blogsByDateDesc(6);
  const rest = blogsByDateDesc().slice(6);
  const daily = await getDailyHotPosts(10);

  return (
    <main className="blogs-page">
      <section className="blog-hero cream-section">
        <div className="blog-hero-copy reveal visible">
          <p className="script-label">
            <Image className="label-star-img" src="/assets/doodle-star.png" alt="" width={22} height={22} />{" "}
            Syncpedia Blogs
          </p>
          <h1>Deep articles students can actually study</h1>
          <p className="lead">
            Full-length blogs on AI, careers, cybersecurity, science, and tech hiring — plus a daily
            trending strip mirrored from the Syncpedia app with images.
          </p>
          <div className="blog-source-pills" aria-label="Story topics">
            {TOPICS.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="section blog-listing">
        <div className="home-blogs-head reveal visible">
          <div>
            <p className="script-label">
              <span className="blog-live-pill">Live</span> Trending now
            </p>
            <h2>What students are reading this week</h2>
            <p>Long-form career and tech articles — depth first, then action.</p>
          </div>
        </div>
        <div className="blog-grid blog-grid-trending">
          {trending.map((post) => (
            <article key={post.slug} className="blog-card reveal visible">
              <Link className="blog-card-image" href={`/blogs/${post.slug}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={blogImage(post.slug)} alt="" loading="lazy" />
              </Link>
              <div className="blog-card-content">
                <div className="blog-card-meta">
                  <span className={`blog-tag ${post.color}`}>{post.topic}</span>
                  <time dateTime={post.iso_date}>{post.date}</time>
                </div>
                <h3>
                  <Link href={`/blogs/${post.slug}`}>{post.title}</Link>
                </h3>
                <p>{post.summary}</p>
                <div className="blog-card-foot">
                  <span>{post.read_minutes} min read</span>
                  <Link href={`/blogs/${post.slug}`}>Read full blog →</Link>
                </div>
              </div>
            </article>
          ))}
        </div>

        {daily.length > 0 ? (
          <div id="daily-trending" className="blog-daily-block">
            <div className="home-blogs-head reveal visible">
              <div>
                <p className="script-label">
                  <span className="blog-live-pill">Daily</span> From the Syncpedia app
                </p>
                <h2>Today&apos;s trending uploads</h2>
                <p>
                  About 10 SEO-ready stories each day — pulled from student Hot news, with images,
                  posted here in the middle of the newsroom.
                </p>
              </div>
            </div>
            <div className="blog-grid blog-grid-daily">
              {daily.map((post) => (
                <article key={post.slug} className="blog-card blog-card-daily reveal visible">
                  <Link className="blog-card-image" href={`/blogs/trending/${post.slug}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={post.coverImage || blogImage("india-tech-hiring-trends-july-2026")}
                      alt=""
                      loading="lazy"
                    />
                  </Link>
                  <div className="blog-card-content">
                    <div className="blog-card-meta">
                      <span className={`blog-tag ${post.color}`}>{post.topic}</span>
                      <time dateTime={post.iso_date}>{post.date}</time>
                    </div>
                    <h3>
                      <Link href={`/blogs/trending/${post.slug}`}>{post.title}</Link>
                    </h3>
                    <p>{post.summary}</p>
                    <div className="blog-card-foot">
                      <span>
                        {post.read_minutes} min read · {post.source}
                      </span>
                      <Link href={`/blogs/trending/${post.slug}`}>Read daily post →</Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : null}

        {rest.length > 0 ? (
          <>
            <div className="home-blogs-head reveal visible" style={{ marginTop: 48 }}>
              <div>
                <p className="script-label">Full archive</p>
                <h2>More in-depth blogs</h2>
                <p>
                  {BLOGS.length} evergreen articles across AI, science, business, security, and
                  climate.
                </p>
              </div>
            </div>
            <div className="blog-grid">
              {rest.map((post) => (
                <article key={post.slug} className="blog-card reveal visible">
                  <Link className="blog-card-image" href={`/blogs/${post.slug}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={blogImage(post.slug)} alt="" loading="lazy" />
                  </Link>
                  <div className="blog-card-content">
                    <div className="blog-card-meta">
                      <span className={`blog-tag ${post.color}`}>{post.topic}</span>
                      <time dateTime={post.iso_date}>{post.date}</time>
                    </div>
                    <h3>
                      <Link href={`/blogs/${post.slug}`}>{post.title}</Link>
                    </h3>
                    <p>{post.summary}</p>
                    <div className="blog-card-foot">
                      <span>{post.read_minutes} min read</span>
                      <Link href={`/blogs/${post.slug}`}>Read full blog →</Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : null}
      </section>
    </main>
  );
}
