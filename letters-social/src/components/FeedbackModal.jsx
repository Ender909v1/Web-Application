import { useState } from "react";

function FeedbackModal({ currentUser, onSendFeedback, onClose }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [sending, setSending] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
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
    } catch {
      setStatus({ type: "error", message: "Gửi góp ý thất bại. Thử lại sau." });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Góp ý ứng dụng</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>

        <p className="posting-as">
          {currentUser
            ? `Gửi với tư cách: ${currentUser.displayName}`
            : "Gửi góp ý nhanh để cải thiện ứng dụng"}
        </p>

        <form className="modal-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Nội dung góp ý</span>
            <textarea
              rows={4}
              placeholder="Nhập góp ý của bạn... (Shift + Enter để xuống dòng)"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>

          {status.message && (
            <p className={status.type === "error" ? "form-error" : "form-success"}>
              {status.message}
            </p>
          )}

          <button type="submit" className="primary-btn" disabled={sending}>
            {sending ? "Đang gửi..." : "Gửi góp ý"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default FeedbackModal;
