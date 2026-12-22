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

  const displayName = profile?.display_name || target.name;
  const bio = profile?.bio || "";
  const avatarUrl = profile?.avatar_url || target.avatarUrl || null;
  const avatarColor = profile?.avatar_color || target.avatarColor || "#2563eb";
  const isAdmin = profile?.role === "admin";

  const userPosts = posts.filter((p) =>
    target.userId ? p.userId === target.userId : p.author === target.name
  );
  const totalLikes = userPosts.reduce((sum, p) => sum + (p.likes || 0), 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-card--account" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Trang cá nhân</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>

        <div className="profile-popup-hero">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName}
              className="profile-popup-avatar profile-popup-avatar--img"
            />
          ) : (
            <div className="profile-popup-avatar" style={{ background: avatarColor }}>
              {getInitials(displayName)}
            </div>
          )}

          <div className="profile-popup-name-row">
            <h3>{displayName}</h3>
            {isAdmin && <span className="admin-pill">ADMIN</span>}
          </div>

          <p className="profile-popup-bio">
            {loading
              ? "Đang tải..."
              : bio || "Thành viên Letters Social Mini"}
          </p>
        </div>

        <div className="profile-popup-stats">
          <div className="admin-stat-box">
            <span className="admin-stat-num">{userPosts.length}</span>
            <span className="admin-stat-label">Bài viết</span>
          </div>
          <div className="admin-stat-box">
            <span className="admin-stat-num">{totalLikes}</span>
            <span className="admin-stat-label">Lượt thích</span>
          </div>
        </div>

        <div className="profile-posts-section">
          <p className="saved-accounts-title">Bài viết của {displayName}</p>
          {userPosts.length === 0 ? (
            <p className="admin-empty">Chưa có bài viết nào.</p>
          ) : (
            <div className="profile-posts-list">
              {userPosts.map((post) => (
                <div key={post.id} className="my-post-item">
                  <div className="admin-row-head">
                    <span className="topic-badge">{post.topic || "Chia sẻ"}</span>
                    <small>
                      {post.time} · {post.likes} thích · {post.comments.length} bình luận
                    </small>
                  </div>
                  {post.content && <p className="my-post-text">{post.content}</p>}
                  {post.imageUrl && (
                    <button
                      type="button"
                      className="post-image-btn"
                      onClick={() => onViewImage(post.imageUrl)}
                      title="Nhấn để xem ảnh đầy đủ"
                    >
                      <img src={post.imageUrl} alt="" className="my-post-thumb" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default UserProfileModal;
