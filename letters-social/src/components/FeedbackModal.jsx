import { useEffect, useState } from "react";
import { canUseFeedback } from "../utils/feedbackPolicy";

function FeedbackModal({ currentUser, onSendFeedback, onClose }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [sending, setSending] = useState(false);

  const allowed = canUseFeedback(currentUser);

  useEffect(() => {
    if (!allowed) return;
    function handleKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [allowed, onClose]);

  if (!allowed) return null;

  const isBanned = Boolean(currentUser.isBanned);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isBanned) {
      setStatus({ type: "error", message: "Tài khoản của bạn đang bị khóa." });
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) {
      setStatus({ type: "error", message: "Vui lòng nhập nội dung góp ý." });
      return;
    }
    setSending(true);
    setStatus({ type: "", message: "" });
    try {
      await onSendFeedback(trimmed);
      setText("");
      setStatus({ type: "success", message: "Cảm ơn bạn đã gửi góp ý!" });
    } catch (err) {
      setStatus({
        type: "error",
        message: err?.message || "Gửi góp ý thất bại. Thử lại sau.",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Góp ý ứng dụng"
      >
        <div className="modal-header">
          <h2>Góp ý ứng dụng</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>

        <p className="posting-as">
          Gửi với tư cách: <strong>{currentUser.displayName}</strong>
        </p>

        {isBanned && (
          <p className="form-error">Tài khoản của bạn đang bị khóa.</p>
        )}

        <form className="modal-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Nội dung góp ý</span>
            <textarea
              rows={4}
              placeholder="Nhập góp ý của bạn... (Shift + Enter để xuống dòng)"
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={isBanned || sending}
            />
          </label>

          {status.message && (
            <p className={status.type === "error" ? "form-error" : "form-success"}>
              {status.message}
            </p>
          )}

          <button
            type="submit"
            className="primary-btn"
            disabled={isBanned || sending}
          >
            {sending ? "Đang gửi..." : "Gửi góp ý"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default FeedbackModal;
