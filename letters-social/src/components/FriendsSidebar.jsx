import { useState } from "react";

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function FriendsSidebar({
  currentUser,
  friends,
  incomingRequests = [],
  activeChatUserId,
  onOpenChat,
  onAcceptFriendRequest,
  onRemoveFriendship,
  onViewProfile,
  onOpenPeople,
  onOpenAuth,
}) {
  const [search, setSearch] = useState("");
  const [rightTab, setRightTab] = useState("friends"); // "friends" | "requests"

  const query = search.trim().toLowerCase();
  const filteredFriends = friends.filter((f) =>
    (f.display_name || "").toLowerCase().includes(query)
  );
  const filteredRequests = incomingRequests.filter(({ profile }) =>
    (profile.display_name || "").toLowerCase().includes(query)
  );

  return (
    <aside className="right-sidebar" aria-label="Bạn bè và lời mời">
      <div className="right-sidebar-sticky-head">
        <div className="right-sidebar-title-row">
          <h3>
            {rightTab === "friends"
              ? `Bạn bè (${friends.length})`
              : `Lời mời (${incomingRequests.length})`}
          </h3>
        </div>

        <input
          type="text"
          className="right-search-input"
          placeholder={
            rightTab === "friends" ? "Tìm bạn bè..." : "Tìm lời mời..."
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label={rightTab === "friends" ? "Tìm bạn bè" : "Tìm lời mời"}
        />

        <div className="right-tabs" role="tablist" aria-label="Chuyển mục bên phải">
          <button
            type="button"
            role="tab"
            aria-selected={rightTab === "friends"}
            className={`right-tab-btn ${rightTab === "friends" ? "right-tab-btn--active" : ""}`}
            onClick={() => setRightTab("friends")}
          >
            Bạn bè
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={rightTab === "requests"}
            className={`right-tab-btn ${rightTab === "requests" ? "right-tab-btn--active" : ""}`}
            onClick={() => setRightTab("requests")}
          >
            Lời mời
            {incomingRequests.length > 0 && (
              <span className="right-tab-badge">
                {incomingRequests.length > 99 ? "99+" : incomingRequests.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="right-sidebar-scroll">
        {!currentUser ? (
          <div className="right-empty-box">
            <p>Đăng nhập để kết bạn và nhắn tin nhanh.</p>
            <button type="button" className="toolbar-btn toolbar-btn--primary" onClick={onOpenAuth}>
              Đăng nhập
            </button>
          </div>
        ) : rightTab === "friends" ? (
          friends.length === 0 ? (
            <div className="right-empty-box">
              <p>Chưa có bạn bè nào.</p>
              <button type="button" className="toolbar-btn" onClick={onOpenPeople}>
                Tìm bạn ở mục People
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
                      onClick={() => onOpenChat(friend)}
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
          )
        ) : incomingRequests.length === 0 ? (
          <div className="right-empty-box">
            <p>Không có lời mời kết bạn nào.</p>
            <button type="button" className="toolbar-btn" onClick={onOpenPeople}>
              Khám phá ở People
            </button>
          </div>
        ) : filteredRequests.length === 0 ? (
          <p className="right-empty-hint">Không tìm thấy lời mời phù hợp.</p>
        ) : (
          <ul className="right-requests-list">
            {filteredRequests.map(({ friendship, profile }) => (
              <li key={friendship.id} className="right-request-item">
                <button
                  type="button"
                  className="right-request-user"
                  onClick={() =>
                    onViewProfile({
                      userId: profile.id,
                      name: profile.display_name,
                      avatarUrl: profile.avatar_url,
                      avatarColor: profile.avatar_color,
                    })
                  }
                >
                  {profile.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.display_name}
                      className="friend-avatar friend-avatar--img"
                    />
                  ) : (
                    <span
                      className="friend-avatar"
                      style={{ background: profile.avatar_color || "#2563eb" }}
                    >
                      {getInitials(profile.display_name)}
                    </span>
                  )}
                  <span className="friend-row-meta">
                    <strong>{profile.display_name}</strong>
                    <small>Muốn kết bạn</small>
                  </span>
                </button>
                <div className="right-request-actions">
                  <button
                    type="button"
                    className="right-req-accept"
                    onClick={() => onAcceptFriendRequest(friendship.id)}
                  >
                    Chấp nhận
                  </button>
                  <button
                    type="button"
                    className="right-req-decline"
                    onClick={() => onRemoveFriendship(friendship.id)}
                  >
                    Từ chối
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

export default FriendsSidebar;
