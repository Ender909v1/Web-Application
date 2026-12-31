import { NavLink } from "react-router-dom";

function NavIcon({ id, active }) {
  const strokeWidth = active ? 2.2 : 1.9;
  switch (id) {
    case "home":
      return active ? (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true">
          <path d="M12 3.1 2.7 10.6a1 1 0 0 0 .6 1.8H5v7.6a1 1 0 0 0 1 1h4.5v-5.5h3V21H18a1 1 0 0 0 1-1v-7.6h1.7a1 1 0 0 0 .6-1.8L12 3.1Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5.5 9.5V20h13V9.5" />
          <path d="M10 20v-5.5h4V20" />
        </svg>
      );
    case "search":
      return (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.8-3.8" />
        </svg>
      );
    case "notifications":
      return active ? (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9Z" />
          <path d="M10.27 20a2 2 0 0 0 3.46 0h-3.46Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case "people":
      return active ? (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 20.5c0-3.8 3.4-6.5 7.5-6.5s7.5 2.7 7.5 6.5a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 20.5c0-3.8 3.4-6.5 7.5-6.5s7.5 2.7 7.5 6.5" />
        </svg>
      );
    case "liked":
      return active ? (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true">
          <path d="M2 21h4V9H2v12zm20-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L13.17 1 7.59 6.59C7.22 6.95 7 7.45 7 8v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-1z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 10v12" />
          <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
        </svg>
      );
    case "followed":
      return (
        <svg viewBox="0 0 24 24" width="21" height="21" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m12 2.7 2.9 5.88 6.5.94-4.7 4.58 1.11 6.47L12 17.52l-5.81 3.05 1.11-6.47-4.7-4.58 6.5-.94L12 2.7Z" />
        </svg>
      );
    case "create":
      return (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
    case "map":
      return (
        <svg viewBox="0 0 24 24" width="21" height="21" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 1 1 13 0c0 5.3-6.5 11-6.5 11Z" />
          <circle cx="12" cy="10" r="2.2" fill={active ? "#ffffff" : "none"} />
        </svg>
      );
    case "profile":
      return (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <circle cx="9.5" cy="10.5" r="2.2" fill={active ? "currentColor" : "none"} />
          <path d="M6.5 16.5c.7-1.6 1.8-2.3 3-2.3s2.3.7 3 2.3" />
          <path d="M15 9.5h3M15 13h3" />
        </svg>
      );
    case "about":
      return (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 16v-4" />
          <circle cx="12" cy="8" r="0.6" fill="currentColor" />
        </svg>
      );
    case "help":
      return (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.6-2.3 2-2.3 3.2" />
          <circle cx="12" cy="17" r="0.6" fill="currentColor" />
        </svg>
      );
    case "settings":
    default:
      return (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3.2" fill={active ? "currentColor" : "none"} />
          <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z" />
        </svg>
      );
  }
}

const PRIMARY_NAV_ITEMS = [
  { id: "home", to: "/", label: "Trang chủ", end: true },
  { id: "search", to: "/search", label: "Tìm kiếm" },
  { id: "notifications", to: "/notifications", label: "Thông báo" },
  { id: "people", to: "/people", label: "Mọi người" },
  { id: "liked", to: "/liked", label: "Đã thích" },
  { id: "followed", to: "/followed", label: "Đang theo dõi" },
];

const SECONDARY_NAV_ITEMS = [
  { id: "create", to: "/create", label: "Đăng bài" },
  { id: "map", to: "/map", label: "Bản đồ" },
  { id: "profile", to: "/profile", label: "Hồ sơ" },
  { id: "about", to: "/about", label: "Giới thiệu" },
  { id: "help", to: "/help", label: "Trợ giúp" },
  { id: "settings", to: "/settings", label: "Cài đặt" },
];

export default function Navigation({
  unreadNotificationsCount = 0,
  pendingRequestsCount = 0,
  hasSelectedLocation = false,
  onNavigate,
}) {
  function renderItem(item) {
    let badge = null;
    if (item.id === "notifications" && unreadNotificationsCount > 0) {
      badge = unreadNotificationsCount > 99 ? "99+" : unreadNotificationsCount;
    } else if (item.id === "people" && pendingRequestsCount > 0) {
      badge = pendingRequestsCount > 99 ? "99+" : pendingRequestsCount;
    }

    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={Boolean(item.end)}
        onClick={() => onNavigate?.(item.to)}
        className={({ isActive }) =>
          isActive
            ? "left-nav-item left-nav-item--active nav-link active"
            : "left-nav-item nav-link"
        }
      >
        {({ isActive }) => (
          <>
            <span className="left-nav-icon">
              <NavIcon id={item.id} active={isActive} />
              {badge !== null && <span className="left-nav-badge">{badge}</span>}
              {item.id === "create" && hasSelectedLocation && (
                <span
                  className="left-nav-dot"
                  title="Đã chọn vị trí từ trang Bản đồ"
                  aria-hidden="true"
                />
              )}
            </span>
            <span className="left-nav-label">{item.label}</span>
          </>
        )}
      </NavLink>
    );
  }

  return (
    <nav className="left-nav-list" aria-label="Điều hướng chính">
      {PRIMARY_NAV_ITEMS.map(renderItem)}
      <div className="left-nav-divider" role="separator" aria-hidden="true" />
      {SECONDARY_NAV_ITEMS.map(renderItem)}
    </nav>
  );
}
