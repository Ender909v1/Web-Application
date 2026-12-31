import { useEffect, useRef, useState } from "react";
import { TOPICS } from "../data/posts";
import { getPostTextStyle, normalizePostMedia } from "../utils/postFormat";
import { sliceSafePreview } from "../utils/linkify";
import EmotePicker from "./EmotePicker";
import RichText from "./RichText";

const AVATAR_COLORS = [
  "#2563eb",
  "#7c3aed",
  "#0891b2",
  "#059669",
  "#d97706",
];

function getInitials(name) {
  const parts = (name || "G").trim().split(/\s+/);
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

function CommentIcon() {
  return (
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
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function PostCard({
  post,
  currentUser,
  isHighlighted = false,
  autoOpenComments = false,
  onLike,
  onAddComment,
  onEditPost,
  onDeletePost,
  onEditComment,
  onDeleteComment,
  onViewEditHistory,
  onRequireAuth,
  onViewProfile,
  onViewImage,
}) {
  console.log("Render PostCard:", post.id);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [expanded, setExpanded] = useState(false);

  // Post 3-dot menu, inline edit & delete confirm
  const [postMenuOpen, setPostMenuOpen] = useState(false);
  const [confirmDeletePost, setConfirmDeletePost] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);
  const [editingPost, setEditingPost] = useState(false);
  const [editPostContent, setEditPostContent] = useState(post.content || "");
  const [editPostTopic, setEditPostTopic] = useState(post.topic || TOPICS[0]);
  const [savingPost, setSavingPost] = useState(false);
  const [postEditError, setPostEditError] = useState("");

  // Comment inline edit & delete confirm
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editCommentText, setEditCommentText] = useState("");
  const [savingComment, setSavingComment] = useState(false);
  const [commentEditError, setCommentEditError] = useState("");
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState(null);

  const colorIndex = Math.abs(Number(post.id) || 1) % AVATAR_COLORS.length;
  const avatarBg = post.avatarColor || AVATAR_COLORS[colorIndex];
  const content = post.content || "";
  const isLongPost = content.length > 120;
  const customTextStyle = getPostTextStyle(post.textStyle);
  const mediaList = normalizePostMedia(post);
  const commentInputRef = useRef(null);
  const editPostTextareaRef = useRef(null);
  const editCommentInputRef = useRef(null);
  const postMenuRef = useRef(null);
  const commentsOpen = showComments || (isHighlighted && autoOpenComments);

  const isPostOwner = Boolean(
    currentUser && post.userId && currentUser.id === post.userId && !post.isApi
  );
  const isAdmin = Boolean(currentUser?.isAdmin);
  const canEditPost = Boolean(isPostOwner && !currentUser?.isBanned && onEditPost);
  const canDeletePost = Boolean((isPostOwner || isAdmin) && onDeletePost);
  const hasPostMenu = canEditPost || canDeletePost;
  const hasPostEditHistory = Boolean(
    post.editedAt || (Array.isArray(post.editHistory) && post.editHistory.length > 0)
  );

  useEffect(() => {
    if (!postMenuOpen) return;
    function handleOutside(e) {
      if (postMenuRef.current && postMenuRef.current.contains(e.target)) return;
      setPostMenuOpen(false);
      setConfirmDeletePost(false);
    }
    function handleKey(e) {
      if (e.key === "Escape") {
        setPostMenuOpen(false);
        setConfirmDeletePost(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [postMenuOpen]);

  const topLevelComments = [];
  const repliesByParent = new Map();
  const commentIdSet = new Set(post.comments.map((c) => String(c.id)));
  for (const c of post.comments) {
    if (c.parentId && commentIdSet.has(String(c.parentId))) {
      const key = String(c.parentId);
      if (!repliesByParent.has(key)) repliesByParent.set(key, []);
      repliesByParent.get(key).push(c);
    } else {
      topLevelComments.push(c);
    }
  }

  function startEditPost() {
    setPostMenuOpen(false);
    setConfirmDeletePost(false);
    setEditPostContent(post.content || "");
    setEditPostTopic(post.topic || TOPICS[0]);
    setPostEditError("");
    setEditingPost(true);
    requestAnimationFrame(() => {
      editPostTextareaRef.current?.focus();
    });
  }

  function cancelEditPost() {
    setEditingPost(false);
    setPostEditError("");
  }

  async function handleSavePostEdit(e) {
    e.preventDefault();
    const trimmed = editPostContent.trim();
    if (!trimmed && mediaList.length === 0) {
      setPostEditError("Nội dung bài viết không được để trống.");
      return;
    }
    if (trimmed === (post.content || "").trim() && editPostTopic === (post.topic || TOPICS[0])) {
      setEditingPost(false);
      return;
    }
    setSavingPost(true);
    setPostEditError("");
    try {
      await onEditPost(post.id, { content: trimmed, topic: editPostTopic });
      setEditingPost(false);
    } catch (err) {
      setPostEditError(err?.message || "Không thể lưu chỉnh sửa bài viết.");
    } finally {
      setSavingPost(false);
    }
  }

  async function handleConfirmDeletePost() {
    setDeletingPost(true);
    try {
      await onDeletePost(post.id);
    } finally {
      setDeletingPost(false);
      setPostMenuOpen(false);
      setConfirmDeletePost(false);
    }
  }

  function insertEditPostEmote(emote) {
    const el = editPostTextareaRef.current;
    if (!el) {
      setEditPostContent((prev) => prev + emote);
      return;
    }
    const start = el.selectionStart ?? editPostContent.length;
    const end = el.selectionEnd ?? editPostContent.length;
    const next = editPostContent.slice(0, start) + emote + editPostContent.slice(end);
    setEditPostContent(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + emote.length;
      el.setSelectionRange(pos, pos);
    });
  }

  function openPostHistory() {
    onViewEditHistory?.({
      kind: "post",
      author: post.author,
      currentContent: post.content || "",
      currentTopic: post.topic || null,
      currentAt: post.editedAt || post.createdAt || post.time,
      history: Array.isArray(post.editHistory) ? post.editHistory : [],
    });
  }

  function openCommentHistory(comment) {
    onViewEditHistory?.({
      kind: "comment",
      author: comment.author,
      currentContent: comment.text || "",
      currentAt: comment.editedAt || comment.createdAt || comment.time,
      history: Array.isArray(comment.editHistory) ? comment.editHistory : [],
    });
  }

  function startEditComment(comment) {
    setConfirmDeleteCommentId(null);
    setEditingCommentId(comment.id);
    setEditCommentText(comment.text || "");
    setCommentEditError("");
    requestAnimationFrame(() => {
      editCommentInputRef.current?.focus();
    });
  }

  function cancelEditComment() {
    setEditingCommentId(null);
    setEditCommentText("");
    setCommentEditError("");
  }

  async function handleSaveCommentEdit(e, comment) {
    e.preventDefault();
    const trimmed = editCommentText.trim();
    if (!trimmed) {
      setCommentEditError("Nội dung bình luận không được để trống.");
      return;
    }
    if (trimmed === (comment.text || "").trim()) {
      cancelEditComment();
      return;
    }
    setSavingComment(true);
    setCommentEditError("");
    try {
      await onEditComment(post.id, comment.id, trimmed);
      cancelEditComment();
    } catch (err) {
      setCommentEditError(err?.message || "Không thể chỉnh sửa bình luận.");
    } finally {
      setSavingComment(false);
    }
  }

  async function handleConfirmDeleteComment(commentId) {
    setConfirmDeleteCommentId(null);
    if (editingCommentId === commentId) cancelEditComment();
    await onDeleteComment?.(post.id, commentId);
  }

  function startReply(comment) {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    setShowComments(true);
    setReplyingTo({
      rootCommentId: comment.parentId || comment.id,
      replyToAuthor: comment.author,
      replyToUserId: comment.userId || null,
    });
    requestAnimationFrame(() => {
      commentInputRef.current?.focus();
    });
  }

  function insertCommentEmote(emote) {
    const el = commentInputRef.current;
    if (!el) {
      setCommentText((prev) => prev + emote);
      return;
    }
    const start = el.selectionStart ?? commentText.length;
    const end = el.selectionEnd ?? commentText.length;
    const next = commentText.slice(0, start) + emote + commentText.slice(end);
    setCommentText(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + emote.length;
      el.setSelectionRange(pos, pos);
    });
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!commentText.trim()) return;
    onAddComment(post.id, commentText, replyingTo);
    setCommentText("");
    setReplyingTo(null);
  }

  function renderCommentBody(c, isReply) {
    const isPendingTemp = String(c.id).startsWith("temp-");
    const isCommentOwner = Boolean(
      !isPendingTemp && currentUser && c.userId && currentUser.id === c.userId
    );
    const canEditComment = Boolean(
      isCommentOwner && !currentUser?.isBanned && onEditComment
    );
    const canDeleteComment = Boolean(
      !isPendingTemp && (isCommentOwner || isAdmin) && onDeleteComment
    );
    const isEditingThis = editingCommentId === c.id;
    const isConfirmingDel = confirmDeleteCommentId === c.id;
    const hasCommentHistory = Boolean(
      c.editedAt || (Array.isArray(c.editHistory) && c.editHistory.length > 0)
    );

    return (
      <div className={`comment-item ${isReply ? "comment-item--reply" : ""}`}>
        <button
          type="button"
          className="comment-avatar-btn"
          onClick={() =>
            onViewProfile({
              userId: c.userId || null,
              name: c.author,
              avatarUrl: c.avatarUrl || null,
              avatarColor: c.avatarColor || "#2563eb",
            })
          }
          title={`Xem trang cá nhân ${c.author}`}
        >
          {c.avatarUrl ? (
            <img
              src={c.avatarUrl}
              alt={c.author}
              className={`comment-avatar comment-avatar--img ${isReply ? "comment-avatar--sm" : ""}`}
            />
          ) : (
            <div
              className={`comment-avatar ${isReply ? "comment-avatar--sm" : ""}`}
              style={c.avatarColor ? { background: c.avatarColor, color: "#ffffff" } : undefined}
              aria-hidden="true"
            >
              {getInitials(c.author)}
            </div>
          )}
        </button>
        <div className="comment-content-col">
          <div className="comment-bubble">
            <div className="comment-header">
              <button
                type="button"
                className="comment-author comment-author-btn"
                onClick={() =>
                  onViewProfile({
                    userId: c.userId || null,
                    name: c.author,
                    avatarUrl: c.avatarUrl || null,
                    avatarColor: c.avatarColor || "#2563eb",
                  })
                }
              >
                {c.author}
              </button>
              <span className="comment-time">{c.time}</span>
            </div>

            {isEditingThis ? (
              <form
                className="comment-edit-form"
                onSubmit={(e) => handleSaveCommentEdit(e, c)}
              >
                <input
                  ref={editCommentInputRef}
                  type="text"
                  className="comment-edit-input"
                  value={editCommentText}
                  onChange={(e) => setEditCommentText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") cancelEditComment();
                  }}
                  disabled={savingComment}
                  aria-label="Chỉnh sửa bình luận"
                />
                {commentEditError && <p className="form-error">{commentEditError}</p>}
                <div className="comment-edit-actions">
                  <button
                    type="submit"
                    className="chat-edit-save"
                    disabled={savingComment || !editCommentText.trim()}
                  >
                    {savingComment ? "Đang lưu..." : "Lưu"}
                  </button>
                  <button
                    type="button"
                    className="chat-edit-cancel"
                    onClick={cancelEditComment}
                    disabled={savingComment}
                  >
                    Hủy
                  </button>
                </div>
              </form>
            ) : (
              <p className="comment-text">
                {isReply && c.replyToAuthor && (
                  <span className="comment-reply-mention">@{c.replyToAuthor} </span>
                )}
                <RichText text={c.text} />
              </p>
            )}
          </div>

          <div className="comment-footer-actions">
            <button
              type="button"
              className="comment-reply-btn"
              onClick={() => startReply(c)}
            >
              Trả lời
            </button>

            {canEditComment && !isEditingThis && (
              <button
                type="button"
                className="comment-reply-btn"
                onClick={() => startEditComment(c)}
              >
                Chỉnh sửa
              </button>
            )}

            {canDeleteComment && !isEditingThis && (
              isConfirmingDel ? (
                <span className="comment-delete-confirm">
                  <span>Xóa?</span>
                  <button
                    type="button"
                    className="comment-reply-btn comment-reply-btn--danger"
                    onClick={() => handleConfirmDeleteComment(c.id)}
                  >
                    Xác nhận
                  </button>
                  <button
                    type="button"
                    className="comment-reply-btn"
                    onClick={() => setConfirmDeleteCommentId(null)}
                  >
                    Hủy
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="comment-reply-btn comment-reply-btn--danger"
                  onClick={() => setConfirmDeleteCommentId(c.id)}
                >
                  Xóa
                </button>
              )
            )}

            {hasCommentHistory && (
              <button
                type="button"
                className="comment-reply-btn comment-history-btn"
                onClick={() => openCommentHistory(c)}
                title="Xem lịch sử chỉnh sửa bình luận"
              >
                Đã chỉnh sửa
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <article
      id={`post-${post.id}`}
      className={`post-card ${isHighlighted ? "post-card--highlighted" : ""}`}
    >
      <div className="post-meta">
        <div className="post-author">
          <button
            type="button"
            className="post-author-avatar-btn"
            onClick={() =>
              onViewProfile({
                userId: post.userId || null,
                name: post.author,
                avatarUrl: post.authorAvatarUrl || null,
                avatarColor: avatarBg,
              })
            }
            title={`Xem thông tin ${post.author}`}
          >
            {post.authorAvatarUrl ? (
              <img
                src={post.authorAvatarUrl}
                alt={post.author}
                className="avatar avatar--img"
              />
            ) : (
              <div className="avatar" style={{ background: avatarBg }} aria-hidden="true">
                {getInitials(post.author)}
              </div>
            )}
          </button>
          <div className="post-author-info">
            <button
              type="button"
              className="post-author-name-btn"
              onClick={() =>
                onViewProfile({
                  userId: post.userId || null,
                  name: post.author,
                  avatarUrl: post.authorAvatarUrl || null,
                  avatarColor: avatarBg,
                })
              }
            >
              <strong>{post.author}</strong>
            </button>
            <div className="post-time-row">
              <span className="post-time">{post.time}</span>
              {hasPostEditHistory && (
                <>
                  <span className="post-time-dot" aria-hidden="true">·</span>
                  <button
                    type="button"
                    className="edited-history-btn"
                    onClick={openPostHistory}
                    title="Xem lịch sử chỉnh sửa bài viết"
                  >
                    Đã chỉnh sửa
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="post-meta-right">
          {post.topic && <span className="topic-badge">{post.topic}</span>}

          {hasPostMenu && (
            <div className="post-menu-wrap" ref={postMenuRef}>
              <button
                type="button"
                className={`post-more-btn ${postMenuOpen ? "post-more-btn--open" : ""}`}
                onClick={() => {
                  setPostMenuOpen((v) => !v);
                  setConfirmDeletePost(false);
                }}
                aria-label="Tùy chọn bài viết"
                aria-expanded={postMenuOpen}
                title="Tùy chọn bài viết"
              >
                ⋮
              </button>

              {postMenuOpen && (
                <div className="post-action-menu" role="menu">
                  {canEditPost && (
                    <button
                      type="button"
                      role="menuitem"
                      className="post-action-menu-item"
                      onClick={startEditPost}
                    >
                      Chỉnh sửa
                    </button>
                  )}

                  {canDeletePost && (
                    confirmDeletePost ? (
                      <div className="post-delete-confirm">
                        <span>Xóa bài viết?</span>
                        <div className="post-delete-confirm-btns">
                          <button
                            type="button"
                            className="post-confirm-del-btn"
                            onClick={handleConfirmDeletePost}
                            disabled={deletingPost}
                          >
                            {deletingPost ? "Đang xóa..." : "Xác nhận"}
                          </button>
                          <button
                            type="button"
                            className="post-confirm-cancel-btn"
                            onClick={() => setConfirmDeletePost(false)}
                            disabled={deletingPost}
                          >
                            Hủy
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        role="menuitem"
                        className="post-action-menu-item post-action-menu-item--danger"
                        onClick={() => setConfirmDeletePost(true)}
                      >
                        Xóa bài viết
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {editingPost ? (
        <form className="post-edit-form" onSubmit={handleSavePostEdit}>
          <div className="post-edit-head">
            <select
              className="topic-select post-edit-topic"
              value={editPostTopic}
              onChange={(e) => setEditPostTopic(e.target.value)}
              aria-label="Chủ đề bài viết"
              disabled={savingPost}
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <EmotePicker onSelect={insertEditPostEmote} align="right" label="😀" />
          </div>
          <textarea
            ref={editPostTextareaRef}
            className="post-edit-textarea"
            rows={4}
            value={editPostContent}
            onChange={(e) => setEditPostContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") cancelEditPost();
            }}
            placeholder="Chỉnh sửa nội dung bài viết..."
            disabled={savingPost}
          />
          {postEditError && <p className="form-error">{postEditError}</p>}
          <div className="post-edit-actions">
            <button
              type="button"
              className="mini-action-btn"
              onClick={cancelEditPost}
              disabled={savingPost}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="mini-action-btn mini-action-btn--primary"
              disabled={savingPost}
            >
              {savingPost ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </div>
        </form>
      ) : (
        content && (
          <div className="post-content-wrap">
            <p className="post-content" style={customTextStyle}>
              <RichText
                text={expanded || !isLongPost ? content : sliceSafePreview(content, 120)}
              />
            </p>
            {isLongPost && (
              <button
                type="button"
                className="read-more-btn"
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? "Thu gọn" : "Xem thêm"}
              </button>
            )}
          </div>
        )
      )}

      {mediaList.length > 0 && (
        <div className={`post-media-grid ${mediaList.length === 1 ? "post-media-grid--single" : ""}`}>
          {mediaList.map((item, idx) =>
            item.type === "video" ? (
              <div key={`${item.url}-${idx}`} className="post-image-wrap post-video-wrap">
                <video
                  src={item.url}
                  className="post-video"
                  controls
                  playsInline
                  preload="metadata"
                />
              </div>
            ) : (
              <button
                key={`${item.url}-${idx}`}
                type="button"
                className="post-image-wrap post-image-btn"
                onClick={() => onViewImage(item.url)}
                title="Nhấn để xem ảnh đầy đủ"
              >
                <img
                  src={item.url}
                  alt={`Ảnh bài viết của ${post.author}`}
                  className="post-image"
                  loading="lazy"
                />
              </button>
            )
          )}
        </div>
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

      <div className="post-actions">
        <div className="post-stats">
          <span className="like-count">
            <span className="thumb-dot" aria-hidden="true">
              <ThumbUpIcon filled={post.liked} />
            </span>
            {post.likes} lượt thích
          </span>
          <span className="stat-dot" aria-hidden="true">·</span>
          <span className="comment-count">{post.comments.length} bình luận</span>
        </div>

        <div className="action-buttons">
          <button
            type="button"
            className={`comment-toggle-btn ${commentsOpen ? "comment-toggle-btn--active" : ""}`}
            onClick={() => setShowComments((prev) => !prev)}
            aria-expanded={commentsOpen}
          >
            <CommentIcon />
            Bình luận
          </button>
          <button
            type="button"
            className={`like-btn ${post.liked ? "like-btn--liked" : ""}`}
            onClick={() => onLike(post.id)}
            aria-pressed={post.liked}
          >
            <ThumbUpIcon filled={post.liked} />
            {post.liked ? "Đã thích" : "Thích"}
          </button>
        </div>
      </div>

      {commentsOpen && (
        <div className="comments-section">
          {post.comments.length === 0 ? (
            <p className="comments-empty">Chưa có bình luận nào.</p>
          ) : (
            <ul className="comments-list">
              {topLevelComments.map((c) => {
                const replies = repliesByParent.get(String(c.id)) || [];
                return (
                  <li key={c.id} className="comment-thread">
                    {renderCommentBody(c, false)}
                    {replies.length > 0 && (
                      <ul className="comment-replies-list">
                        {replies.map((reply) => (
                          <li key={reply.id}>
                            {renderCommentBody(reply, true)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {currentUser ? (
            <div className="comment-composer-wrap">
              {replyingTo && (
                <div className="replying-banner">
                  <span>
                    Đang trả lời <strong>{replyingTo.replyToAuthor}</strong>
                  </span>
                  <button
                    type="button"
                    className="replying-cancel-btn"
                    onClick={() => setReplyingTo(null)}
                    aria-label="Hủy trả lời"
                  >
                    ✕
                  </button>
                </div>
              )}
              <form className="comment-form" onSubmit={handleSubmit}>
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.displayName}
                    className="comment-avatar comment-avatar--img"
                  />
                ) : (
                  <div
                    className="comment-avatar"
                    style={
                      currentUser.avatarColor
                        ? { background: currentUser.avatarColor, color: "#ffffff" }
                        : undefined
                    }
                    aria-hidden="true"
                  >
                    {getInitials(currentUser.displayName)}
                  </div>
                )}
                <input
                  ref={commentInputRef}
                  type="text"
                  className="comment-input"
                  placeholder={
                    replyingTo
                      ? `Trả lời ${replyingTo.replyToAuthor}...`
                      : `Viết bình luận với tư cách ${currentUser.displayName}...`
                  }
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  aria-label={replyingTo ? `Trả lời ${replyingTo.replyToAuthor}` : "Viết bình luận"}
                />
                <EmotePicker onSelect={insertCommentEmote} align="right" label="😀" />
                <button
                  type="submit"
                  className="comment-submit-btn"
                  disabled={!commentText.trim()}
                >
                  Gửi
                </button>
              </form>
            </div>
          ) : (
            <button
              type="button"
              className="comment-login-prompt"
              onClick={onRequireAuth}
            >
              Đăng nhập để bình luận bài viết này
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export default PostCard;
