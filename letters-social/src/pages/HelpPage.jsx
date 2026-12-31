import { Link } from "react-router-dom";

const FAQ_ITEMS = [
  {
    q: "Làm sao gắn vị trí từ trang Bản đồ (/map) vào bài viết mới?",
    a: "Mở trang Bản đồ (/map), tìm địa điểm hoặc nhấn trực tiếp lên bản đồ để chọn tọa độ, sau đó nhấn nút 'Dùng vị trí này đăng bài' để sang /create. Vị trí sẽ tự động được gắn sẵn vào bài viết mới.",
  },
  {
    q: "Chuyển giữa các trang /, /create, /map, /profile, /about có bị mất State không?",
    a: "Không. Nhờ React Router (SPA) và việc giữ State bài viết ở component App, khi bạn chuyển trang nội bộ bằng Link/NavLink hoặc nút Back/Forward của trình duyệt, các thao tác Like, lọc chủ đề và bài viết đều được giữ nguyên.",
  },
  {
    q: "Vì sao Refresh toàn trang (F5) có thể làm mất dữ liệu nếu không có Database?",
    a: "Khi chưa có Database, dữ liệu chỉ nằm trong React State (bộ nhớ RAM của trình duyệt) nên nhấn F5 sẽ khởi tạo lại ứng dụng từ đầu. Trên Letters Social Mini hiện tại, bài viết đăng mới, bình luận, lượt thích, theo dõi, kết bạn, thông báo và tin nhắn đều được lưu trên Supabase PostgreSQL nên vẫn còn sau khi F5 (riêng các bài mô phỏng từ JSONPlaceholder chỉ lưu tạm trên trình duyệt).",
  },
  {
    q: "Cách tương tác bình luận, trả lời và nhắn tin trực tiếp?",
    a: "Đăng nhập tài khoản để thích, bình luận hoặc nhấn 'Trả lời' dưới bất kỳ bình luận nào (người được trả lời sẽ nhận thông báo realtime). Vào mục Mọi người để theo dõi hoặc kết bạn; bạn bè có thể trò chuyện trực tiếp từ thanh Bạn bè bên phải.",
  },
];

export default function HelpPage({ canShowFeedback = false, onOpenFeedback }) {
  return (
    <section className="panel-view">
      <div className="spa-page-card">
        <div className="panel-head spa-page-head">
          <div>
            <h2>Trợ giúp & Hướng dẫn</h2>
            <p className="panel-sub">
              Hướng dẫn nhanh các tính năng của Letters Social Mini 5.0 (SPA).
            </p>
          </div>
          {canShowFeedback && onOpenFeedback && (
            <button
              type="button"
              className="toolbar-btn toolbar-btn--primary"
              onClick={onOpenFeedback}
            >
              Gửi góp ý ứng dụng
            </button>
          )}
        </div>

        <div className="help-faq-list">
          {FAQ_ITEMS.map((item) => (
            <article key={item.q} className="help-faq-item">
              <h3>{item.q}</h3>
              <p>{item.a}</p>
            </article>
          ))}
        </div>

        <div className="spa-inline-actions">
          <Link to="/" className="mini-action-btn mini-action-btn--active nav-cta-link">
            Trang chủ (/)
          </Link>
          <Link to="/create" className="mini-action-btn nav-cta-link">
            Đăng bài (/create)
          </Link>
          <Link to="/map" className="mini-action-btn nav-cta-link">
            Bản đồ (/map)
          </Link>
          <Link to="/profile" className="mini-action-btn nav-cta-link">
            Hồ sơ (/profile)
          </Link>
          <Link to="/about" className="mini-action-btn nav-cta-link">
            Nhà phát triển (/about)
          </Link>
        </div>
      </div>
    </section>
  );
}
