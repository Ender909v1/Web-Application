import { NavLink } from "react-router-dom";

const NAV_ITEMS = [
  { to: "/", label: "Trang chủ", end: true },
  { to: "/create", label: "Đăng bài" },
  { to: "/map", label: "Bản đồ" },
  { to: "/profile", label: "Hồ sơ" },
  { to: "/about", label: "Giới thiệu" },
  { to: "/help", label: "Trợ giúp" },
];

export default function Navigation({ hasSelectedLocation = false }) {
  return (
    <nav className="nav spa-nav" aria-label="Điều hướng trang SPA">
      <div className="spa-nav-inner">
        {NAV_ITEMS.map(({ to, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={Boolean(end)}
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            <span>{label}</span>
            {to === "/create" && hasSelectedLocation && (
              <span
                className="nav-link-dot"
                title="Đã chọn vị trí từ trang Bản đồ"
                aria-hidden="true"
              />
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
