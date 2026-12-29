import { useEffect, useState } from "react";
import { canShowFeedbackButton } from "../utils/feedbackPolicy";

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
