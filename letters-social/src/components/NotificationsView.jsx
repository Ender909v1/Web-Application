import { useState } from "react";

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatNotifTime(dateInput) {
  if (!dateInput) return "Vừa xong";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "Vừa xong";
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Vừa xong";
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${min} · ${dd}/${mm}`;
}

function NotifTypeBadge({ type }) {
  switch (type) {
    case "like":
      return (
        <span className="notif-type-dot notif-type-dot--like" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor">
            <path d="M2 21h4V9H2v12zm20-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L13.17 1 7.59 6.59C7.22 6.95 7 7.45 7 8v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-1z" />
          </svg>
        </span>
      );
    case "comment":
      return (
        <span className="notif-type-dot notif-type-dot--comment" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10Z" />
          </svg>
        </span>
      );
    case "reply":
      return (
        <span className="notif-type-dot notif-type-dot--reply" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 14 4 9 9 4" />
            <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
          </svg>
        </span>
      );
    case "follow":
      return (
        <span className="notif-type-dot notif-type-dot--follow" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor">
            <path d="m12 2.7 2.9 5.88 6.5.94-4.7 4.58 1.11 6.47L12 17.52l-5.81 3.05 1.11-6.47-4.7-4.58 6.5-.94L12 2.7Z" />
          </svg>
        </span>
      );
    case "friend_request":
    case "friend_accepted":
    default:
      return (
        <span className="notif-type-dot notif-type-dot--friend" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor">
            <circle cx="12" cy="8" r="4" />
            <path d="M4.5 20.5c0-3.8 3.4-6.5 7.5-6.5s7.5 2.7 7.5 6.5a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1Z" />
          </svg>
        </span>
      );
  }
}

function getActionText(type) {
  switch (type) {
    case "like":
      return "đã thích bài viết của bạn";
    case "comment":
      return "đã bình luận bài viết của bạn";
    case "reply":
      return "đã trả lời bình luận của bạn";
    case "follow":
      return "đã bắt đầu theo dõi bạn";
    case "friend_request":
      return "đã gửi lời mời kết bạn cho bạn";
    case "friend_accepted":
      return "đã chấp nhận lời mời kết bạn của bạn";
    default:
      return "đã tương tác với bạn";
  }
}

function NotificationsView({
  currentUser,
  notifications,
  profiles,
  posts,
  onMarkRead,
  onMarkAllRead,
  onDeleteNotification,
  onOpenPost,
  onViewProfile,
  onOpenFriendRequests,
  onOpenAuth,
}) {
  const [filterMode, setFilterMode] = useState("all"); // "all" | "unread"

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const visibleItems =
    filterMode === "unread"
      ? notifications.filter((n) => !n.is_read)
      : notifications;

  function resolveActor(notif) {
    const live = notif.actor_id
      ? profiles.find((p) => p.id === notif.actor_id)
      : null;
    return {
      userId: notif.actor_id || null,
      name: live?.display_name || notif.actor_name || "Thành viên",
      avatarUrl: live?.avatar_url ?? notif.actor_avatar_url ?? null,
      avatarColor: live?.avatar_color || notif.actor_avatar_color || "#2563eb",
    };
  }

  function handleActivateNotification(notif, actor) {
    if (!notif.is_read) {
      onMarkRead(notif.id);
    }
    if (
      (notif.type === "like" || notif.type === "comment" || notif.type === "reply") &&
      notif.post_id
    ) {
      const targetPost = posts.find((p) => String(p.id) === String(notif.post_id));
      if (targetPost) {
        onOpenPost(targetPost.id, {
          openComments: notif.type === "comment" || notif.type === "reply",
        });
        return;
      }
    }
    if (notif.type === "friend_request") {
      onOpenFriendRequests();
      return;
    }
    if (actor.userId) {
      onViewProfile(actor);
    }
  }

  return (
    <section className="panel-view">
      <div className="panel-head notif-head-row">
        <div>
          <h2>
            Thông báo
            {unreadCount > 0 && (
              <span className="notif-head-count">{unreadCount} mới</span>
            )}
          </h2>
          <p className="panel-sub">
            Lượt thích, bình luận, theo dõi và lời mời kết bạn của bạn.
          </p>
        </div>

        {currentUser && unreadCount > 0 && (
          <button
            type="button"
            className="mini-action-btn mini-action-btn--active"
            onClick={onMarkAllRead}
          >
            Đánh dấu tất cả đã xem
          </button>
        )}
      </div>

      {!currentUser ? (
        <div className="panel-notice">
          <span>Đăng nhập để xem thông báo lượt thích, bình luận và kết bạn.</span>
          <button
            type="button"
            className="toolbar-btn toolbar-btn--primary"
            onClick={onOpenAuth}
          >
            Đăng nhập
          </button>
        </div>
      ) : (
        <>
          <div className="sub-tabs" role="tablist" aria-label="Lọc thông báo">
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === "all"}
              className={`sub-tab-btn ${filterMode === "all" ? "sub-tab-btn--active" : ""}`}
              onClick={() => setFilterMode("all")}
            >
              Tất cả ({notifications.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === "unread"}
              className={`sub-tab-btn ${filterMode === "unread" ? "sub-tab-btn--active" : ""}`}
              onClick={() => setFilterMode("unread")}
            >
              Chưa xem ({unreadCount})
            </button>
          </div>

          {visibleItems.length === 0 ? (
            <p className="empty-feed">
              {filterMode === "unread"
                ? "Bạn đã xem hết tất cả thông báo."
                : "Chưa có thông báo nào."}
            </p>
          ) : (
            <div className="notif-list">
              {visibleItems.map((notif) => {
                const actor = resolveActor(notif);
                const snippet = notif.message?.trim();

                return (
                  <article
                    key={notif.id}
                    className={`notif-card ${!notif.is_read ? "notif-card--unread" : ""}`}
                  >
                    <button
                      type="button"
                      className="notif-avatar-btn"
                      onClick={() => {
                        if (!notif.is_read) onMarkRead(notif.id);
                        if (actor.userId) onViewProfile(actor);
                      }}
                      title={`Xem trang cá nhân ${actor.name}`}
                    >
                      {actor.avatarUrl ? (
                        <img
                          src={actor.avatarUrl}
                          alt={actor.name}
                          className="avatar avatar--img"
                        />
                      ) : (
                        <span
                          className="avatar"
                          style={{ background: actor.avatarColor }}
                        >
                          {getInitials(actor.name)}
                        </span>
                      )}
                      <NotifTypeBadge type={notif.type} />
                    </button>

                    <button
                      type="button"
                      className="notif-body-btn"
                      onClick={() => handleActivateNotification(notif, actor)}
                    >
                      <div className="notif-text-line">
                        <strong>{actor.name}</strong> {getActionText(notif.type)}
                        {!notif.is_read && (
                          <span className="notif-new-badge">Mới</span>
                        )}
                      </div>

                      {snippet && (
                        <p className="notif-snippet">“{snippet}”</p>
                      )}

                      <span className="notif-time">
                        {formatNotifTime(notif.created_at)}
                      </span>
                    </button>

                    <div className="notif-item-actions">
                      {!notif.is_read && (
                        <button
                          type="button"
                          className="notif-read-btn"
                          onClick={() => onMarkRead(notif.id)}
                          title="Đánh dấu đã xem"
                        >
                          Đã xem
                        </button>
                      )}
                      <button
                        type="button"
                        className="notif-del-btn"
                        onClick={() => onDeleteNotification(notif.id)}
                        aria-label="Xóa thông báo"
                        title="Xóa thông báo"
                      >
                        ✕
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default NotificationsView;
