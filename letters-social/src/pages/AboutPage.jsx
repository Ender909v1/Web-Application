import { Link } from "react-router-dom";

const DEV_INFO = {
  name: "Ender909",
  handle: "@Ender909v1",
  avatarUrl: "https://avatars.githubusercontent.com/u/136669118?v=4",
  role: "Nhà phát triển · Sinh viên ngành Công nghệ thông tin",
  className: "CD25CT5",
  subject: "Ứng dụng web - CD25CT.N3",
  country: "Việt Nam",
  githubUrl: "https://github.com/Ender909v1",
  repoUrl: "https://github.com/Ender909v1/Web-Application",
  discordUrl: "https://discord.gg/pkURb485DX",
  portalUrl: "/Web-Application/",
};

const MILESTONES = [
  { session: "Buổi 5", detail: "Component, Props, State, useEffect và cleanup lifecycle." },
  { session: "Buổi 6", detail: "Biểu mẫu đăng bài, validation, góp ý ứng dụng và tương tác Like." },
  { session: "Buổi 7", detail: "Conditional Rendering, lọc chủ đề, lọc bài đã thích, xem thêm/thu gọn." },
  { session: "Buổi 8", detail: "Kết nối REST API (GET/POST với fetch, AbortController, Loading/Error)." },
  { session: "Buổi 9", detail: "Tích hợp bản đồ Mapbox/MapLibre, tìm địa điểm thông minh & gắn vị trí." },
  { session: "Buổi 10", detail: "React Router & SPA đa trang (/, /create, /map, /profile, /about, /help)." },
];

const TECH_TAGS = [
  "React 19",
  "React Router DOM",
  "Vite",
  "Supabase Auth & DB",
  "Supabase Realtime",
  "Mapbox / MapLibre GL",
  "ArcGIS Geocoder",
  "GitHub Actions Pages",
];

export default function AboutPage() {
  return (
    <section className="panel-view">
      <div className="spa-page-card dev-hero-card">
        <div className="dev-hero-top">
          <img
            src={DEV_INFO.avatarUrl}
            alt={DEV_INFO.name}
            className="dev-avatar"
          />
          <div className="dev-hero-meta">
            <span className="topic-badge">Nhà phát triển</span>
            <h2>{DEV_INFO.name}</h2>
            <p className="dev-handle">{DEV_INFO.handle} · {DEV_INFO.country}</p>
            <p className="panel-sub">{DEV_INFO.role}</p>
          </div>
        </div>

        <div className="spa-info-grid">
          <div className="spa-info-item">
            <span>Lớp</span>
            <strong>{DEV_INFO.className}</strong>
          </div>
          <div className="spa-info-item">
            <span>Môn học</span>
            <strong>{DEV_INFO.subject}</strong>
          </div>
          <div className="spa-info-item">
            <span>Dự án</span>
            <strong>Letters Social Mini 5.0</strong>
          </div>
          <div className="spa-info-item">
            <span>Kiến trúc</span>
            <strong>React SPA + Supabase Realtime</strong>
          </div>
        </div>

        <div className="spa-inline-actions">
          <a
            href={DEV_INFO.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="toolbar-btn toolbar-btn--primary nav-cta-link"
          >
            GitHub ({DEV_INFO.handle}) ↗
          </a>
          <a
            href={DEV_INFO.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="toolbar-btn nav-cta-link"
          >
            Source Code ↗
          </a>
          <a
            href={DEV_INFO.discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="toolbar-btn nav-cta-link"
          >
            Discord ↗
          </a>
          <a href={DEV_INFO.portalUrl} className="toolbar-btn nav-cta-link">
            Trang chủ Web-Application
          </a>
        </div>
      </div>

      <div className="spa-page-card">
        <div className="panel-head">
          <h3>Giới thiệu Letters Social Mini 5.0</h3>
          <p className="panel-sub">
            Ứng dụng mạng xã hội mini xây dựng từng bước xuyên suốt môn Ứng dụng Web, mở rộng thêm Supabase Auth, đa ảnh/video, kiểu chữ, bình luận lồng nhau, thông báo realtime, theo dõi, kết bạn, trò chuyện trực tiếp và bảng quản trị Admin.
          </p>
        </div>

        <div className="dev-tech-tags">
          {TECH_TAGS.map((tag) => (
            <span key={tag} className="source-counts">
              {tag}
            </span>
          ))}
        </div>

        <ul className="dev-milestones">
          {MILESTONES.map((m) => (
            <li key={m.session} className="dev-milestone-item">
              <span className="topic-badge">{m.session}</span>
              <span>{m.detail}</span>
            </li>
          ))}
        </ul>

        <div className="spa-inline-actions">
          <Link to="/" className="mini-action-btn mini-action-btn--active nav-cta-link">
            Khám phá Bảng tin
          </Link>
          <Link to="/help" className="mini-action-btn nav-cta-link">
            Xem hướng dẫn sử dụng
          </Link>
        </div>
      </div>
    </section>
  );
}
