import { useState } from "react";
import { isSupabaseConfigured } from "../lib/supabase";

const COLOR_OPTIONS = ["#2563eb", "#7c3aed", "#0891b2", "#059669", "#d97706", "#dc2626"];

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function AccountModal({
  currentUser,
  accounts,
  onUpdateProfile,
  onOpenAddAccount,
  onSwitchToAccount,
  onLogout,
  onClose,
}) {
  const [displayName, setDisplayName] = useState(currentUser.displayName || "");
  const [bio, setBio] = useState(currentUser.bio || "");
  const [avatarColor, setAvatarColor] = useState(currentUser.avatarColor || "#2563eb");
  const [avatarUrl, setAvatarUrl] = useState(currentUser.avatarUrl || "");
  const [avatarFile, setAvatarFile] = useState(null);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [saving, setSaving] = useState(false);

  function handleAvatarFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStatus({ type: "error", message: "Chỉ hỗ trợ file ảnh từ máy." });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setStatus({ type: "error", message: "Ảnh avatar tối đa 2MB." });
      return;
    }
    setStatus({ type: "", message: "" });
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!displayName.trim()) {
      setStatus({ type: "error", message: "Tên hiển thị không được để trống." });
      return;
    }
    setSaving(true);
    setStatus({ type: "", message: "" });
    try {
      await onUpdateProfile({
        displayName: displayName.trim(),
        bio: bio.trim(),
        avatarColor,
        avatarUrl: avatarUrl || null,
        avatarFile,
      });
      setAvatarFile(null);
      setStatus({ type: "success", message: "Đã lưu thông tin tài khoản thành công!" });
    } catch {
      setStatus({ type: "error", message: "Lưu thông tin thất bại. Vui lòng thử lại." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Quản lý tài khoản</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>

        <div className="mode-badge">
          {isSupabaseConfigured ? "Supabase Connected" : "Local Demo Mode"} · {currentUser.email}
        </div>

        <form className="modal-form" onSubmit={handleSave} autoComplete="off">
          <div className="avatar-editor">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar preview" className="avatar-preview-circle avatar-preview-img" />
            ) : (
              <div className="avatar-preview-circle" style={{ background: avatarColor }}>
                {getInitials(displayName || currentUser.displayName)}
              </div>
            )}

            <div className="avatar-editor-controls">
              <div className="avatar-btn-row">
                <label className="upload-file-btn upload-file-btn--sm">
                  <span>Chọn ảnh từ máy</span>
                  <input type="file" accept="image/*" onChange={handleAvatarFile} hidden />
                </label>
                {avatarUrl && (
                  <button
                    type="button"
                    className="clear-avatar-btn"
                    onClick={() => {
                      setAvatarUrl("");
                      setAvatarFile(null);
                    }}
                  >
                    Dùng màu chữ
                  </button>
                )}
              </div>
              <small className="avatar-hint">Hỗ trợ PNG/JPG từ thư mục máy (tối đa 2MB)</small>
            </div>
          </div>

          <div className="field">
            <span>Màu avatar (khi không dùng ảnh)</span>
            <div className="color-picker">
              {COLOR_OPTIONS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`color-swatch ${avatarColor === color ? "color-swatch--active" : ""}`}
                  style={{ background: color }}
                  onClick={() => setAvatarColor(color)}
                  aria-label={`Chọn màu ${color}`}
                />
              ))}
            </div>
          </div>

          <label className="field">
            <span>Tên hiển thị</span>
            <input
              type="text"
              name="displayName"
              autoComplete="nickname"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Giới thiệu (Shift + Enter để xuống dòng)</span>
            <textarea
              name="bio"
              rows={3}
              autoComplete="off"
              placeholder="VD: Sinh viên CD25CT5"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </label>

          {status.message && (
            <p className={status.type === "error" ? "form-error" : "form-success"}>
              {status.message}
            </p>
          )}

          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </form>

        <div className="saved-accounts">
          <div className="saved-accounts-head">
            <p className="saved-accounts-title">Chuyển tài khoản</p>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => {
                onClose();
                onOpenAddAccount();
              }}
            >
              + Thêm tài khoản
            </button>
          </div>

          <div className="saved-accounts-list">
            {accounts.map((acc) => {
              const isCurrent = acc.id === currentUser.id;
              return (
                <button
                  key={acc.id}
                  type="button"
                  className={`account-switch-row ${isCurrent ? "account-switch-row--current" : ""}`}
                  onClick={() => {
                    if (!isCurrent) {
                      onClose();
                      onSwitchToAccount(acc.email);
                    }
                  }}
                >
                  {acc.avatarUrl ? (
                    <img src={acc.avatarUrl} alt="" className="account-dot account-dot--img" />
                  ) : (
                    <span
                      className="account-dot"
                      style={{ background: acc.avatarColor || "#2563eb" }}
                    />
                  )}
                  <span className="account-row-info">
                    <strong>{acc.displayName}</strong>
                    <small>{acc.email}</small>
                  </span>
                  <span className="switch-tag">
                    {isCurrent ? "Đang dùng" : "Chuyển"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="modal-footer-actions">
          <button
            type="button"
            className="danger-btn"
            onClick={() => {
              onLogout();
              onClose();
            }}
          >
            Đăng xuất
          </button>
        </div>
      </div>
    </div>
  );
}

export default AccountModal;
