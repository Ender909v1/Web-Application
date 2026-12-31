import { Link } from "react-router-dom";
import RichText from "../components/RichText";
import { getPostTextStyle, normalizePostMedia } from "../utils/postFormat";

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ProfilePage({
  currentUser,
  posts = [],
  followerCount = 0,
  followingCount = 0,
  friendsCount = 0,
  onOpenAccount,
  onLogout,
  onOpenAuth,
  onViewImage,
}) {
  const myPosts = currentUser
    ? posts.filter((p) => p.userId === currentUser.id)
    : [];
  const totalLikes = myPosts.reduce((sum, p) => sum + (p.likes || 0), 0);

  if (!currentUser) {
    return (
      <section className="panel-view">
        <div className="spa-page-card">
          <div className="panel-head">
            <h2>Hồ sơ cá nhân</h2>
            <p className="panel-sub">Letters Social Mini 5.0 · Ứng dụng Web</p>
          </div>
          <div className="spa-info-grid">
            <div className="spa-info-item">
              <span>Trạng thái</span>
              <strong>Chưa đăng nhập (Khách)</strong>
            </div>
            <div className="spa-info-item">
              <span>Ngành</span>
              <strong>Lập trình Web · CD25CT5</strong>
            </div>
            <div className="spa-info-item">
              <span>Môn học</span>
              <strong>Ứng dụng web - CD25CT.N3</strong>
            </div>
            <div className="spa-info-item">
              <span>Phiên bản</span>
              <strong>Letters Social Mini 5.0 (SPA)</strong>
            </div>
          </div>
          <div className="spa-inline-actions">
            <button
              type="button"
              className="toolbar-btn toolbar-btn--primary"
              onClick={onOpenAuth}
            >
              Đăng nhập / Đăng ký tài khoản
            </button>
            <Link to="/about" className="toolbar-btn nav-cta-link">
              Xem trang Nhà phát triển
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="panel-view">
      <div className="spa-page-card">
        <div className="profile-page-header">
          {currentUser.avatarUrl ? (
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.displayName}
              className="profile-page-avatar profile-page-avatar--img"
            />
          ) : (
            <div
              className="profile-page-avatar"
              style={{ background: currentUser.avatarColor || "#2563eb" }}
            >
              {getInitials(currentUser.displayName)}
            </div>
          )}

          <div className="profile-page-meta">
            <div className="profile-popup-name-row">
              <h2>{currentUser.displayName}</h2>
              {currentUser.isAdmin && <span className="admin-pill">ADMIN</span>}
              {currentUser.isBanned && <span className="banned-pill">BỊ KHÓA</span>}
            </div>
            <p className="panel-sub">{currentUser.email}</p>
            <p className="profile-page-bio">
              {currentUser.bio ? (
                <RichText text={currentUser.bio} />
              ) : (
                "Chưa có giới thiệu cá nhân."
              )}
            </p>
          </div>
        </div>

        <div className="profile-popup-stats">
          <div className="profile-stat-chip">
            <span className="profile-stat-num">{myPosts.length}</span>
            <span className="profile-stat-label">Bài viết</span>
          </div>
          <div className="profile-stat-chip">
            <span className="profile-stat-num">{followerCount}</span>
            <span className="profile-stat-label">Người theo dõi</span>
          </div>
          <div className="profile-stat-chip">
            <span className="profile-stat-num">{followingCount}</span>
            <span className="profile-stat-label">Đang theo dõi</span>
          </div>
          <div className="profile-stat-chip">
            <span className="profile-stat-num">{friendsCount}</span>
            <span className="profile-stat-label">Bạn bè</span>
          </div>
          <div className="profile-stat-chip">
            <span className="profile-stat-num">{totalLikes}</span>
            <span className="profile-stat-label">Lượt thích</span>
          </div>
        </div>

        <div className="spa-inline-actions">
          <button
            type="button"
            className="toolbar-btn toolbar-btn--primary"
            onClick={onOpenAccount}
          >
            Chỉnh sửa hồ sơ & Quản lý tài khoản
          </button>
          <Link to="/create" className="toolbar-btn nav-cta-link">
            + Đăng bài mới
          </Link>
          {onLogout && (
            <button
              type="button"
              className="admin-del-btn"
              onClick={onLogout}
            >
              Đăng xuất
            </button>
          )}
        </div>
      </div>

      <div className="spa-page-card">
        <div className="panel-head">
          <h3>Bài viết của bạn ({myPosts.length})</h3>
        </div>

        {myPosts.length === 0 ? (
          <p className="empty-feed">Bạn chưa đăng bài viết nào.</p>
        ) : (
          <div className="profile-posts-list">
            {myPosts.map((post) => {
              const postMedia = normalizePostMedia(post);
              return (
                <article key={post.id} className="profile-wall-post">
                  <div className="profile-wall-post-head">
                    <span className="topic-badge">{post.topic || "Chia sẻ"}</span>
                    <small className="profile-wall-post-meta">
                      {post.time} · {post.likes} thích · {post.comments.length} bình luận
                    </small>
                  </div>
                  {post.content && (
                    <p
                      className="profile-wall-post-text"
                      style={getPostTextStyle(post.textStyle)}
                    >
                      <RichText text={post.content} />
                    </p>
                  )}
                  {post.location && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${post.location.lat},${post.location.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="post-location-tag"
                    >
                      Có vị trí đính kèm (
                      {post.location.name ||
                        `${post.location.lat.toFixed(4)}, ${post.location.lng.toFixed(4)}`}
                      ) ↗
                    </a>
                  )}
                  {postMedia.length > 0 && (
                    <div
                      className={`post-media-grid ${postMedia.length === 1 ? "post-media-grid--single" : ""}`}
                    >
                      {postMedia.map((item, idx) =>
                        item.type === "video" ? (
                          <div key={`${item.url}-${idx}`} className="post-image-wrap post-video-wrap">
                            <video
                              src={item.url}
                              className="profile-wall-post-thumb"
                              controls
                              playsInline
                              preload="metadata"
                            />
                          </div>
                        ) : (
                          <button
                            key={`${item.url}-${idx}`}
                            type="button"
                            className="post-image-btn profile-wall-img-btn"
                            onClick={() => onViewImage?.(item.url)}
                            title="Nhấn để xem ảnh đầy đủ"
                          >
                            <img src={item.url} alt="" className="profile-wall-post-thumb" />
                          </button>
                        )
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
