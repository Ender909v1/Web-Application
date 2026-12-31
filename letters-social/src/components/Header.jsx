import { useEffect, useState } from "react";
import { canShowFeedbackButton } from "../utils/feedbackPolicy";

function getInitials(name) {
  const parts = (name || "G").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function Header({
  currentUser,
  friendsCount = 0,
  onOpenAuth,
  onOpenAccount,
  onOpenCreatePost,
  onOpenAdmin,
  onOpenFeedback,
  onOpenFriends,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    function handleKeyDown(e) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 681px)");
    function handleMediaChange(e) {
      if (e.matches) setMenuOpen(false);
    }
    mq.addEventListener("change", handleMediaChange);
    return () => mq.removeEventListener("change", handleMediaChange);
  }, []);

  function handleAction(action) {
    setMenuOpen(false);
    if (action) action();
  }

  const showFeedback = canShowFeedbackButton(currentUser);

  const userAvatar = currentUser ? (
    currentUser.avatarUrl ? (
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
    )
  ) : null;

  return (
    <>
      {menuOpen && (
        <div
          className="header-menu-backdrop"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <header className="header">
        <div className="header-inner">
          <div className="header-brand">
            <h1>Letters Social Mini</h1>
            <p>Random ahhh post</p>
          </div>

          <nav className="header-actions" aria-label="Điều hướng chính">
            {currentUser?.isAdmin && (
              <button
                type="button"
                className="header-btn header-btn--admin"
                onClick={onOpenAdmin}
              >
                Admin
              </button>
            )}

            {showFeedback && (
              <button
                type="button"
                className="header-btn header-btn--feedback"
                onClick={onOpenFeedback}
              >
                Góp ý
              </button>
            )}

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
                {userAvatar}
                <span className="header-user-name">
                  {currentUser.displayName}
                </span>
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
          </nav>

          <div className="header-mobile-controls">
            {onOpenFriends && (
              <button
                type="button"
                className="header-friends-toggle"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenFriends();
                }}
                aria-label="Mở danh sách bạn bè"
                title="Bạn bè"
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                {friendsCount > 0 && (
                  <span className="header-friends-badge">
                    {friendsCount > 99 ? "99+" : friendsCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              className={`header-menu-toggle${menuOpen ? " header-menu-toggle--open" : ""}`}
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
              aria-expanded={menuOpen}
              aria-controls="header-mobile-menu"
            >
              <span className="hamburger-line" />
              <span className="hamburger-line" />
              <span className="hamburger-line" />
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="header-mobile-menu"
            className="header-mobile-menu"
            aria-label="Menu di động"
          >
            {currentUser ? (
              <button
                type="button"
                className="header-mobile-user"
                onClick={() => handleAction(onOpenAccount)}
              >
                {userAvatar}
                <span className="header-mobile-user-info">
                  <span className="header-mobile-user-name">
                    {currentUser.displayName}
                  </span>
                  <span className="header-mobile-user-sub">
                    Quản lý & chuyển tài khoản
                  </span>
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="header-btn header-btn--login header-mobile-btn"
                onClick={() => handleAction(onOpenAuth)}
              >
                Đăng nhập
              </button>
            )}

            <button
              type="button"
              className="header-btn header-btn--post header-mobile-btn"
              onClick={() => handleAction(onOpenCreatePost)}
            >
              + Đăng bài
            </button>

            {showFeedback && (
              <button
                type="button"
                className="header-btn header-btn--feedback header-mobile-btn"
                onClick={() => handleAction(onOpenFeedback)}
              >
                Góp ý
              </button>
            )}

            {currentUser?.isAdmin && (
              <button
                type="button"
                className="header-btn header-btn--admin header-mobile-btn"
                onClick={() => handleAction(onOpenAdmin)}
              >
                Admin
              </button>
            )}
          </nav>
        )}
      </header>
    </>
  );
}

export default Header;
