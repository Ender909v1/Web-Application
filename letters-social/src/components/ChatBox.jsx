import { useEffect, useRef, useState } from "react";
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

function ChatBox({ currentUser, peer, onClose }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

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
    }
    setSending(false);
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
          messages.map((msg) => {
            const mine = msg.sender_id === currentUser.id;
            return (
              <div
                key={msg.id}
                className={`chat-bubble-row ${mine ? "chat-bubble-row--mine" : ""}`}
              >
                <div className={`chat-bubble ${mine ? "chat-bubble--mine" : ""}`}>
                  <p>
                    <RichText
                      text={msg.content}
                      linkClassName={mine ? "post-link post-link--on-primary" : "post-link"}
                    />
                  </p>
                  <span>{formatMsgTime(msg.created_at)}</span>
                </div>
              </div>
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
