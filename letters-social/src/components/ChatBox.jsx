import { Fragment, useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import EmotePicker from "./EmotePicker";
import RichText from "./RichText";

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatMsgTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function getDateKey(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDateDivider(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const full = `${dd}/${mm}/${yyyy}`;

  const now = new Date();
  const todayKey = getDateKey(now.toISOString());
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const yestKey = getDateKey(yest.toISOString());
  const key = getDateKey(iso);

  if (key === todayKey) return `Hôm nay · ${full}`;
  if (key === yestKey) return `Hôm qua · ${full}`;
  return full;
}

function ChatBox({
  currentUser,
  peer,
  onClose,
  onMarkRead,
  onMessageInserted,
  onMessageUpdated,
  onMessageDeleted,
  onViewEditHistory,
}) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [menuPos, setMenuPos] = useState({ down: false, left: false });
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const editInputRef = useRef(null);
  const onMarkReadRef = useRef(onMarkRead);

  useEffect(() => {
    onMarkReadRef.current = onMarkRead;
  }, [onMarkRead]);

  useEffect(() => {
    if (!supabase || !currentUser?.id || !peer?.id) return;
    let active = true;

    async function loadMessages() {
      setLoading(true);
      setError("");
      const { data, error: fetchErr } = await supabase
        .from("messages")
        .select("*")
        .or(
          `and(sender_id.eq.${currentUser.id},receiver_id.eq.${peer.id}),and(sender_id.eq.${peer.id},receiver_id.eq.${currentUser.id})`
        )
        .order("created_at", { ascending: true });

      if (!active) return;
      if (!fetchErr && Array.isArray(data)) {
        setMessages(data);
        if (data.some((m) => m.sender_id === peer.id && m.receiver_id === currentUser.id && !m.read_at)) {
          onMarkReadRef.current?.(peer.id);
        }
      }
      setLoading(false);
    }

    loadMessages();

    const channel = supabase
      .channel(`chat-${currentUser.id}-${peer.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const msg = payload.new;
          const isThisPair =
            (msg.sender_id === currentUser.id && msg.receiver_id === peer.id) ||
            (msg.sender_id === peer.id && msg.receiver_id === currentUser.id);
          if (!isThisPair) return;
          setMessages((prev) =>
            prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
          );
          if (msg.sender_id === peer.id && msg.receiver_id === currentUser.id && !msg.read_at) {
            onMarkReadRef.current?.(peer.id);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        (payload) => {
          const msg = payload.new;
          if (!msg?.id) return;
          setMessages((prev) =>
            prev.map((m) => (m.id === msg.id ? { ...m, ...msg } : m))
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages" },
        (payload) => {
          const oldId = payload.old?.id;
          if (!oldId) return;
          setMessages((prev) => prev.filter((m) => m.id !== oldId));
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [currentUser?.id, peer?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  useEffect(() => {
    if (openMenuId === null) return;
    function handleOutsideClick(e) {
      if (e.target instanceof Element && e.target.closest(".chat-msg-menu-wrap")) {
        return;
      }
      setOpenMenuId(null);
    }
    function handleKeyDown(e) {
      if (e.key === "Escape") setOpenMenuId(null);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenuId]);

  async function handleSend(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !supabase || !currentUser?.id || !peer?.id) return;

    setSending(true);
    setError("");
    const { data, error: insertErr } = await supabase
      .from("messages")
      .insert({
        sender_id: currentUser.id,
        receiver_id: peer.id,
        content: trimmed,
      })
      .select()
      .single();

    if (insertErr) {
      setError("You can't chat with this person");
    } else if (data) {
      setText("");
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
      onMessageInserted?.(data);
    }
    setSending(false);
  }

  function startEdit(msg) {
    setOpenMenuId(null);
    setEditingId(msg.id);
    setEditText(msg.content || "");
    setError("");
    requestAnimationFrame(() => {
      editInputRef.current?.focus();
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditText("");
  }

  async function handleSaveEdit(e, msg) {
    e.preventDefault();
    const trimmed = editText.trim();
    if (!trimmed || !supabase || !currentUser?.id) return;
    if (trimmed === (msg.content || "").trim()) {
      cancelEdit();
      return;
    }

    setSavingEdit(true);
    setError("");
    const { data, error: updateErr } = await supabase
      .from("messages")
      .update({ content: trimmed })
      .eq("id", msg.id)
      .eq("sender_id", currentUser.id)
      .select()
      .single();

    if (updateErr) {
      setError("Không thể chỉnh sửa tin nhắn.");
    } else {
      const nowIso = new Date().toISOString();
      const fallbackHistory = [
        ...(Array.isArray(msg.edit_history) ? msg.edit_history : []),
        { content: msg.content, at: msg.edited_at || msg.created_at || nowIso },
      ];
      const updated = data || {
        ...msg,
        content: trimmed,
        edited_at: nowIso,
        edit_history: fallbackHistory,
      };
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, ...updated } : m))
      );
      onMessageUpdated?.(updated);
      cancelEdit();
    }
    setSavingEdit(false);
  }

  function handleToggleMenu(e, msgId) {
    if (openMenuId === msgId) {
      setOpenMenuId(null);
      return;
    }
    const btnRect = e.currentTarget.getBoundingClientRect();
    const listEl = e.currentTarget.closest(".chat-messages");
    if (listEl) {
      const listRect = listEl.getBoundingClientRect();
      const spaceAbove = btnRect.top - listRect.top;
      const spaceLeft = btnRect.right - listRect.left;
      setMenuPos({
        down: spaceAbove < 88,
        left: spaceLeft < 124,
      });
    } else {
      setMenuPos({ down: false, left: false });
    }
    setOpenMenuId(msgId);
  }

  async function handleDeleteMessage(msgId) {
    setOpenMenuId(null);
    if (!supabase || !currentUser?.id) return;

    const prevMessages = messages;
    setMessages((prev) => prev.filter((m) => m.id !== msgId));
    if (editingId === msgId) cancelEdit();

    const { error: delErr } = await supabase
      .from("messages")
      .delete()
      .eq("id", msgId)
      .eq("sender_id", currentUser.id);

    if (delErr) {
      setMessages(prevMessages);
      setError("Không thể xóa tin nhắn.");
    } else {
      onMessageDeleted?.(msgId);
    }
  }

  function insertEmote(emote) {
    setText((prev) => prev + emote);
    inputRef.current?.focus();
  }

  return (
    <section className="chat-box" aria-label={`Trò chuyện với ${peer.display_name}`}>
      <div className="chat-box-header">
        <div className="chat-peer-info">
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
          <div>
            <strong>{peer.display_name}</strong>
            <small>Trò chuyện trực tiếp</small>
          </div>
        </div>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng chat">
          ✕
        </button>
      </div>

      <div className="chat-messages">
        {loading ? (
          <p className="chat-hint">Đang tải tin nhắn...</p>
        ) : messages.length === 0 ? (
          <p className="chat-hint">Hãy gửi lời chào tới {peer.display_name}!</p>
        ) : (
          messages.map((msg, idx) => {
            const mine = msg.sender_id === currentUser.id;
            const currentDateKey = getDateKey(msg.created_at);
            const prevDateKey = idx > 0 ? getDateKey(messages[idx - 1].created_at) : "";
            const showDateDivider = currentDateKey && currentDateKey !== prevDateKey;
            const isEditing = editingId === msg.id;
            const isMenuOpen = openMenuId === msg.id;

            return (
              <Fragment key={msg.id}>
                {showDateDivider && (
                  <div className="chat-date-divider" role="separator">
                    <hr />
                    <span>{formatDateDivider(msg.created_at)}</span>
                    <hr />
                  </div>
                )}

                <div
                  className={`chat-bubble-row ${mine ? "chat-bubble-row--mine" : ""}`}
                >
                  <div className={`chat-msg-stack ${mine ? "chat-msg-stack--mine" : ""}`}>
                    <div className="chat-bubble-line">
                      {mine && !isEditing && (
                        <div className="chat-msg-menu-wrap">
                          <button
                            type="button"
                            className={`chat-more-btn ${isMenuOpen ? "chat-more-btn--open" : ""}`}
                            onClick={(e) => handleToggleMenu(e, msg.id)}
                            aria-label="Tùy chọn tin nhắn"
                            aria-expanded={isMenuOpen}
                            title="Chỉnh sửa hoặc xóa"
                          >
                            ⋮
                          </button>

                          {isMenuOpen && (
                            <div
                              className={`chat-msg-menu ${menuPos.down ? "chat-msg-menu--down" : ""} ${menuPos.left ? "chat-msg-menu--left" : ""}`}
                              role="menu"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                className="chat-msg-menu-item"
                                onClick={() => startEdit(msg)}
                              >
                                Chỉnh sửa
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                className="chat-msg-menu-item chat-msg-menu-item--danger"
                                onClick={() => handleDeleteMessage(msg.id)}
                              >
                                Xóa
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {isEditing ? (
                        <form
                          className="chat-edit-form"
                          onSubmit={(e) => handleSaveEdit(e, msg)}
                        >
                          <input
                            ref={editInputRef}
                            type="text"
                            className="chat-edit-input"
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") cancelEdit();
                            }}
                            disabled={savingEdit}
                            aria-label="Chỉnh sửa tin nhắn"
                          />
                          <div className="chat-edit-actions">
                            <button
                              type="submit"
                              className="chat-edit-save"
                              disabled={savingEdit || !editText.trim()}
                            >
                              Lưu
                            </button>
                            <button
                              type="button"
                              className="chat-edit-cancel"
                              onClick={cancelEdit}
                              disabled={savingEdit}
                            >
                              Hủy
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className={`chat-bubble ${mine ? "chat-bubble--mine" : ""}`}>
                          <p>
                            <RichText
                              text={msg.content}
                              linkClassName={
                                mine ? "post-link post-link--on-primary" : "post-link"
                              }
                            />
                          </p>
                        </div>
                      )}
                    </div>

                    <span className="chat-msg-time">
                      {formatMsgTime(msg.created_at)}
                      {(msg.edited_at || (Array.isArray(msg.edit_history) && msg.edit_history.length > 0)) && (
                        <>
                          {" · "}
                          <button
                            type="button"
                            className="chat-edited-btn"
                            onClick={() =>
                              onViewEditHistory?.({
                                kind: "message",
                                author: mine ? currentUser.displayName : peer.display_name,
                                currentContent: msg.content || "",
                                currentAt: msg.edited_at || msg.created_at,
                                history: Array.isArray(msg.edit_history) ? msg.edit_history : [],
                              })
                            }
                            title="Xem lịch sử chỉnh sửa tin nhắn"
                          >
                            Đã chỉnh sửa
                          </button>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </Fragment>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error && <p className="form-error chat-error">{error}</p>}

      <form className="chat-form" onSubmit={handleSend}>
        <EmotePicker onSelect={insertEmote} align="left" label="😀" />
        <input
          ref={inputRef}
          type="text"
          className="chat-input"
          placeholder="Nhập tin nhắn..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={sending}
        />
        <button type="submit" className="chat-send-btn" disabled={sending || !text.trim()}>
          Gửi
        </button>
      </form>
    </section>
  );
}

export default ChatBox;
