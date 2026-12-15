const AVATAR_COLORS = [
  "#2563eb",
  "#7c3aed",
  "#0891b2",
  "#059669",
  "#d97706",
];

function getInitials(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function ThumbUpIcon({ filled }) {
  return filled ? (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
      <path d="M2 21h4V9H2v12zm20-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L13.17 1 7.59 6.59C7.22 6.95 7 7.45 7 8v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-1z" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 10v12" />
      <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
    </svg>
  );
}

function PostCard({ post, onLike }) {
  console.log("Render PostCard:", post.id);
  const avatarBg = AVATAR_COLORS[(post.id - 1) % AVATAR_COLORS.length];

  return (
    <article className="post-card">
      <div className="post-meta">
        <div className="post-author">
          <div className="avatar" style={{ background: avatarBg }} aria-hidden="true">
            {getInitials(post.author)}
          </div>
          <div>
            <strong>{post.author}</strong>
            <span className="post-time">{post.time}</span>
          </div>
        </div>
      </div>
      <p className="post-content">{post.content}</p>
      <div className="post-actions">
        <span className="like-count">
          <span className="thumb-dot" aria-hidden="true">
            <ThumbUpIcon filled={post.liked} />
          </span>
          {post.likes} lượt thích
        </span>
        <button
          className={`like-btn ${post.liked ? "like-btn--liked" : ""}`}
          onClick={() => onLike(post.id)}
          aria-pressed={post.liked}
        >
          <ThumbUpIcon filled={post.liked} />
          {post.liked ? "Đã thích" : "Thích"}
        </button>
      </div>
    </article>
  );
}

export default PostCard;
