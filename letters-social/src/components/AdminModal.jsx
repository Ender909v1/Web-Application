import { useEffect, useMemo, useState } from "react";
import { TOPICS } from "../data/posts";
import { supabase } from "../lib/supabase";

function formatTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function AdminModal({
  posts,
  currentUser,
  onDeletePost,
  onChangePostTopic,
  onDeleteComment,
  onViewEditHistory,
  onClose,
}) {
  const [tab, setTab] = useState("overview"); // "overview" | "posts" | "comments" | "users" | "chats" | "feedback"
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [allMessages, setAllMessages] = useState([]);
  const [selectedPairKey, setSelectedPairKey] = useState(null);
  const [loadingExtra, setLoadingExtra] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    let active = true;
    async function loadAdminData() {
      if (!supabase) return;
      setLoadingExtra(true);
      const [profilesRes, fbRes, msgRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("feedback")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("messages")
          .select("*")
          .order("created_at", { ascending: true }),
      ]);
      if (!active) return;
      if (!profilesRes.error && Array.isArray(profilesRes.data)) {
        setUsers(profilesRes.data);
      }
      if (!fbRes.error && Array.isArray(fbRes.data)) {
        setFeedbackList(fbRes.data);
      }
      if (!msgRes.error && Array.isArray(msgRes.data)) {
        setAllMessages(msgRes.data);
      }
      setLoadingExtra(false);
    }
    loadAdminData();
    return () => {
      active = false;
    };
  }, []);

  const profileMap = useMemo(() => {
    const map = new Map();
    for (const u of users) map.set(u.id, u);
    return map;
  }, [users]);

  // Deduplicate conversations so A-B and B-A appear only once
  const conversations = useMemo(() => {
    const pairMap = new Map();
    for (const msg of allMessages) {
      const [a, b] = [msg.sender_id, msg.receiver_id].sort();
      const pairKey = `${a}::${b}`;
      let conv = pairMap.get(pairKey);
      if (!conv) {
        const userA = profileMap.get(a) || { id: a, display_name: a.slice(0, 8), avatar_color: "#2563eb" };
        const userB = profileMap.get(b) || { id: b, display_name: b.slice(0, 8), avatar_color: "#7c3aed" };
        conv = {
          pairKey,
          userA,
          userB,
          messages: [],
          lastMessage: msg,
        };
        pairMap.set(pairKey, conv);
      }
      conv.messages.push(msg);
      conv.lastMessage = msg;
    }
    return Array.from(pairMap.values()).sort(
      (x, y) =>
        new Date(y.lastMessage.created_at).getTime() -
        new Date(x.lastMessage.created_at).getTime()
    );
  }, [allMessages, profileMap]);

  const selectedConversation = useMemo(
    () => conversations.find((c) => c.pairKey === selectedPairKey) || null,
    [conversations, selectedPairKey]
  );

  const allComments = useMemo(
    () =>
      posts.flatMap((p) =>
        p.comments.map((c) => ({
          ...c,
          postId: p.id,
          postSnippet: (p.content || "(Media)").slice(0, 45),
        }))
      ),
    [posts]
  );

  const totalLikes = posts.reduce((sum, p) => sum + (p.likes || 0), 0);
  const bannedCount = users.filter((u) => u.is_banned).length;
  const q = search.trim().toLowerCase();

  const filteredPosts = q
    ? posts.filter(
        (p) =>
          (p.author || "").toLowerCase().includes(q) ||
          (p.content || "").toLowerCase().includes(q) ||
          (p.topic || "").toLowerCase().includes(q)
      )
    : posts;

  const filteredComments = q
    ? allComments.filter(
        (c) =>
          (c.author || "").toLowerCase().includes(q) ||
          (c.text || "").toLowerCase().includes(q)
      )
    : allComments;

  const filteredUsers = q
    ? users.filter(
        (u) =>
          (u.display_name || "").toLowerCase().includes(q) ||
          (u.bio || "").toLowerCase().includes(q)
      )
    : users;

  const filteredConversations = q
    ? conversations.filter(
        (c) =>
          (c.userA.display_name || "").toLowerCase().includes(q) ||
          (c.userB.display_name || "").toLowerCase().includes(q) ||
          (c.lastMessage?.content || "").toLowerCase().includes(q)
      )
    : conversations;

  const filteredFeedback = q
    ? feedbackList.filter(
        (f) =>
          (f.author || "").toLowerCase().includes(q) ||
          (f.message || "").toLowerCase().includes(q)
      )
    : feedbackList;

  async function handleToggleBan(userRow) {
    if (!supabase || userRow.id === currentUser.id) return;
    setBusyId(userRow.id);
    setStatusMsg("");
    const nextBanned = !userRow.is_banned;
    const { error } = await supabase
      .from("profiles")
      .update({ is_banned: nextBanned })
      .eq("id", userRow.id);
    if (!error) {
      setUsers((prev) =>
        prev.map((u) => (u.id === userRow.id ? { ...u, is_banned: nextBanned } : u))
      );
      setStatusMsg(
        nextBanned
          ? `Đã khóa tài khoản ${userRow.display_name}.`
          : `Đã mở khóa tài khoản ${userRow.display_name}.`
      );
    }
    setBusyId(null);
  }

  async function handleDeleteFeedback(id) {
    if (!supabase) return;
    setBusyId(`fb-${id}`);
    const { error } = await supabase.from("feedback").delete().eq("id", id);
    if (!error) {
      setFeedbackList((prev) => prev.filter((f) => f.id !== id));
      setStatusMsg("Đã xóa góp ý.");
    }
    setBusyId(null);
  }

  async function handleDeleteMessage(msgId) {
    if (!supabase) return;
    setBusyId(`msg-${msgId}`);
    const { error } = await supabase.from("messages").delete().eq("id", msgId);
    if (!error) {
      setAllMessages((prev) => prev.filter((m) => m.id !== msgId));
      setStatusMsg("Đã xóa tin nhắn.");
    }
    setBusyId(null);
  }

  function changeTab(nextTab) {
    setTab(nextTab);
    setSearch("");
    setSelectedPairKey(null);
    setStatusMsg("");
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-card--admin" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="admin-title-row">
            <h2>Admin Dashboard</h2>
            <span className="admin-pill">ADMIN</span>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>

        <div className="admin-tabs">
          <button
            type="button"
            className={`admin-tab ${tab === "overview" ? "admin-tab--active" : ""}`}
            onClick={() => changeTab("overview")}
          >
            Tổng quan
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === "posts" ? "admin-tab--active" : ""}`}
            onClick={() => changeTab("posts")}
          >
            Bài viết ({posts.length})
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === "comments" ? "admin-tab--active" : ""}`}
            onClick={() => changeTab("comments")}
          >
            Bình luận ({allComments.length})
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === "users" ? "admin-tab--active" : ""}`}
            onClick={() => changeTab("users")}
          >
            Người dùng ({users.length})
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === "chats" ? "admin-tab--active" : ""}`}
            onClick={() => changeTab("chats")}
          >
            Tin nhắn ({conversations.length})
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === "feedback" ? "admin-tab--active" : ""}`}
            onClick={() => changeTab("feedback")}
          >
            Góp ý ({feedbackList.length})
          </button>
        </div>

        {tab !== "overview" && !selectedConversation && (
          <input
            type="text"
            className="admin-search-input"
            placeholder="Tìm nhanh trong mục này..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Tìm trong Admin Dashboard"
          />
        )}

        {statusMsg && <p className="form-success admin-status">{statusMsg}</p>}

        {tab === "overview" && (
          <div className="admin-overview-wrap">
            <div className="admin-stats-grid">
              <div className="admin-stat-box">
                <span className="admin-stat-num">{posts.length}</span>
                <span className="admin-stat-label">Bài viết</span>
              </div>
              <div className="admin-stat-box">
                <span className="admin-stat-num">{allComments.length}</span>
                <span className="admin-stat-label">Bình luận</span>
              </div>
              <div className="admin-stat-box">
                <span className="admin-stat-num">{totalLikes}</span>
                <span className="admin-stat-label">Tổng lượt thích</span>
              </div>
              <div className="admin-stat-box">
                <span className="admin-stat-num">{users.length}</span>
                <span className="admin-stat-label">Tài khoản ({bannedCount} khóa)</span>
              </div>
              <div className="admin-stat-box">
                <span className="admin-stat-num">{conversations.length}</span>
                <span className="admin-stat-label">Cuộc trò chuyện</span>
              </div>
              <div className="admin-stat-box">
                <span className="admin-stat-num">{allMessages.length}</span>
                <span className="admin-stat-label">Tổng tin nhắn</span>
              </div>
              <div className="admin-stat-box">
                <span className="admin-stat-num">{feedbackList.length}</span>
                <span className="admin-stat-label">Góp ý</span>
              </div>
            </div>

            <div className="admin-topic-summary">
              <p className="saved-accounts-title">Phân bố chủ đề bài viết</p>
              <div className="admin-topic-pills">
                {TOPICS.map((t) => {
                  const count = posts.filter((p) => (p.topic || "Chia sẻ") === t).length;
                  return (
                    <span key={t} className="topic-badge">
                      {t}: {count}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === "posts" && (
          <div className="admin-list">
            {filteredPosts.length === 0 ? (
              <p className="admin-empty">Không có bài viết phù hợp.</p>
            ) : (
              filteredPosts.map((post) => {
                const postHistoryCount = Array.isArray(post.editHistory)
                  ? post.editHistory.length
                  : 0;
                const hasPostHistory = Boolean(post.editedAt || postHistoryCount > 0);
                return (
                <div key={post.id} className="admin-row">
                  <div className="admin-row-main">
                    <div className="admin-row-head">
                      <strong>{post.author}</strong>
                      <small>
                        #{post.id} · {post.likes} thích · {post.comments.length} bình luận
                      </small>
                      {hasPostHistory && (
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
                          Đã chỉnh sửa{postHistoryCount > 0 ? ` (${postHistoryCount})` : ""}
                        </button>
                      )}
                    </div>
                    <p className="admin-row-text">
                      {post.content || "(Bài viết chỉ có ảnh/video)"}
                    </p>
                  </div>
                  <div className="admin-row-actions">
                    <select
                      className="filter-select"
                      value={post.topic || "Chia sẻ"}
                      onChange={async (e) => {
                        await onChangePostTopic(post.id, e.target.value);
                        setStatusMsg(`Đã đổi chủ đề bài #${post.id}.`);
                      }}
                      aria-label={`Chủ đề bài ${post.id}`}
                    >
                      {TOPICS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="admin-del-btn"
                      onClick={async () => {
                        await onDeletePost(post.id);
                        setStatusMsg(`Đã xóa bài viết #${post.id}.`);
                      }}
                    >
                      Xóa
                    </button>
                  </div>
                </div>
                );
              })
            )}
          </div>
        )}

        {tab === "comments" && (
          <div className="admin-list">
            {filteredComments.length === 0 ? (
              <p className="admin-empty">Không có bình luận phù hợp.</p>
            ) : (
              filteredComments.map((c) => {
                const cHistoryCount = Array.isArray(c.editHistory) ? c.editHistory.length : 0;
                const hasCommentHistory = Boolean(c.editedAt || cHistoryCount > 0);
                return (
                <div key={c.id} className="admin-row">
                  <div className="admin-row-main">
                    <div className="admin-row-head">
                      <strong>{c.author}</strong>
                      <small>
                        Bài #{c.postId}: {c.postSnippet}
                      </small>
                      {hasCommentHistory && (
                        <button
                          type="button"
                          className="edited-history-btn"
                          onClick={() =>
                            onViewEditHistory?.({
                              kind: "comment",
                              author: c.author,
                              currentContent: c.text || "",
                              currentAt: c.editedAt || c.createdAt || c.time,
                              history: Array.isArray(c.editHistory) ? c.editHistory : [],
                            })
                          }
                        >
                          Đã chỉnh sửa{cHistoryCount > 0 ? ` (${cHistoryCount})` : ""}
                        </button>
                      )}
                    </div>
                    <p className="admin-row-text">{c.text}</p>
                  </div>
                  <div className="admin-row-actions">
                    <button
                      type="button"
                      className="admin-del-btn"
                      onClick={async () => {
                        await onDeleteComment(c.postId, c.id);
                        setStatusMsg("Đã xóa bình luận.");
                      }}
                    >
                      Xóa
                    </button>
                  </div>
                </div>
                );
              })
            )}
          </div>
        )}

        {tab === "users" && (
          <div className="admin-list">
            {loadingExtra ? (
              <p className="admin-empty">Đang tải danh sách tài khoản...</p>
            ) : filteredUsers.length === 0 ? (
              <p className="admin-empty">Không có tài khoản phù hợp.</p>
            ) : (
              filteredUsers.map((u) => {
                const isSelf = u.id === currentUser.id;
                return (
                  <div key={u.id} className="admin-row">
                    <div className="admin-row-main">
                      <div className="admin-row-head">
                        <strong>{u.display_name}</strong>
                        {u.role === "admin" && <span className="admin-pill">ADMIN</span>}
                        {u.is_banned && <span className="banned-pill">Bị khóa</span>}
                        <small>
                          {u.allow_stranger_dm === false ? "Chỉ bạn bè DM" : "Mở DM"}
                        </small>
                      </div>
                      <p className="admin-row-text">{u.bio || "Chưa có giới thiệu"}</p>
                    </div>
                    <div className="admin-row-actions">
                      {!isSelf && (
                        <button
                          type="button"
                          className={u.is_banned ? "admin-ok-btn" : "admin-del-btn"}
                          disabled={busyId === u.id}
                          onClick={() => handleToggleBan(u)}
                        >
                          {u.is_banned ? "Mở khóa" : "Khóa"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === "chats" && (
          <div className="admin-chat-panel">
            {loadingExtra ? (
              <p className="admin-empty">Đang tải lịch sử trò chuyện...</p>
            ) : selectedConversation ? (
              <div className="admin-chat-detail">
                <div className="admin-chat-detail-head">
                  <button
                    type="button"
                    className="clear-avatar-btn"
                    onClick={() => setSelectedPairKey(null)}
                  >
                    ← Quay lại
                  </button>
                  <strong>
                    {selectedConversation.userA.display_name} ↔{" "}
                    {selectedConversation.userB.display_name}
                  </strong>
                  <small>{selectedConversation.messages.length} tin nhắn</small>
                </div>

                <div className="admin-chat-transcript">
                  {selectedConversation.messages.map((msg) => {
                    const sender =
                      msg.sender_id === selectedConversation.userA.id
                        ? selectedConversation.userA
                        : selectedConversation.userB;
                    const isA = msg.sender_id === selectedConversation.userA.id;
                    const msgHistoryCount = Array.isArray(msg.edit_history)
                      ? msg.edit_history.length
                      : 0;
                    const hasMsgHistory = Boolean(msg.edited_at || msgHistoryCount > 0);
                    return (
                      <div
                        key={msg.id}
                        className={`admin-msg-row ${isA ? "admin-msg-row--a" : "admin-msg-row--b"}`}
                      >
                        <div className="admin-msg-body">
                          <div className="admin-row-head">
                            <strong>{sender.display_name}</strong>
                            <small>{formatTime(msg.created_at)}</small>
                            {hasMsgHistory && (
                              <button
                                type="button"
                                className="edited-history-btn"
                                onClick={() =>
                                  onViewEditHistory?.({
                                    kind: "message",
                                    author: sender.display_name,
                                    currentContent: msg.content || "",
                                    currentAt: msg.edited_at || msg.created_at,
                                    history: Array.isArray(msg.edit_history)
                                      ? msg.edit_history
                                      : [],
                                  })
                                }
                              >
                                Đã chỉnh sửa{msgHistoryCount > 0 ? ` (${msgHistoryCount})` : ""}
                              </button>
                            )}
                          </div>
                          <p className="admin-row-text">{msg.content}</p>
                        </div>
                        <button
                          type="button"
                          className="admin-del-btn"
                          disabled={busyId === `msg-${msg.id}`}
                          onClick={() => handleDeleteMessage(msg.id)}
                        >
                          Xóa
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : filteredConversations.length === 0 ? (
              <p className="admin-empty">Chưa có cuộc trò chuyện nào.</p>
            ) : (
              <div className="admin-list">
                {filteredConversations.map((conv) => {
                  const editedCount = conv.messages.filter(
                    (m) => m.edited_at || (Array.isArray(m.edit_history) && m.edit_history.length > 0)
                  ).length;
                  return (
                  <button
                    key={conv.pairKey}
                    type="button"
                    className="admin-row admin-conv-btn"
                    onClick={() => setSelectedPairKey(conv.pairKey)}
                  >
                    <div className="admin-conv-avatars" aria-hidden="true">
                      <span
                        className="admin-mini-avatar"
                        style={{ background: conv.userA.avatar_color || "#2563eb" }}
                      >
                        {getInitials(conv.userA.display_name)}
                      </span>
                      <span
                        className="admin-mini-avatar admin-mini-avatar--second"
                        style={{ background: conv.userB.avatar_color || "#7c3aed" }}
                      >
                        {getInitials(conv.userB.display_name)}
                      </span>
                    </div>
                    <div className="admin-row-main">
                      <div className="admin-row-head">
                        <strong>
                          {conv.userA.display_name} ↔ {conv.userB.display_name}
                        </strong>
                        <small>
                          {conv.messages.length} tin nhắn
                          {editedCount > 0 ? ` · ${editedCount} đã sửa` : ""}
                          {" · "}
                          {formatTime(conv.lastMessage.created_at)}
                        </small>
                      </div>
                      <p className="admin-row-text">
                        Tin cuối: {conv.lastMessage.content}
                      </p>
                    </div>
                    <span className="switch-tag">Xem chi tiết →</span>
                  </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === "feedback" && (
          <div className="admin-list">
            {loadingExtra ? (
              <p className="admin-empty">Đang tải góp ý...</p>
            ) : filteredFeedback.length === 0 ? (
              <p className="admin-empty">Không có góp ý nào.</p>
            ) : (
              filteredFeedback.map((fb) => (
                <div key={fb.id} className="admin-row">
                  <div className="admin-row-main">
                    <div className="admin-row-head">
                      <strong>{fb.author}</strong>
                      <small>{formatTime(fb.created_at)}</small>
                    </div>
                    <p className="admin-row-text">{fb.message}</p>
                  </div>
                  <div className="admin-row-actions">
                    <button
                      type="button"
                      className="admin-del-btn"
                      disabled={busyId === `fb-${fb.id}`}
                      onClick={() => handleDeleteFeedback(fb.id)}
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminModal;
