import { useEffect, useState } from "react";
import { canShowFeedbackButton } from "../utils/feedbackPolicy";

function Header({
  currentUser,
  unreadMessagesCount = 0,
  onOpenAuth,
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

            {!currentUser && (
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
                aria-label="Mở tin nhắn"
                title="Tin nhắn"
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                {unreadMessagesCount > 0 && (
                  <span className="header-friends-badge header-friends-badge--unread">
                    {unreadMessagesCount > 99 ? "99+" : unreadMessagesCount}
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
            {!currentUser && (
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
