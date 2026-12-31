const NAV_ITEMS = [
  { id: "home", label: "Home", sub: "Nổi bật & liên quan", icon: "⌂" },
  { id: "search", label: "Search", sub: "Mới nhất → cũ nhất", icon: "⌕" },
  { id: "people", label: "People", sub: "Tìm & kết bạn", icon: "☺" },
  { id: "liked", label: "Liked", sub: "Bài đã thích", icon: "♥" },
  { id: "followed", label: "Followed", sub: "Đang theo dõi", icon: "★" },
  { id: "settings", label: "Settings", sub: "Giao diện & quyền", icon: "⚙" },
];

function LeftSidebar({
  activeTab,
  onSelectTab,
  pendingRequestsCount,
  likedCount,
  followingCount,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`left-sidebar ${mobileOpen ? "left-sidebar--open" : ""}`}
        aria-label="Điều hướng chính"
      >
        <div className="left-sidebar-head">
          <span className="sidebar-section-title">Khám phá</span>
          <button
            type="button"
            className="sidebar-mobile-close"
            onClick={onCloseMobile}
            aria-label="Đóng thanh điều hướng"
          >
            ✕
          </button>
        </div>

        <nav className="left-nav-list">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            let badge = null;
            if (item.id === "people" && pendingRequestsCount > 0) {
              badge = pendingRequestsCount;
            } else if (item.id === "liked" && likedCount > 0) {
              badge = likedCount;
            } else if (item.id === "followed" && followingCount > 0) {
              badge = followingCount;
            }

            return (
              <button
                key={item.id}
                type="button"
                className={`left-nav-item ${isActive ? "left-nav-item--active" : ""}`}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
              >
                <span className="left-nav-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="left-nav-text">
                  <strong>{item.label}</strong>
                  <small>{item.sub}</small>
                </span>
                {badge !== null && <span className="left-nav-badge">{badge}</span>}
              </button>
            );
          })}
        </nav>
      </aside>
    </>
  );
}

export default LeftSidebar;
