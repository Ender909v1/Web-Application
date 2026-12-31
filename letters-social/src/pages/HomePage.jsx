import { Link } from "react-router-dom";
import NewsFeed from "../components/NewsFeed";
import { TOPICS } from "../data/posts";

export default function HomePage({
  posts,
  totalPostsCount,
  dbPostsCount,
  apiPostsCount,
  remainingHomeCount = 0,
  currentUser,
  highlightedPostId = null,
  autoOpenComments = false,
  showFeed = true,
  onToggleFeed,
  loading = false,
  error = "",
  reloadingApi = false,
  onReloadApi,
  sending = false,
  sendError = "",
  topic,
  setTopic,
  likedOnly,
  setLikedOnly,
  hasActiveFilter,
  onClearFilters,
  onShowAllHomePosts,
  onLike,
  onAddComment,
  onEditPost,
  onDeletePost,
  onEditComment,
  onDeleteComment,
  onViewEditHistory,
  onRequireAuth,
  onViewProfile,
  onViewImage,
}) {
  return (
    <section className="home-page">
      <div className="page-toolbar">
        <div className="toolbar-group">
          <button
            type="button"
            className="toolbar-btn"
            onClick={onToggleFeed}
          >
            {showFeed ? "Ẩn bảng tin" : "Hiện bảng tin"}
          </button>

          <button
            type="button"
            className="toolbar-btn"
            onClick={onReloadApi}
            disabled={reloadingApi || loading}
          >
            {reloadingApi ? "Đang tải API..." : "Tải lại từ API"}
          </button>
        </div>

        <Link to="/create" className="toolbar-btn toolbar-btn--primary nav-cta-link">
          + Tạo bài viết
        </Link>
      </div>

      <p className="feed-mode-banner">
        <strong>Trang chủ</strong> · Chọn lọc bài mới, phổ biến và liên quan từ bạn bè / người bạn theo dõi
      </p>

      <div className="filter-bar">
        <div className="filter-controls">
          <label htmlFor="topic-filter" className="filter-label">
            Chủ đề:
            <select
              id="topic-filter"
              className="filter-select"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            >
              <option value="Tất cả">Tất cả</option>
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <label className="filter-checkbox">
            <input
              type="checkbox"
              checked={likedOnly}
              onChange={(e) => setLikedOnly(e.target.checked)}
            />
            <span>Chỉ xem bài đã thích</span>
          </label>
        </div>

        <div className="filter-meta">
          <span className="filter-count">
            Đang hiển thị <strong>{posts.length}/{totalPostsCount}</strong> bài viết
          </span>
          {totalPostsCount > 0 && (
            <span className="source-counts">
              Cục bộ/DB: <strong>{dbPostsCount}</strong> · API: <strong>{apiPostsCount}</strong>
            </span>
          )}
          {hasActiveFilter && (
            <button
              type="button"
              className="clear-filter-btn"
              onClick={onClearFilters}
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {loading && (
        <p className="api-status" role="status">
          Đang tải bài viết từ API...
        </p>
      )}
      {error && (
        <p className="api-error" role="alert">
          {error}. Đang dùng dữ liệu mẫu.
        </p>
      )}
      {sending && (
        <p className="api-status" role="status">
          Đang gửi bài viết...
        </p>
      )}
      {sendError && (
        <p className="api-error" role="alert">
          {sendError}
        </p>
      )}

      {showFeed && (
        <>
          <NewsFeed
            posts={posts}
            currentUser={currentUser}
            highlightedPostId={highlightedPostId}
            autoOpenComments={autoOpenComments}
            onLike={onLike}
            onAddComment={onAddComment}
            onEditPost={onEditPost}
            onDeletePost={onDeletePost}
            onEditComment={onEditComment}
            onDeleteComment={onDeleteComment}
            onViewEditHistory={onViewEditHistory}
            onRequireAuth={onRequireAuth}
            onViewProfile={onViewProfile}
            onViewImage={onViewImage}
          />
          {remainingHomeCount > 0 && (
            <div className="home-load-more-wrap">
              <button
                type="button"
                className="toolbar-btn home-load-more-btn"
                onClick={onShowAllHomePosts}
              >
                Xem thêm bài viết khác (+{remainingHomeCount})
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
