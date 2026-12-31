import { useState } from "react";

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function PeopleView({
  currentUser,
  profiles,
  friendships,
  followingIds,
  onToggleFollow,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onRemoveFriendship,
  onViewProfile,
  onStartChat,
  onOpenAuth,
}) {
  const [query, setQuery] = useState("");
  const [chatWarning, setChatWarning] = useState("");

  const others = profiles.filter((p) => !currentUser || p.id !== currentUser.id);
  const q = query.trim().toLowerCase();
  const filtered = others.filter(
    (p) =>
      (p.display_name || "").toLowerCase().includes(q) ||
      (p.bio || "").toLowerCase().includes(q)
  );

  function getRelation(userId) {
    if (!currentUser) return { state: "none", row: null };
    const row = friendships.find(
      (f) =>
        (f.requester_id === currentUser.id && f.addressee_id === userId) ||
        (f.addressee_id === currentUser.id && f.requester_id === userId)
    );
    if (!row) return { state: "none", row: null };
    if (row.status === "accepted") return { state: "friends", row };
    if (row.requester_id === currentUser.id) return { state: "outgoing", row };
    return { state: "incoming", row };
  }

  const incomingRequests = currentUser
    ? friendships
        .filter((f) => f.addressee_id === currentUser.id && f.status === "pending")
        .map((f) => ({
          friendship: f,
          profile: profiles.find((p) => p.id === f.requester_id),
        }))
        .filter((item) => item.profile)
    : [];

  return (
    <section className="panel-view">
      <div className="panel-head">
        <h2>Mọi người ({others.length})</h2>
        <p className="panel-sub">Tìm bạn, theo dõi và gửi lời mời kết bạn.</p>
      </div>

      {!currentUser && (
        <div className="panel-notice">
          <span>Đăng nhập để kết bạn, theo dõi và nhắn tin.</span>
          <button type="button" className="toolbar-btn toolbar-btn--primary" onClick={onOpenAuth}>
            Đăng nhập
          </button>
        </div>
      )}

      {incomingRequests.length > 0 && (
        <div className="requests-box">
          <h3>Lời mời kết bạn ({incomingRequests.length})</h3>
          <div className="people-list">
            {incomingRequests.map(({ friendship, profile }) => (
              <div key={friendship.id} className="person-card">
                <button
                  type="button"
                  className="person-info-btn"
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
                    <img src={profile.avatar_url} alt={profile.display_name} className="avatar avatar--img" />
                  ) : (
                    <span className="avatar" style={{ background: profile.avatar_color || "#2563eb" }}>
                      {getInitials(profile.display_name)}
                    </span>
                  )}
                  <span className="person-meta">
                    <strong>{profile.display_name}</strong>
                    <small>{profile.bio || "Muốn kết bạn với bạn"}</small>
                  </span>
                </button>
                <div className="person-actions">
                  <button
                    type="button"
                    className="admin-ok-btn"
                    onClick={() => onAcceptFriendRequest(friendship.id)}
                  >
                    Chấp nhận
                  </button>
                  <button
                    type="button"
                    className="admin-del-btn"
                    onClick={() => onRemoveFriendship(friendship.id)}
                  >
                    Từ chối
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <input
        type="text"
        className="view-search-input"
        placeholder="Tìm theo tên hoặc giới thiệu..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Tìm mọi người"
      />

      {chatWarning && <p className="api-error">{chatWarning}</p>}

      {filtered.length === 0 ? (
        <p className="empty-feed">Không tìm thấy người dùng nào.</p>
      ) : (
        <div className="people-list">
          {filtered.map((person) => {
            const rel = getRelation(person.id);
            const isFollowing = followingIds.has(person.id);
            const canChat = rel.state === "friends" || person.allow_stranger_dm !== false;

            return (
              <div key={person.id} className="person-card">
                <button
                  type="button"
                  className="person-info-btn"
                  onClick={() =>
                    onViewProfile({
                      userId: person.id,
                      name: person.display_name,
                      avatarUrl: person.avatar_url,
                      avatarColor: person.avatar_color,
                    })
                  }
                >
                  {person.avatar_url ? (
                    <img src={person.avatar_url} alt={person.display_name} className="avatar avatar--img" />
                  ) : (
                    <span className="avatar" style={{ background: person.avatar_color || "#2563eb" }}>
                      {getInitials(person.display_name)}
                    </span>
                  )}
                  <span className="person-meta">
                    <strong>
                      {person.display_name}
                      {person.role === "admin" && <span className="admin-pill"> ADMIN</span>}
                    </strong>
                    <small>{person.bio || "Thành viên Letters Social Mini"}</small>
                  </span>
                </button>

                <div className="person-actions">
                  <button
                    type="button"
                    className={`mini-action-btn ${isFollowing ? "mini-action-btn--active" : ""}`}
                    onClick={() => onToggleFollow(person.id)}
                  >
                    {isFollowing ? "Đang theo dõi" : "+ Theo dõi"}
                  </button>

                  {rel.state === "none" && (
                    <button
                      type="button"
                      className="mini-action-btn mini-action-btn--primary"
                      onClick={() => onSendFriendRequest(person.id)}
                    >
                      Kết bạn
                    </button>
                  )}
                  {rel.state === "outgoing" && (
                    <button
                      type="button"
                      className="mini-action-btn"
                      onClick={() => onRemoveFriendship(rel.row.id)}
                    >
                      Đã gửi lời mời
                    </button>
                  )}
                  {rel.state === "incoming" && (
                    <button
                      type="button"
                      className="admin-ok-btn"
                      onClick={() => onAcceptFriendRequest(rel.row.id)}
                    >
                      Chấp nhận
                    </button>
                  )}
                  {rel.state === "friends" && (
                    <button
                      type="button"
                      className="mini-action-btn mini-action-btn--friend"
                      onClick={() => onRemoveFriendship(rel.row.id)}
                      title="Nhấn để hủy kết bạn"
                    >
                      ✓ Bạn bè
                    </button>
                  )}

                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={() => {
                      if (!currentUser) {
                        onOpenAuth();
                        return;
                      }
                      if (!canChat) {
                        setChatWarning("You can't chat with this person");
                        return;
                      }
                      setChatWarning("");
                      onStartChat(person);
                    }}
                  >
                    Nhắn tin
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default PeopleView;
