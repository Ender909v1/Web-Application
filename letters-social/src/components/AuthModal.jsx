import { useState } from "react";
import { isSupabaseConfigured } from "../lib/supabase";

function AuthModal({
  accounts,
  notice,
  onLogin,
  onRegister,
  onSuccess,
  onClose,
}) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError("Nhập đầy đủ email và mật khẩu.");
      return;
    }
    if (mode === "register" && !displayName.trim()) {
      setError("Nhập tên hiển thị.");
      return;
    }

    setSubmitting(true);
    try {
      const result =
        mode === "login"
          ? await onLogin({ email: cleanEmail, password })
          : await onRegister({
              email: cleanEmail,
              password,
              displayName: displayName.trim(),
            });

      if (result?.error) {
        setError(result.error);
      } else {
        (onSuccess || onClose)();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>

        <div className="mode-badge">
          {isSupabaseConfigured ? "Supabase Auth" : "Local Demo Mode (chưa gắn Supabase)"}
        </div>

        {notice && <p className="posting-as">{notice}</p>}

        <div className="modal-tabs">
          <button
            type="button"
            className={`modal-tab ${mode === "login" ? "modal-tab--active" : ""}`}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            className={`modal-tab ${mode === "register" ? "modal-tab--active" : ""}`}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            Đăng ký
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <label className="field">
              <span>Tên hiển thị</span>
              <input
                type="text"
                name="displayName"
                autoComplete="name"
                placeholder="VD: Lê Công Minh"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </label>
          )}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Mật khẩu</span>
            <input
              type="password"
              name="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder="Ít nhất 6 ký tự"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="primary-btn" disabled={submitting}>
            {submitting
              ? "Đang xử lý..."
              : mode === "login"
                ? "Đăng nhập"
                : "Đăng ký & đăng nhập"}
          </button>
        </form>

        {accounts.length > 0 && (
          <div className="saved-accounts">
            <p className="saved-accounts-title">Chuyển nhanh tài khoản đã lưu</p>
            <div className="saved-accounts-list">
              {accounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  className="account-switch-row"
                  onClick={() => {
                    setMode("login");
                    setEmail(acc.email);
                    setError("");
                  }}
                >
                  <span
                    className="account-dot"
                    style={{ background: acc.avatarColor || "#2563eb" }}
                  />
                  <span className="account-row-info">
                    <strong>{acc.displayName}</strong>
                    <small>{acc.email}</small>
                  </span>
                  <span className="switch-tag">Chọn</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AuthModal;
