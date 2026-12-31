import { useEffect } from "react";
import RichText from "./RichText";

function formatHistoryTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${hh}:${mm} · ${dd}/${mo}/${yyyy}`;
}

function EditHistoryModal({ item, onClose }) {
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onClose?.();
      }
    }
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [onClose]);

  if (!item) return null;

  const isPost = item.kind === "post";
  const heading =
    item.kind === "post"
      ? "Lịch sử chỉnh sửa bài viết"
      : item.kind === "message"
        ? "Lịch sử chỉnh sửa tin nhắn"
        : "Lịch sử chỉnh sửa bình luận";
  const previousEntries = Array.isArray(item.history) ? item.history : [];

  const versions = [
    {
      label: "Hiện tại",
      isCurrent: true,
      at: item.currentAt,
      topic: item.currentTopic || null,
      body: item.currentContent ?? "",
    },
    ...previousEntries
      .map((entry, idx) => ({
        label: idx === 0 ? "Bản gốc" : `Phiên bản ${idx + 1}`,
        isCurrent: false,
        at: entry?.at || null,
        topic: entry?.topic || null,
        body: entry?.content ?? entry?.text ?? "",
      }))
      .reverse(),
  ];

  return (
    <div
      className="modal-backdrop modal-backdrop--top"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      <div
        className="modal-card edit-history-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>{heading}</h2>
            {item.author && (
              <p className="edit-history-sub">Tác giả: <strong>{item.author}</strong> · {versions.length} phiên bản</p>
            )}
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Đóng lịch sử chỉnh sửa"
          >
            ✕
          </button>
        </div>

        <ol className="edit-history-list">
          {versions.map((ver, idx) => (
            <li
              key={`${ver.label}-${ver.at || idx}`}
              className={`edit-history-item ${ver.isCurrent ? "edit-history-item--current" : ""}`}
            >
              <div className="edit-history-item-head">
                <span
                  className={`edit-history-badge ${ver.isCurrent ? "edit-history-badge--current" : ""}`}
                >
                  {ver.label}
                </span>
                {isPost && ver.topic && (
                  <span className="topic-badge">{ver.topic}</span>
                )}
                {ver.at && (
                  <span className="edit-history-time">{formatHistoryTime(ver.at)}</span>
                )}
              </div>
              <p className="edit-history-body">
                {ver.body ? <RichText text={ver.body} /> : <em>(Không có nội dung chữ)</em>}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export default EditHistoryModal;
