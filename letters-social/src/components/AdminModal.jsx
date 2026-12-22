import { useEffect, useState } from "react";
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

function AdminModal({
  posts,
  currentUser,
  onDeletePost,
  onChangePostTopic,
  onDeleteComment,
  onClose,
}) {
  const [tab, setTab] = useState("overview"); // "overview" | "posts" | "comments" | "users" | "feedback"
  const [users, setUsers] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [loadingExtra, setLoadingExtra] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    let active = true;
    async function loadAdminData() {
      if (!supabase) return;
      setLoadingExtra(true);
      const [profilesRes, fbRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("feedback")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);
      if (!active) return;
      if (!profilesRes.error && Array.isArray(profilesRes.data)) {
        setUsers(profilesRes.data);
      }
      if (!fbRes.error && Array.isArray(fbRes.data)) {
        setFeedbackList(fbRes.data);
      }
      setLoadingExtra(false);
    }
    loadAdminData();
    return () => {
      active = false;
    };
  }, []);

  const allComments = posts.flatMap((p) =>
    p.comments.map((c) => ({
      ...c,
      postId: p.id,
      postSnippet: (p.content || "(Ảnh)").slice(0, 45),
    }))
  );
  const totalLikes = posts.reduce((sum, p) => sum + (p.likes || 0), 0);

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

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-card--wide" onClick={(e) => e.stopPropagation()}>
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
            onClick={() => setTab("overview")}
          >
            Tổng quan
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === "posts" ? "admin-tab--active" : ""}`}
            onClick={() => setTab("posts")}
          >
            Bài viết ({posts.length})
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === "comments" ? "admin-tab--active" : ""}`}
            onClick={() => setTab("comments")}
          >
            Bình luận ({allComments.length})
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === "users" ? "admin-tab--active" : ""}`}
            onClick={() => setTab("users")}
          >
            Người dùng ({users.length})
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === "feedback" ? "admin-tab--active" : ""}`}
            onClick={() => setTab("feedback")}
          >
            Góp ý ({feedbackList.length})
          </button>
        </div>

        {statusMsg && <p className="form-success admin-status">{statusMsg}</p>}

        {tab === "overview" && (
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
              <span className="admin-stat-label">Tài khoản</span>
            </div>
            <div className="admin-stat-box">
              <span className="admin-stat-num">{feedbackList.length}</span>
              <span className="admin-stat-label">Góp ý</span>
            </div>
          </div>
        )}

        {tab === "posts" && (
          <div className="admin-list">
            {posts.length === 0 ? (
              <p className="admin-empty">Chưa có bài viết nào.</p>
            ) : (
              posts.map((post) => (
                <div key={post.id} className="admin-row">
                  <div className="admin-row-main">
                    <div className="admin-row-head">
                      <strong>{post.author}</strong>
                      <small>
                        #{post.id} · {post.likes} thích · {post.comments.length} bình luận
                      </small>
                    </div>
                    <p className="admin-row-text">
                      {post.content || "(Bài viết chỉ có ảnh)"}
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
              ))
            )}
          </div>
        )}

        {tab === "comments" && (
          <div className="admin-list">
            {allComments.length === 0 ? (
              <p className="admin-empty">Chưa có bình luận nào.</p>
            ) : (
              allComments.map((c) => (
                <div key={c.id} className="admin-row">
                  <div className="admin-row-main">
                    <div className="admin-row-head">
                      <strong>{c.author}</strong>
                      <small>
                        Bài #{c.postId}: {c.postSnippet}
                      </small>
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
              ))
            )}
          </div>
        )}

        {tab === "users" && (
          <div className="admin-list">
            {loadingExtra ? (
              <p className="admin-empty">Đang tải danh sách tài khoản...</p>
            ) : users.length === 0 ? (
              <p className="admin-empty">Chưa có tài khoản nào.</p>
            ) : (
              users.map((u) => {
                const isSelf = u.id === currentUser.id;
                return (
                  <div key={u.id} className="admin-row">
                    <div className="admin-row-main">
                      <div className="admin-row-head">
                        <strong>{u.display_name}</strong>
                        {u.role === "admin" && <span className="admin-pill">ADMIN</span>}
                        {u.is_banned && <span className="banned-pill">Bị khóa</span>}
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

        {tab === "feedback" && (
          <div className="admin-list">
            {loadingExtra ? (
              <p className="admin-empty">Đang tải góp ý...</p>
            ) : feedbackList.length === 0 ? (
              <p className="admin-empty">Chưa có góp ý nào.</p>
            ) : (
              feedbackList.map((fb) => (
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
