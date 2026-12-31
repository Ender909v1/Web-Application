import { useState } from "react";

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatShortTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function FriendsSidebar({
  currentUser,
  conversations = [],
  totalUnreadCount = 0,
  activeChatUserId,
  mobileOpen = false,
  onCloseMobile,
  onOpenChat,
  onOpenPeople,
  onOpenAuth,
}) {
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();
  const filteredConversations = conversations.filter(({ peer, lastMessage }) => {
    if (!query) return true;
    return (
      (peer.display_name || "").toLowerCase().includes(query) ||
      (lastMessage?.content || "").toLowerCase().includes(query)
    );
  });

  return (
    <>
      {mobileOpen && (
        <div
          className="right-sidebar-overlay"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`right-sidebar ${mobileOpen ? "right-sidebar--open" : ""}`}
        aria-label="Tin nhắn"
      >
        <div className="right-sidebar-sticky-head">
          <div className="right-sidebar-title-row">
            <div className="right-sidebar-heading">
              <h3>Tin nhắn</h3>
              {totalUnreadCount > 0 && (
                <span
                  className="chat-total-unread-badge"
                  aria-label={`${totalUnreadCount} tin nhắn chưa đọc`}
                >
                  {totalUnreadCount > 99 ? "99+" : totalUnreadCount}
                </span>
              )}
            </div>
            <button
              type="button"
              className="right-sidebar-close"
              onClick={onCloseMobile}
              aria-label="Đóng tin nhắn"
            >
              ✕
            </button>
          </div>

          <input
            type="text"
            className="right-search-input"
            placeholder="Tìm cuộc trò chuyện..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Tìm tin nhắn"
          />
        </div>

        <div className="right-sidebar-scroll">
          {!currentUser ? (
            <div className="right-empty-box">
              <p>Đăng nhập để xem và gửi tin nhắn nhanh.</p>
              <button
                type="button"
                className="toolbar-btn toolbar-btn--primary"
                onClick={() => {
                  onCloseMobile?.();
                  onOpenAuth();
                }}
              >
                Đăng nhập
              </button>
            </div>
          ) : conversations.length === 0 ? (
            <div className="right-empty-box">
              <p>Chưa có cuộc trò chuyện nào.</p>
              <button
                type="button"
                className="toolbar-btn"
                onClick={() => {
                  onCloseMobile?.();
                  onOpenPeople();
                }}
              >
                Tìm bạn ở mục Mọi người
              </button>
            </div>
          ) : filteredConversations.length === 0 ? (
            <p className="right-empty-hint">Không tìm thấy cuộc trò chuyện phù hợp.</p>
          ) : (
            <ul className="friends-list">
              {filteredConversations.map(({ peer, lastMessage, unreadCount }) => {
                const isChatting = activeChatUserId === peer.id;
                const hasUnread = unreadCount > 0;
                const preview = lastMessage
                  ? `${lastMessage.sender_id === currentUser.id ? "Bạn: " : ""}${lastMessage.content}`
                  : peer.bio || "Nhấn để nhắn tin";

                return (
                  <li key={peer.id}>
                    <button
                      type="button"
                      className={`friend-row-btn ${isChatting ? "friend-row-btn--active" : ""} ${hasUnread ? "friend-row-btn--unread" : ""}`}
                      onClick={() => {
                        onOpenChat(peer);
                        onCloseMobile?.();
                      }}
                      title={`Nhắn tin với ${peer.display_name}`}
                    >
                      {peer.avatar_url ? (
                        <img
                          src={peer.avatar_url}
                          alt={peer.display_name}
                          className="friend-avatar friend-avatar--img"
                        />
                      ) : (
                        <span
                          className="friend-avatar"
                          style={{ background: peer.avatar_color || "#2563eb" }}
                        >
                          {getInitials(peer.display_name)}
                        </span>
                      )}
                      <span className="friend-row-meta">
                        <span className="friend-row-top">
                          <strong>{peer.display_name}</strong>
                          {lastMessage?.created_at && (
                            <span className="friend-row-time">
                              {formatShortTime(lastMessage.created_at)}
                            </span>
                          )}
                        </span>
                        <small>{preview}</small>
                      </span>
                      {hasUnread ? (
                        <span
                          className="chat-unread-badge"
                          aria-label={`${unreadCount} tin nhắn chưa đọc`}
                        >
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      ) : (
                        <span className="friend-chat-icon" aria-hidden="true">💬</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}

export default FriendsSidebar;
