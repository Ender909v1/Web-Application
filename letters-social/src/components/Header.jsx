function getInitials(name) {
  const parts = (name || "G").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function Header({
  currentUser,
  onOpenAuth,
  onOpenAccount,
  onOpenCreatePost,
  onOpenAdmin,
  onOpenFeedback,
}) {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="header-brand">
          <h1>Letters Social Mini</h1>
          <p>Random ahhh post</p>
        </div>

        <div className="header-actions">
          {currentUser?.isAdmin && (
            <button
              type="button"
              className="header-btn header-btn--admin"
              onClick={onOpenAdmin}
            >
              Admin
            </button>
          )}

          <button
            type="button"
            className="header-btn header-btn--feedback"
            onClick={onOpenFeedback}
          >
            Góp ý
          </button>

          <button
            type="button"
            className="header-btn header-btn--post"
            onClick={onOpenCreatePost}
          >
            + Đăng bài
          </button>

          {currentUser ? (
            <button
              type="button"
              className="header-user-pill"
              onClick={onOpenAccount}
              title="Quản lý & chuyển tài khoản"
            >
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.displayName}
                  className="header-avatar header-avatar--img"
                />
              ) : (
                <span
                  className="header-avatar"
                  style={{ background: currentUser.avatarColor || "#1d4ed8" }}
                >
                  {getInitials(currentUser.displayName)}
                </span>
              )}
              <span className="header-user-name">{currentUser.displayName}</span>
            </button>
          ) : (
            <button
              type="button"
              className="header-btn header-btn--login"
              onClick={onOpenAuth}
            >
              Đăng nhập
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
