import FeaturedCard from '@/components/FeaturedCard';
import PostFilter from '@/components/PostFilter';
import { allTags, publishedPosts } from '@/lib/store';
import config from '@/site.config';

export default function HomePage() {
  const posts = publishedPosts();
  // A pinned post leads; otherwise the newest one does.
  const lead = posts.find((p) => p.pinned) ?? posts[0];
  const tags = allTags(posts);

  return (
    <>
      <section className="hero wrap">
        <div className="eyebrow">{config.tagline}</div>
        <h1>
          {config.title} — <em>writing</em> about what I build.
        </h1>
        <p>{config.intro}</p>
        <div className="hero-meta">
          <span className="pill">
            <span className="dot" />
            {posts.length} post{posts.length === 1 ? '' : 's'}
          </span>
          {config.links.map((l) => (
            <a className="pill" key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </div>
      </section>

      <section className="sec wrap">
        {posts.length === 0 ? (
          <div className="empty">
            <strong>Nothing published yet.</strong>
            <br />
            Run <code>npm run dev</code> and open <code>/studio</code> to add your first post.
          </div>
        ) : (
          <>
            {lead && <FeaturedCard post={lead} />}
            {posts.length > 1 && <PostFilter posts={posts} tags={tags} />}
          </>
        )}
      </section>
    </>
  );
}
