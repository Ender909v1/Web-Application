import { useState } from "react";
import { TOPICS } from "../data/posts";
import { isSupabaseConfigured } from "../lib/supabase";
import { getPostTextStyle, normalizePostMedia } from "../utils/postFormat";

const COLOR_OPTIONS = ["#2563eb", "#7c3aed", "#0891b2", "#059669", "#d97706", "#dc2626"];

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function AccountModal({
  currentUser,
  accounts,
  myPosts,
  followerCount = 0,
  followingCount = 0,
  onUpdateProfile,
  onEditOwnPost,
  onDeleteOwnPost,
  onOpenAddAccount,
  onSwitchToAccount,
  onLogout,
  onClose,
}) {
  const [tab, setTab] = useState("profile"); // "profile" | "posts" | "switch"
  const [displayName, setDisplayName] = useState(currentUser.displayName || "");
  const [bio, setBio] = useState(currentUser.bio || "");
  const [avatarColor, setAvatarColor] = useState(currentUser.avatarColor || "#2563eb");
  const [avatarUrl, setAvatarUrl] = useState(currentUser.avatarUrl || "");
  const [avatarFile, setAvatarFile] = useState(null);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [saving, setSaving] = useState(false);

  const [editingPostId, setEditingPostId] = useState(null);
  const [editContent, setEditContent] = useState("");
  const [editTopic, setEditTopic] = useState(TOPICS[0]);
  const [postMsg, setPostMsg] = useState("");

  function handleAvatarFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStatus({ type: "error", message: "Chỉ hỗ trợ file ảnh từ máy." });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setStatus({ type: "error", message: "Ảnh avatar tối đa 2MB." });
      return;
    }
    setStatus({ type: "", message: "" });
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!displayName.trim()) {
      setStatus({ type: "error", message: "Tên hiển thị không được để trống." });
      return;
    }
    setSaving(true);
    setStatus({ type: "", message: "" });
    try {
      await onUpdateProfile({
        displayName: displayName.trim(),
        bio: bio.trim(),
        avatarColor,
        avatarUrl: avatarUrl || null,
        avatarFile,
      });
      setAvatarFile(null);
      setStatus({ type: "success", message: "Đã lưu thông tin tài khoản thành công!" });
    } catch {
      setStatus({ type: "error", message: "Lưu thông tin thất bại. Vui lòng thử lại." });
    } finally {
      setSaving(false);
    }
  }

  function startEditPost(post) {
    setEditingPostId(post.id);
    setEditContent(post.content || "");
    setEditTopic(post.topic || TOPICS[0]);
    setPostMsg("");
  }

  async function saveEditPost(postId) {
    if (!editContent.trim()) return;
    await onEditOwnPost(postId, { content: editContent.trim(), topic: editTopic });
    setEditingPostId(null);
    setPostMsg("Đã cập nhật bài viết.");
  }

  async function removeOwnPost(postId) {
    await onDeleteOwnPost(postId);
    setPostMsg("Đã xóa bài viết.");
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-card--account" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Quản lý tài khoản</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>

        <div className="mode-badge">
          {isSupabaseConfigured ? "Supabase Connected" : "Local Demo Mode"} · {currentUser.email} ·{" "}
          <strong>{followerCount}</strong> người theo dõi · <strong>{followingCount}</strong> đang theo dõi
        </div>

        <div className="admin-tabs">
          <button
            type="button"
            className={`admin-tab ${tab === "profile" ? "admin-tab--active" : ""}`}
            onClick={() => setTab("profile")}
          >
            Thông tin
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === "posts" ? "admin-tab--active" : ""}`}
            onClick={() => {
              setTab("posts");
              setPostMsg("");
            }}
          >
            Bài viết của tôi ({myPosts.length})
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === "switch" ? "admin-tab--active" : ""}`}
            onClick={() => setTab("switch")}
          >
            Chuyển tài khoản
          </button>
        </div>

        {tab === "profile" && (
          <form className="modal-form" onSubmit={handleSave} autoComplete="off">
            <div className="avatar-editor">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar preview" className="avatar-preview-circle avatar-preview-img" />
              ) : (
                <div className="avatar-preview-circle" style={{ background: avatarColor }}>
                  {getInitials(displayName || currentUser.displayName)}
                </div>
              )}

              <div className="avatar-editor-controls">
                <div className="avatar-btn-row">
                  <label className="upload-file-btn upload-file-btn--sm">
                    <span>Chọn ảnh từ máy</span>
                    <input type="file" accept="image/*" onChange={handleAvatarFile} hidden />
                  </label>
                  {avatarUrl && (
                    <button
                      type="button"
                      className="clear-avatar-btn"
                      onClick={() => {
                        setAvatarUrl("");
                        setAvatarFile(null);
                      }}
                    >
                      Dùng màu chữ
                    </button>
                  )}
                </div>
                <small className="avatar-hint">Hỗ trợ PNG/JPG từ thư mục máy (tối đa 2MB)</small>
              </div>
            </div>

            <div className="field">
              <span>Màu avatar (khi không dùng ảnh)</span>
              <div className="color-picker">
                {COLOR_OPTIONS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`color-swatch ${avatarColor === color ? "color-swatch--active" : ""}`}
                    style={{ background: color }}
                    onClick={() => setAvatarColor(color)}
                    aria-label={`Chọn màu ${color}`}
                  />
                ))}
              </div>
            </div>

            <label className="field">
              <span>Tên hiển thị</span>
              <input
                type="text"
                name="displayName"
                autoComplete="nickname"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Giới thiệu (Shift + Enter để xuống dòng)</span>
              <textarea
                name="bio"
                rows={4}
                className="bio-textarea"
                autoComplete="off"
                placeholder="Viết vài dòng giới thiệu về bạn..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </label>

            {status.message && (
              <p className={status.type === "error" ? "form-error" : "form-success"}>
                {status.message}
              </p>
            )}

            <button type="submit" className="primary-btn" disabled={saving}>
              {saving ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </form>
        )}

        {tab === "posts" && (
          <div className="admin-list">
            {postMsg && <p className="form-success">{postMsg}</p>}
            {myPosts.length === 0 ? (
              <p className="admin-empty">Bạn chưa đăng bài viết nào.</p>
            ) : (
              myPosts.map((post) => (
                <div key={post.id} className="my-post-item">
                  {editingPostId === post.id ? (
                    <div className="modal-form">
                      <select
                        className="topic-select"
                        value={editTopic}
                        onChange={(e) => setEditTopic(e.target.value)}
                      >
                        {TOPICS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <textarea
                        rows={3}
                        className="bio-textarea"
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                      />
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-ok-btn"
                          onClick={() => saveEditPost(post.id)}
                        >
                          Lưu
                        </button>
                        <button
                          type="button"
                          className="clear-avatar-btn"
                          onClick={() => setEditingPostId(null)}
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="admin-row-head">
                        <span className="topic-badge">{post.topic || "Chia sẻ"}</span>
                        <small>
                          {post.time} · {post.likes} thích · {post.comments.length} bình luận
                        </small>
                      </div>
                      {post.content && (
                        <p className="my-post-text" style={getPostTextStyle(post.textStyle)}>
                          {post.content}
                        </p>
                      )}
                      {normalizePostMedia(post).length > 0 && (
                        <div className={`post-media-grid ${normalizePostMedia(post).length === 1 ? "post-media-grid--single" : ""}`}>
                          {normalizePostMedia(post).map((item, idx) =>
                            item.type === "video" ? (
                              <video
                                key={`${item.url}-${idx}`}
                                src={item.url}
                                className="my-post-thumb"
                                controls
                                playsInline
                                preload="metadata"
                              />
                            ) : (
                              <img
                                key={`${item.url}-${idx}`}
                                src={item.url}
                                alt=""
                                className="my-post-thumb"
                              />
                            )
                          )}
                        </div>
                      )}
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="clear-avatar-btn"
                          onClick={() => startEditPost(post)}
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="admin-del-btn"
                          onClick={() => removeOwnPost(post.id)}
                        >
                          Xóa
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === "switch" && (
          <div>
            <div className="saved-accounts-head">
              <p className="saved-accounts-title">Tài khoản đã lưu</p>
              <button
                type="button"
                className="text-link-btn"
                onClick={() => {
                  onClose();
                  onOpenAddAccount();
                }}
              >
                + Thêm tài khoản
              </button>
            </div>

            <div className="saved-accounts-list">
              {accounts.map((acc) => {
                const isCurrent = acc.id === currentUser.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    className={`account-switch-row ${isCurrent ? "account-switch-row--current" : ""}`}
                    onClick={() => {
                      if (!isCurrent) {
                        onClose();
                        onSwitchToAccount(acc.email);
                      }
                    }}
                  >
                    {acc.avatarUrl ? (
                      <img src={acc.avatarUrl} alt="" className="account-dot account-dot--img" />
                    ) : (
                      <span
                        className="account-dot"
                        style={{ background: acc.avatarColor || "#2563eb" }}
                      />
                    )}
                    <span className="account-row-info">
                      <strong>{acc.displayName}</strong>
                      <small>{acc.email}</small>
                    </span>
                    <span className="switch-tag">
                      {isCurrent ? "Đang dùng" : "Chuyển"}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="modal-footer-actions">
              <button
                type="button"
                className="danger-btn"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
              >
                Đăng xuất
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AccountModal;
