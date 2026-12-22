import { useState } from "react";

function Footer({ currentUser, onSendFeedback }) {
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
    <footer className="footer">
      <div className="footer-inner">
        <form className="footer-feedback-form" onSubmit={handleSubmit}>
          <label htmlFor="footer-feedback" className="footer-feedback-label">
            Góp ý ứng dụng
          </label>
          <div className="footer-feedback-row">
            <input
              id="footer-feedback"
              type="text"
              className="footer-feedback-input"
              placeholder={
                currentUser
                  ? `Gửi góp ý với tư cách ${currentUser.displayName}...`
                  : "Nhập góp ý của bạn..."
              }
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button type="submit" className="footer-feedback-btn" disabled={sending}>
              {sending ? "Đang gửi..." : "Gửi góp ý"}
            </button>
          </div>
          {status.message && (
            <p className={status.type === "error" ? "form-error" : "form-success"}>
              {status.message}
            </p>
          )}
        </form>
        <p className="footer-copy">© 2026 | Letters Social Mini</p>
      </div>
    </footer>
  );
}

export default Footer;
