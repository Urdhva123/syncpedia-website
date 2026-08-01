import Link from "next/link";
import { blogImage, blogsByDateDesc } from "@/data/blogs";

/** Home blogs strip — Mocco-style 2×2 horizontal cards. */
export function HomeBlogsSection() {
  const posts = blogsByDateDesc(4);

  return (
    <section className="section home-blogs-section cream-section" id="blogs">
      <div className="home-blogs-head reveal visible">
        <div>
          <p className="script-label">Live News &amp; Insights</p>
          <h2>Trending topics worth reading</h2>
          <p>Deep AI, careers, and tech blogs — full articles for ambitious learners.</p>
        </div>
        <Link className="button button-orange home-blogs-all" href="/blogs">
          See all blogs
        </Link>
      </div>
      <div className="home-blogs-grid">
        {posts.map((post) => (
          <article key={post.slug} className="home-blog-card reveal visible">
            <Link className="home-blog-card-image" href={`/blogs/${post.slug}`} aria-hidden="true" tabIndex={-1}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={blogImage(post.slug)} alt="" loading="lazy" />
            </Link>
            <div className="home-blog-card-body">
              <p className="home-blog-card-meta">
                <time dateTime={post.iso_date}>{post.date}</time>
                <span aria-hidden="true"> | </span>
                <span>{post.publisher || "Syncpedia"}</span>
              </p>
              <h3>
                <Link href={`/blogs/${post.slug}`}>{post.title}</Link>
              </h3>
              <Link className="home-blog-card-more" href={`/blogs/${post.slug}`}>
                Read The Article →
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
