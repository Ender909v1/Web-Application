import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import MapErrorBoundary from "../components/MapErrorBoundary";

const MapView = lazy(() => import("../components/MapView"));

export default function MapPage({
  selectedLocation,
  onChooseLocation,
  posts = [],
  onOpenPost,
}) {
  const locatedPosts = posts.filter((p) => p.location);

  return (
    <section className="panel-view">
      <div className="spa-page-card">
        <div className="panel-head spa-page-head">
          <div>
            <h2>Bản đồ cộng đồng</h2>
            <p className="panel-sub">
              Tìm địa điểm thông minh hoặc nhấn lên bản đồ để chọn tọa độ đính kèm vào bài viết mới.
            </p>
          </div>
          {selectedLocation && (
            <Link to="/create" className="toolbar-btn toolbar-btn--primary nav-cta-link">
              Dùng vị trí này đăng bài →
            </Link>
          )}
        </div>

        <MapErrorBoundary>
          <Suspense fallback={<p className="api-status">Đang tải bản đồ...</p>}>
            <MapView
              initialLocation={selectedLocation}
              onLocationChange={onChooseLocation}
            />
          </Suspense>
        </MapErrorBoundary>

        <div className="map-coords-row">
          {selectedLocation ? (
            <>
              <p className="map-coords-text">
                Đã chọn:{" "}
                <strong>
                  {selectedLocation.name || "Vị trí tùy chọn"}
                </strong>{" "}
                ({selectedLocation.lat.toFixed(5)}, {selectedLocation.lng.toFixed(5)})
              </p>
              <div className="spa-inline-actions">
                <Link to="/create" className="mini-action-btn mini-action-btn--primary nav-cta-link">
                  Gắn vào bài viết
                </Link>
                <button
                  type="button"
                  className="clear-filter-btn"
                  onClick={() => onChooseLocation?.(null)}
                >
                  Xóa chọn
                </button>
              </div>
            </>
          ) : (
            <p className="map-coords-text">
              Nhấn bản đồ hoặc nhập tên địa điểm ở ô tìm kiếm để chọn vị trí.
            </p>
          )}
        </div>
      </div>

      <div className="spa-page-card">
        <div className="panel-head">
          <h3>Bài viết có gắn vị trí ({locatedPosts.length})</h3>
          <p className="panel-sub">Nhấn vào địa điểm để mở Google Maps hoặc xem bài viết.</p>
        </div>

        {locatedPosts.length === 0 ? (
          <p className="empty-feed">Chưa có bài viết nào đính kèm vị trí.</p>
        ) : (
          <div className="spa-located-list">
            {locatedPosts.map((post) => (
              <div key={post.id} className="spa-located-item">
                <div className="spa-located-meta">
                  <strong>{post.author}</strong>
                  <small>{post.time}</small>
                  <p>{(post.content || "(Bài viết media)").slice(0, 110)}</p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${post.location.lat},${post.location.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="post-location-tag"
                  >
                    {post.location.name ||
                      `${post.location.lat.toFixed(4)}, ${post.location.lng.toFixed(4)}`}{" "}
                    ↗
                  </a>
                </div>
                {onOpenPost && (
                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={() => onOpenPost(post.id)}
                  >
                    Xem bài
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
