import Navigation from "./Navigation";

function LeftSidebar({
  unreadNotificationsCount = 0,
  pendingRequestsCount = 0,
  hasSelectedLocation = false,
  mobileOpen = false,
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
        aria-label="Thanh điều hướng trái"
      >
        <button
          type="button"
          className="sidebar-mobile-close"
          onClick={onCloseMobile}
          aria-label="Đóng thanh điều hướng"
        >
          ✕
        </button>

        <Navigation
          unreadNotificationsCount={unreadNotificationsCount}
          pendingRequestsCount={pendingRequestsCount}
          hasSelectedLocation={hasSelectedLocation}
          onNavigate={onCloseMobile}
        />
      </aside>
    </>
  );
}

export default LeftSidebar;
