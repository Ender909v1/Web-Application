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
  followerCounts = {},
  subTab = "all",
  onChangeSubTab,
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

  function matchesQuery(profile) {
    if (!q) return true;
    return (
      (profile.display_name || "").toLowerCase().includes(q) ||
      (profile.bio || "").toLowerCase().includes(q)
    );
  }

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

  const friendsList = currentUser
    ? friendships
        .filter((f) => f.status === "accepted")
        .map((f) => {
          const otherId = f.requester_id === currentUser.id ? f.addressee_id : f.requester_id;
          return {
            friendship: f,
            profile: profiles.find((p) => p.id === otherId),
          };
        })
        .filter((item) => item.profile)
    : [];

  const incomingRequests = currentUser
    ? friendships
        .filter((f) => f.addressee_id === currentUser.id && f.status === "pending")
        .map((f) => ({
          friendship: f,
          profile: profiles.find((p) => p.id === f.requester_id),
        }))
        .filter((item) => item.profile)
    : [];

  const outgoingRequests = currentUser
    ? friendships
        .filter((f) => f.requester_id === currentUser.id && f.status === "pending")
        .map((f) => ({
          friendship: f,
          profile: profiles.find((p) => p.id === f.addressee_id),
        }))
        .filter((item) => item.profile)
    : [];

  const filteredAll = others.filter(matchesQuery);
  const filteredFriends = friendsList.filter(({ profile }) => matchesQuery(profile));
  const filteredIncoming = incomingRequests.filter(({ profile }) => matchesQuery(profile));
  const filteredOutgoing = outgoingRequests.filter(({ profile }) => matchesQuery(profile));

  return (
    <section className="panel-view">
      <div className="panel-head">
        <h2>Mọi người ({others.length})</h2>
        <p className="panel-sub">Tìm bạn, theo dõi và quản lý lời mời kết bạn.</p>
      </div>

      {!currentUser && (
        <div className="panel-notice">
          <span>Đăng nhập để kết bạn, theo dõi và nhắn tin.</span>
          <button type="button" className="toolbar-btn toolbar-btn--primary" onClick={onOpenAuth}>
            Đăng nhập
          </button>
        </div>
      )}

      <div className="sub-tabs" role="tablist" aria-label="Danh mục mọi người">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "all"}
          className={`sub-tab-btn ${subTab === "all" ? "sub-tab-btn--active" : ""}`}
          onClick={() => onChangeSubTab("all")}
        >
          Tất cả ({others.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "friends"}
          className={`sub-tab-btn ${subTab === "friends" ? "sub-tab-btn--active" : ""}`}
          onClick={() => onChangeSubTab("friends")}
        >
          Bạn bè ({friendsList.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "incoming"}
          className={`sub-tab-btn ${subTab === "incoming" ? "sub-tab-btn--active" : ""}`}
          onClick={() => onChangeSubTab("incoming")}
        >
          Lời mời đến ({incomingRequests.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "outgoing"}
          className={`sub-tab-btn ${subTab === "outgoing" ? "sub-tab-btn--active" : ""}`}
          onClick={() => onChangeSubTab("outgoing")}
        >
          Đang gửi lời mời ({outgoingRequests.length})
        </button>
      </div>

      <input
        type="text"
        className="view-search-input"
        placeholder="Tìm theo tên hoặc giới thiệu..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Tìm mọi người"
      />

      {chatWarning && <p className="api-error">{chatWarning}</p>}

      {subTab === "friends" && (
        filteredFriends.length === 0 ? (
          <p className="empty-feed">
            {friendsList.length === 0
              ? "Bạn chưa có bạn bè nào."
              : "Không tìm thấy bạn bè phù hợp."}
          </p>
        ) : (
          <div className="people-list">
            {filteredFriends.map(({ friendship, profile }) => {
              const isFollowing = followingIds.has(profile.id);
              return (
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
                      <span className="person-name-line">
                        <strong>
                          {profile.display_name}
                          {profile.role === "admin" && <span className="admin-pill"> ADMIN</span>}
                        </strong>
                        <span className="person-follow-count">
                          {followerCounts[profile.id] || 0} người theo dõi
                        </span>
                      </span>
                      <small>{profile.bio || "Thành viên Letters Social Mini"}</small>
                    </span>
                  </button>
                  <div className="person-actions">
                    <button
                      type="button"
                      className={`mini-action-btn ${isFollowing ? "mini-action-btn--active" : ""}`}
                      onClick={() => onToggleFollow(profile.id)}
                    >
                      {isFollowing ? "Đang theo dõi" : "+ Theo dõi"}
                    </button>
                    <button
                      type="button"
                      className="mini-action-btn mini-action-btn--primary"
                      onClick={() => {
                        setChatWarning("");
                        onStartChat(profile);
                      }}
                    >
                      Nhắn tin
                    </button>
                    <button
                      type="button"
                      className="mini-action-btn mini-action-btn--friend"
                      onClick={() => onRemoveFriendship(friendship.id)}
                      title="Nhấn để hủy kết bạn"
                    >
                      ✓ Bạn bè
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {subTab === "incoming" && (
        filteredIncoming.length === 0 ? (
          <p className="empty-feed">
            {incomingRequests.length === 0
              ? "Không có lời mời kết bạn nào đang chờ."
              : "Không tìm thấy lời mời phù hợp."}
          </p>
        ) : (
          <div className="people-list">
            {filteredIncoming.map(({ friendship, profile }) => (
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
                    <span className="person-name-line">
                      <strong>{profile.display_name}</strong>
                      <span className="person-follow-count">
                        {followerCounts[profile.id] || 0} người theo dõi
                      </span>
                    </span>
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
        )
      )}

      {subTab === "outgoing" && (
        filteredOutgoing.length === 0 ? (
          <p className="empty-feed">
            {outgoingRequests.length === 0
              ? "Bạn chưa gửi lời mời kết bạn nào."
              : "Không tìm thấy lời mời đang gửi phù hợp."}
          </p>
        ) : (
          <div className="people-list">
            {filteredOutgoing.map(({ friendship, profile }) => (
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
                    <span className="person-name-line">
                      <strong>
                        {profile.display_name}
                        {profile.role === "admin" && <span className="admin-pill"> ADMIN</span>}
                      </strong>
                      <span className="person-follow-count">
                        {followerCounts[profile.id] || 0} người theo dõi
                      </span>
                    </span>
                    <small>Đang chờ phản hồi lời mời kết bạn</small>
                  </span>
                </button>
                <div className="person-actions">
                  <button
                    type="button"
                    className="admin-del-btn"
                    onClick={() => onRemoveFriendship(friendship.id)}
                  >
                    Hủy lời mời
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {subTab === "all" && (
        filteredAll.length === 0 ? (
          <p className="empty-feed">Không tìm thấy người dùng nào.</p>
        ) : (
          <div className="people-list">
            {filteredAll.map((person) => {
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
                      <span className="person-name-line">
                        <strong>
                          {person.display_name}
                          {person.role === "admin" && <span className="admin-pill"> ADMIN</span>}
                        </strong>
                        <span className="person-follow-count">
                          {followerCounts[person.id] || 0} người theo dõi
                        </span>
                      </span>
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
                        title="Nhấn để hủy lời mời"
                      >
                        Đang gửi lời mời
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
        )
      )}
    </section>
  );
}

export default PeopleView;
