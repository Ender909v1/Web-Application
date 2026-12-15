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
          <span className="heart-dot" aria-hidden="true">♥</span>
          {post.likes} lượt thích
        </span>
        <button className="like-btn" onClick={() => onLike(post.id)}>
          <span aria-hidden="true">♥</span> Thích
        </button>
      </div>
    </article>
  );
}

export default PostCard;
