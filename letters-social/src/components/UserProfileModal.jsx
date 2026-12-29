import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function UserProfileModal({ target, posts, onViewImage, onClose }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(target?.userId));

  useEffect(() => {
    if (!target?.userId || !supabase) return;
    let active = true;
    supabase
      .from("profiles")
      .select("display_name, bio, avatar_color, avatar_url, role, is_banned")
      .eq("id", target.userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        setProfile(data || null);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [target?.userId]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const displayName = profile?.display_name || target.name;
  const bio = profile?.bio || "";
  const avatarUrl = profile?.avatar_url || target.avatarUrl || null;
  const avatarColor = profile?.avatar_color || target.avatarColor || "#2563eb";
  const isAdmin = profile?.role === "admin";
  const isBanned = Boolean(profile?.is_banned);

  const userPosts = posts.filter((p) =>
    target.userId ? p.userId === target.userId : p.author === target.name
  );
  const totalLikes = userPosts.reduce((sum, p) => sum + (p.likes || 0), 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card--profile"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Trang cá nhân của ${displayName}`}
      >
        <div className="profile-wall-cover">
          <span className="profile-wall-title">Trang cá nhân</span>
          <button
            type="button"
            className="profile-wall-close"
            onClick={onClose}
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        <div className="profile-wall-summary">
          <div className="profile-wall-identity">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="profile-wall-avatar profile-wall-avatar--img"
              />
            ) : (
              <div
                className="profile-wall-avatar"
                style={{ background: avatarColor }}
              >
                {getInitials(displayName)}
              </div>
            )}

            <div className="profile-wall-meta">
              <div className="profile-popup-name-row">
                <h3>{displayName}</h3>
                {isAdmin && <span className="admin-pill">ADMIN</span>}
                {isBanned && <span className="banned-pill">BỊ KHÓA</span>}
              </div>

              <p className="profile-popup-bio">
                {loading
                  ? "Đang tải..."
                  : bio || "Thành viên Letters Social Mini"}
              </p>

              <div className="profile-popup-stats">
                <div className="profile-stat-chip">
                  <span className="profile-stat-num">{userPosts.length}</span>
                  <span className="profile-stat-label">Bài viết</span>
                </div>
                <div className="profile-stat-chip">
                  <span className="profile-stat-num">{totalLikes}</span>
                  <span className="profile-stat-label">Lượt thích</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="profile-posts-section">
          <div className="profile-posts-head">
            <p className="saved-accounts-title">Bài viết của {displayName}</p>
            <span className="profile-posts-count">{userPosts.length}</span>
          </div>

          {userPosts.length === 0 ? (
            <p className="admin-empty">Chưa có bài viết nào.</p>
          ) : (
            <div className="profile-posts-list">
              {userPosts.map((post) => (
                <article key={post.id} className="profile-wall-post">
                  <div className="profile-wall-post-head">
                    <span className="topic-badge">{post.topic || "Chia sẻ"}</span>
                    <small className="profile-wall-post-meta">
                      {post.time} · {post.likes} thích · {post.comments.length} bình luận
                    </small>
                  </div>
                  {post.content && (
                    <p className="profile-wall-post-text">{post.content}</p>
                  )}
                  {post.location && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${post.location.lat},${post.location.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="post-location-tag"
                      title={`Mở Google Maps (${post.location.lat.toFixed(5)}, ${post.location.lng.toFixed(5)})`}
                    >
                      Có vị trí đính kèm (
                      {post.location.name ||
                        `${post.location.lat.toFixed(4)}, ${post.location.lng.toFixed(4)}`}
                      ) ↗
                    </a>
                  )}
                  {post.imageUrl && (
                    <button
                      type="button"
                      className="post-image-btn profile-wall-img-btn"
                      onClick={() => onViewImage(post.imageUrl)}
                      title="Nhấn để xem ảnh đầy đủ"
                    >
                      <img
                        src={post.imageUrl}
                        alt=""
                        className="profile-wall-post-thumb"
                      />
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default UserProfileModal;
