import { useState } from "react";

function SettingsView({ currentUser, settings, onChangeSettings, onOpenAuth }) {
  const [savedMsg, setSavedMsg] = useState("");

  async function updateSetting(patch) {
    setSavedMsg("");
    await onChangeSettings({ ...settings, ...patch });
    setSavedMsg("Đã lưu cài đặt.");
  }

  if (!currentUser) {
    return (
      <section className="panel-view">
        <div className="spa-page-card">
          <div className="panel-head">
            <h2>Cài đặt</h2>
            <p className="panel-sub">
              Chưa đăng nhập. Đăng nhập hoặc đăng ký tài khoản để tùy chỉnh cài đặt.
            </p>
          </div>
          <div className="spa-inline-actions">
            <button
              type="button"
              className="toolbar-btn toolbar-btn--primary"
              onClick={onOpenAuth}
            >
              Đăng nhập / Đăng ký tài khoản
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="panel-view">
      <div className="panel-head">
        <h2>Cài đặt</h2>
        <p className="panel-sub">Tùy chỉnh giao diện, cỡ chữ và quyền nhắn tin.</p>
      </div>

      <div className="settings-card">
        <div className="setting-row">
          <div>
            <strong>Chế độ tối (Dark Mode)</strong>
            <small>Giảm độ chói khi xem vào ban đêm</small>
          </div>
          <label className="switch-toggle">
            <input
              type="checkbox"
              checked={settings.darkMode}
              onChange={(e) => updateSetting({ darkMode: e.target.checked })}
            />
            <span className="switch-slider" />
          </label>
        </div>

        <div className="setting-row">
          <div>
            <strong>Cỡ chữ toàn trang</strong>
            <small>Điều chỉnh độ lớn chữ hiển thị</small>
          </div>
          <div className="size-pills">
            {[
              { id: "sm", label: "Nhỏ" },
              { id: "md", label: "Vừa" },
              { id: "lg", label: "Lớn" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`mini-action-btn ${settings.textSize === opt.id ? "mini-action-btn--primary" : ""}`}
                onClick={() => updateSetting({ textSize: opt.id })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="setting-row">
          <div>
            <strong>Cho phép người lạ nhắn tin (Stranger DM)</strong>
            <small>
              {settings.allowStrangerDm
                ? "Mọi người đều có thể bấm Nhắn tin trên trang cá nhân của bạn"
                : "Chỉ bạn bè mới nhắn tin được; người lạ sẽ thấy \"You can't chat with this person\""}
            </small>
          </div>
          {currentUser ? (
            <label className="switch-toggle">
              <input
                type="checkbox"
                checked={settings.allowStrangerDm}
                onChange={(e) => updateSetting({ allowStrangerDm: e.target.checked })}
              />
              <span className="switch-slider" />
            </label>
          ) : (
            <button type="button" className="mini-action-btn" onClick={onOpenAuth}>
              Đăng nhập
            </button>
          )}
        </div>

        <div className="setting-row">
          <div>
            <strong>Hiển thị bài mẫu API (JSONPlaceholder)</strong>
            <small>Ẩn hoặc hiện 5 bài viết lấy từ REST API</small>
          </div>
          <label className="switch-toggle">
            <input
              type="checkbox"
              checked={settings.showApiPosts !== false}
              onChange={(e) => updateSetting({ showApiPosts: e.target.checked })}
            />
            <span className="switch-slider" />
          </label>
        </div>

        {savedMsg && <p className="form-success">{savedMsg}</p>}
      </div>
    </section>
  );
}

export default SettingsView;
