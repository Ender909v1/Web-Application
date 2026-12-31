import { useState } from "react";

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function FriendsSidebar({
  currentUser,
  friends,
  activeChatUserId,
  mobileOpen = false,
  onCloseMobile,
  onOpenChat,
  onOpenPeople,
  onOpenAuth,
}) {
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();
  const filteredFriends = friends.filter((f) =>
    (f.display_name || "").toLowerCase().includes(query)
  );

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
        aria-label="Danh sách bạn bè"
      >
        <div className="right-sidebar-sticky-head">
          <div className="right-sidebar-title-row">
            <h3>Bạn bè ({friends.length})</h3>
            <button
              type="button"
              className="right-sidebar-close"
              onClick={onCloseMobile}
              aria-label="Đóng danh sách bạn bè"
            >
              ✕
            </button>
          </div>

          <input
            type="text"
            className="right-search-input"
            placeholder="Tìm bạn bè..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Tìm bạn bè"
          />
        </div>

        <div className="right-sidebar-scroll">
          {!currentUser ? (
            <div className="right-empty-box">
              <p>Đăng nhập để kết bạn và nhắn tin nhanh.</p>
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
          ) : friends.length === 0 ? (
            <div className="right-empty-box">
              <p>Chưa có bạn bè nào.</p>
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
          ) : filteredFriends.length === 0 ? (
            <p className="right-empty-hint">Không tìm thấy bạn phù hợp.</p>
          ) : (
            <ul className="friends-list">
              {filteredFriends.map((friend) => {
                const isChatting = activeChatUserId === friend.id;
                return (
                  <li key={friend.id}>
                    <button
                      type="button"
                      className={`friend-row-btn ${isChatting ? "friend-row-btn--active" : ""}`}
                      onClick={() => {
                        onOpenChat(friend);
                        onCloseMobile?.();
                      }}
                      title={`Nhắn tin với ${friend.display_name}`}
                    >
                      {friend.avatar_url ? (
                        <img
                          src={friend.avatar_url}
                          alt={friend.display_name}
                          className="friend-avatar friend-avatar--img"
                        />
                      ) : (
                        <span
                          className="friend-avatar"
                          style={{ background: friend.avatar_color || "#2563eb" }}
                        >
                          {getInitials(friend.display_name)}
                        </span>
                      )}
                      <span className="friend-row-meta">
                        <strong>{friend.display_name}</strong>
                        <small>{friend.bio || "Nhấn để nhắn tin"}</small>
                      </span>
                      <span className="friend-chat-icon" aria-hidden="true">💬</span>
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
