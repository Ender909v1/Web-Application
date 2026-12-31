import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { getPostTextStyle, normalizePostMedia } from "../utils/postFormat";
import RichText from "./RichText";

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function UserProfileModal({
  target,
  posts,
  currentUser,
  friendships = [],
  followingIds = new Set(),
  followerCount = 0,
  onToggleFollow,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onRemoveFriendship,
  onStartChat,
  onRequireAuth,
  onViewEditHistory,
  onViewImage,
  onClose,
}) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(target?.userId));
  const [chatNotice, setChatNotice] = useState("");

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!target?.userId || !supabase) return;
    let active = true;
    supabase
      .from("profiles")
      .select("id, display_name, bio, avatar_color, avatar_url, role, is_banned, allow_stranger_dm")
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
  const isBanned = Boolean(profile?.is_banned);
  const targetId = target.userId || null;
  const isSelf = Boolean(currentUser && targetId && currentUser.id === targetId);

  const friendshipRow =
    currentUser && targetId
      ? friendships.find(
          (f) =>
            (f.requester_id === currentUser.id && f.addressee_id === targetId) ||
            (f.addressee_id === currentUser.id && f.requester_id === targetId)
        )
      : null;

  const isFriend = friendshipRow?.status === "accepted";
  const isOutgoing = friendshipRow?.status === "pending" && friendshipRow.requester_id === currentUser?.id;
  const isIncoming = friendshipRow?.status === "pending" && friendshipRow.addressee_id === currentUser?.id;
  const isFollowing = Boolean(targetId && followingIds.has(targetId));

  const userPosts = posts.filter((p) =>
    targetId ? p.userId === targetId : p.author === target.name
  );
  const totalLikes = userPosts.reduce((sum, p) => sum + (p.likes || 0), 0);

  function handleChatClick() {
    if (!currentUser) {
      onClose();
      onRequireAuth?.("Đăng nhập để nhắn tin.");
      return;
    }
    if (!targetId || isSelf || isBanned) {
      setChatNotice("You can't chat with this person");
      return;
    }
    const allowStranger = profile ? profile.allow_stranger_dm !== false : false;
    if (!isFriend && !allowStranger) {
      setChatNotice("You can't chat with this person");
      return;
    }
    setChatNotice("");
    onStartChat?.({
      id: targetId,
      display_name: displayName,
      avatar_url: avatarUrl,
      avatar_color: avatarColor,
      bio,
    });
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card profile-wall-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="profile-wall-banner" style={{ background: avatarColor }}>
          <button
            type="button"
            className="modal-close profile-wall-close"
            onClick={onClose}
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        <div className="profile-wall-body">
          <div className="profile-wall-top">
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
                {loading ? (
                  "Đang tải..."
                ) : bio ? (
                  <RichText text={bio} />
                ) : (
                  "Thành viên Letters Social Mini"
                )}
              </p>

              <div className="profile-popup-stats">
                <div className="profile-stat-chip">
                  <span className="profile-stat-num">{userPosts.length}</span>
                  <span className="profile-stat-label">Bài viết</span>
                </div>
                <div className="profile-stat-chip">
                  <span className="profile-stat-num">{followerCount}</span>
                  <span className="profile-stat-label">Người theo dõi</span>
                </div>
                <div className="profile-stat-chip">
                  <span className="profile-stat-num">{totalLikes}</span>
                  <span className="profile-stat-label">Lượt thích</span>
                </div>
              </div>

              {!isSelf && (
                <div className="profile-social-actions">
                  {targetId && (
                    <>
                      <button
                        type="button"
                        className={`mini-action-btn ${isFollowing ? "mini-action-btn--active" : ""}`}
                        onClick={() => onToggleFollow?.(targetId)}
                      >
                        {isFollowing ? "Đang theo dõi" : "+ Theo dõi"}
                      </button>

                      {!friendshipRow && (
                        <button
                          type="button"
                          className="mini-action-btn mini-action-btn--primary"
                          onClick={() => onSendFriendRequest?.(targetId)}
                        >
                          Kết bạn
                        </button>
                      )}
                      {isOutgoing && (
                        <button
                          type="button"
                          className="mini-action-btn"
                          onClick={() => onRemoveFriendship?.(friendshipRow.id)}
                          title="Nhấn để hủy lời mời"
                        >
                          Đang gửi lời mời
                        </button>
                      )}
                      {isIncoming && (
                        <button
                          type="button"
                          className="admin-ok-btn"
                          onClick={() => onAcceptFriendRequest?.(friendshipRow.id)}
                        >
                          Chấp nhận kết bạn
                        </button>
                      )}
                      {isFriend && (
                        <button
                          type="button"
                          className="mini-action-btn mini-action-btn--friend"
                          onClick={() => onRemoveFriendship?.(friendshipRow.id)}
                        >
                          ✓ Bạn bè
                        </button>
                      )}
                    </>
                  )}

                  <button
                    type="button"
                    className="mini-action-btn mini-action-btn--chat"
                    onClick={handleChatClick}
                    disabled={loading}
                  >
                    💬 Nhắn tin
                  </button>
                </div>
              )}

              {chatNotice && <p className="form-error profile-chat-err">{chatNotice}</p>}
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
              {userPosts.map((post) => {
                const postMedia = normalizePostMedia(post);
                return (
                  <article key={post.id} className="profile-wall-post">
                    <div className="profile-wall-post-head">
                      <span className="topic-badge">{post.topic || "Chia sẻ"}</span>
                      <small className="profile-wall-post-meta">
                        {post.time}
                        {(post.editedAt || (post.editHistory && post.editHistory.length > 0)) && (
                          <>
                            {" · "}
                            <button
                              type="button"
                              className="edited-history-btn"
                              onClick={() =>
                                onViewEditHistory?.({
                                  kind: "post",
                                  author: post.author,
                                  currentContent: post.content || "",
                                  currentTopic: post.topic || null,
                                  currentAt: post.editedAt || post.createdAt || post.time,
                                  history: Array.isArray(post.editHistory) ? post.editHistory : [],
                                })
                              }
                            >
                              Đã chỉnh sửa
                            </button>
                          </>
                        )}
                        {" · "}
                        {post.likes} thích · {post.comments.length} bình luận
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
                        title={`Mở Google Maps (${post.location.lat.toFixed(5)}, ${post.location.lng.toFixed(5)})`}
                      >
                        Có vị trí đính kèm (
                        {post.location.name ||
                          `${post.location.lat.toFixed(4)}, ${post.location.lng.toFixed(4)}`}
                        ) ↗
                      </a>
                    )}
                    {postMedia.length > 0 && (
                      <div className={`post-media-grid ${postMedia.length === 1 ? "post-media-grid--single" : ""}`}>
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
                              onClick={() => onViewImage(item.url)}
                              title="Nhấn để xem ảnh đầy đủ"
                            >
                              <img
                                src={item.url}
                                alt=""
                                className="profile-wall-post-thumb"
                              />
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
      </div>
    </div>
  );
}

export default UserProfileModal;
