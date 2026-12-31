function BottomIcon({ id, active }) {
  const sw = active ? 2.3 : 1.85;
  switch (id) {
    case "home":
      return active ? (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
          <path d="M12 3.1 2.7 10.6a1 1 0 0 0 .6 1.8H5v7.6a1 1 0 0 0 1 1h4.5v-5.5h3V21H18a1 1 0 0 0 1-1v-7.6h1.7a1 1 0 0 0 .6-1.8L12 3.1Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5.5 9.5V20h13V9.5" />
          <path d="M10 20v-5.5h4V20" />
        </svg>
      );
    case "search":
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.8-3.8" />
        </svg>
      );
    case "notifications":
      return active ? (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9Z" />
          <path d="M10.27 20a2 2 0 0 0 3.46 0h-3.46Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case "people":
      return active ? (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 20.5c0-3.8 3.4-6.5 7.5-6.5s7.5 2.7 7.5 6.5a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 20.5c0-3.8 3.4-6.5 7.5-6.5s7.5 2.7 7.5 6.5" />
        </svg>
      );
    case "more":
    default:
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="17" x2="20" y2="17" />
        </svg>
      );
  }
}

const PRIMARY_ITEMS = [
  { id: "home", label: "Home" },
  { id: "search", label: "Search" },
  { id: "notifications", label: "Alerts" },
  { id: "people", label: "People" },
];

const SECONDARY_TABS = new Set(["liked", "followed", "settings"]);

function MobileBottomNav({
  activeTab,
  unreadNotificationsCount = 0,
  pendingRequestsCount = 0,
  drawerOpen = false,
  onSelectTab,
  onToggleDrawer,
}) {
  const isMoreActive = drawerOpen || SECONDARY_TABS.has(activeTab);

  return (
    <nav className="mobile-bottom-nav" aria-label="Thanh điều hướng di động">
      {PRIMARY_ITEMS.map((item) => {
        const isActive = !drawerOpen && activeTab === item.id;
        let badge = null;
        if (item.id === "notifications" && unreadNotificationsCount > 0) {
          badge = unreadNotificationsCount > 99 ? "99+" : unreadNotificationsCount;
        } else if (item.id === "people" && pendingRequestsCount > 0) {
          badge = pendingRequestsCount > 99 ? "99+" : pendingRequestsCount;
        }

        return (
          <button
            key={item.id}
            type="button"
            className={`mobile-bottom-item ${isActive ? "mobile-bottom-item--active" : ""}`}
            onClick={() => onSelectTab(item.id)}
            aria-current={isActive ? "page" : undefined}
          >
            <span className="mobile-bottom-icon">
              <BottomIcon id={item.id} active={isActive} />
              {badge !== null && <span className="mobile-bottom-badge">{badge}</span>}
            </span>
            <span className="mobile-bottom-label">{item.label}</span>
          </button>
        );
      })}

      <button
        type="button"
        className={`mobile-bottom-item ${isMoreActive ? "mobile-bottom-item--active" : ""}`}
        onClick={onToggleDrawer}
        aria-expanded={drawerOpen}
        aria-label="Mở thêm mục điều hướng"
      >
        <span className="mobile-bottom-icon">
          <BottomIcon id="more" active={isMoreActive} />
        </span>
        <span className="mobile-bottom-label">More</span>
      </button>
    </nav>
  );
}

export default MobileBottomNav;
