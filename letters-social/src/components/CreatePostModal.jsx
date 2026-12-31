import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { TOPICS } from "../data/posts";
import {
  DEFAULT_TEXT_STYLE,
  FONT_FAMILIES,
  FONT_SIZES,
  TEXT_COLORS,
  getPostTextStyle,
  isDefaultTextStyle,
} from "../utils/postFormat";
import EmotePicker from "./EmotePicker";
import MapErrorBoundary from "./MapErrorBoundary";

const MapView = lazy(() => import("./MapView"));

const MAX_MEDIA_ITEMS = 8;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

function CreatePostModal({ currentUser, onCreatePost, onClose }) {
  const [content, setContent] = useState("");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [mediaItems, setMediaItems] = useState([]); // [{ id, file, type: 'image'|'video', previewUrl }]
  const [textStyle, setTextStyle] = useState(DEFAULT_TEXT_STYLE);
  const [showStyleBar, setShowStyleBar] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [location, setLocation] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const textareaRef = useRef(null);
  const mediaItemsRef = useRef(mediaItems);

  useEffect(() => {
    mediaItemsRef.current = mediaItems;
  }, [mediaItems]);

  useEffect(() => {
    return () => {
      mediaItemsRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, []);

  function addMediaFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const added = [];
    let errMsg = "";

    for (const file of files) {
      if (mediaItems.length + added.length >= MAX_MEDIA_ITEMS) {
        errMsg = `Tối đa ${MAX_MEDIA_ITEMS} ảnh/video cho mỗi bài viết.`;
        break;
      }
      const isImage = file.type.startsWith("image/");
      const isVideo = file.type.startsWith("video/");
      if (!isImage && !isVideo) {
        errMsg = "Chỉ hỗ trợ file ảnh hoặc video.";
        continue;
      }
      if (isImage && file.size > MAX_IMAGE_BYTES) {
        errMsg = "Mỗi ảnh tối đa 5MB.";
        continue;
      }
      if (isVideo && file.size > MAX_VIDEO_BYTES) {
        errMsg = "Mỗi video tối đa 25MB.";
        continue;
      }
      added.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        type: isVideo ? "video" : "image",
        previewUrl: URL.createObjectURL(file),
      });
    }

    setError(errMsg);
    if (added.length > 0) {
      setMediaItems((prev) => [...prev, ...added]);
    }
  }

  function handleFileChange(e) {
    addMediaFiles(e.target.files);
    e.target.value = "";
  }

  function handlePaste(e) {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedFiles = [];
    for (const item of items) {
      if (item.type.startsWith("image/") || item.type.startsWith("video/")) {
        const file = item.getAsFile();
        if (file) {
          const ext = (file.type.split("/")[1] || "png").replace("jpeg", "jpg");
          pastedFiles.push(
            new File([file], `pasted-${Date.now()}.${ext}`, { type: file.type })
          );
        }
      }
    }
    if (pastedFiles.length > 0) {
      e.preventDefault();
      addMediaFiles(pastedFiles);
    }
  }

  function removeMediaItem(id) {
    setMediaItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  }

  function insertEmote(emote) {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => prev + emote);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const next = content.slice(0, start) + emote + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + emote.length;
      el.setSelectionRange(pos, pos);
    });
  }

  function updateStyle(patch) {
    setTextStyle((prev) => ({ ...prev, ...patch }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed && mediaItems.length === 0) {
      setError("Nhập nội dung hoặc chọn ảnh/video trước khi đăng.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await onCreatePost({
        content: trimmed,
        topic,
        mediaFiles: mediaItems.map((m) => ({ file: m.file, type: m.type })),
        textStyle: isDefaultTextStyle(textStyle) ? null : textStyle,
        location,
      });
      onClose();
    } catch {
      setError("Đăng bài thất bại. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  const liveTextareaStyle = getPostTextStyle(textStyle);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal-card ${showMap || showStyleBar || mediaItems.length > 0 ? "modal-card--account" : ""}`}
        onClick={(e) => e.stopPropagation()}
        onPaste={handlePaste}
      >
        <div className="modal-header">
          <h2>Tạo bài viết mới</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>

        <p className="posting-as">
          Đăng với tư cách: <strong>{currentUser.displayName}</strong>
        </p>

        <form className="modal-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Chủ đề</span>
            <select
              className="topic-select"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <div className="field">
            <div className="field-head-row">
              <span>Nội dung bài viết (Shift + Enter xuống dòng · Ctrl + V dán ảnh)</span>
              <div className="composer-mini-tools">
                <button
                  type="button"
                  className={`style-toggle-btn ${showStyleBar ? "style-toggle-btn--active" : ""}`}
                  onClick={() => setShowStyleBar((v) => !v)}
                  title="Tùy chỉnh kiểu chữ"
                >
                  Aa Kiểu chữ
                </button>
                <EmotePicker onSelect={insertEmote} align="right" label="😀" />
              </div>
            </div>

            {showStyleBar && (
              <div className="style-toolbar">
                <div className="style-toolbar-row">
                  <select
                    className="style-select"
                    value={textStyle.fontFamily}
                    onChange={(e) => updateStyle({ fontFamily: e.target.value })}
                    aria-label="Phông chữ"
                  >
                    {FONT_FAMILIES.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>

                  <select
                    className="style-select"
                    value={textStyle.fontSize}
                    onChange={(e) => updateStyle({ fontSize: e.target.value })}
                    aria-label="Cỡ chữ"
                  >
                    {FONT_SIZES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className={`style-flag-btn ${textStyle.bold ? "style-flag-btn--active" : ""}`}
                    onClick={() => updateStyle({ bold: !textStyle.bold })}
                    title="In đậm"
                  >
                    <strong>B</strong>
                  </button>
                  <button
                    type="button"
                    className={`style-flag-btn ${textStyle.italic ? "style-flag-btn--active" : ""}`}
                    onClick={() => updateStyle({ italic: !textStyle.italic })}
                    title="In nghiêng"
                  >
                    <em>I</em>
                  </button>
                  <button
                    type="button"
                    className={`style-flag-btn ${textStyle.underline ? "style-flag-btn--active" : ""}`}
                    onClick={() => updateStyle({ underline: !textStyle.underline })}
                    title="Gạch chân"
                  >
                    <u>U</u>
                  </button>
                  <button
                    type="button"
                    className={`style-flag-btn ${textStyle.align === "center" ? "style-flag-btn--active" : ""}`}
                    onClick={() =>
                      updateStyle({ align: textStyle.align === "center" ? "left" : "center" })
                    }
                    title="Căn giữa"
                  >
                    ≡
                  </button>
                </div>

                <div className="style-toolbar-row">
                  <div className="style-color-group">
                    {TEXT_COLORS.map((color) => {
                      const isAuto = color === "default";
                      const isSelected = isAuto
                        ? !textStyle.color || textStyle.color === "default"
                        : textStyle.color.toLowerCase() === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          className={`color-swatch color-swatch--sm ${isAuto ? "color-swatch--auto" : ""} ${isSelected ? "color-swatch--active" : ""}`}
                          style={isAuto ? undefined : { background: color }}
                          onClick={() => updateStyle({ color })}
                          aria-label={isAuto ? "Màu chữ mặc định theo giao diện" : `Màu chữ ${color}`}
                          title={isAuto ? "Mặc định (đen ở Light / trắng ở Dark)" : color}
                        />
                      );
                    })}
                    <label className="custom-color-wrap" title="Chọn màu bất kỳ">
                      <input
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(textStyle.color) ? textStyle.color : "#2563eb"}
                        onChange={(e) => updateStyle({ color: e.target.value })}
                        aria-label="Màu chữ tùy chọn"
                      />
                    </label>
                  </div>

                  {!isDefaultTextStyle(textStyle) && (
                    <button
                      type="button"
                      className="clear-avatar-btn"
                      onClick={() => setTextStyle(DEFAULT_TEXT_STYLE)}
                    >
                      Đặt lại
                    </button>
                  )}
                </div>
              </div>
            )}

            <textarea
              ref={textareaRef}
              rows={4}
              style={liveTextareaStyle}
              placeholder="Bạn đang nghĩ gì? (Có thể dán ảnh, thêm emote hoặc chỉnh kiểu chữ)"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          <div className="create-attach-row">
            <label className="upload-file-btn">
              <span>+ Thêm ảnh / video ({mediaItems.length}/{MAX_MEDIA_ITEMS})</span>
              <input
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleFileChange}
                hidden
              />
            </label>

            <button
              type="button"
              className={`upload-file-btn location-toggle-btn ${showMap ? "location-toggle-btn--active" : ""}`}
              onClick={() => setShowMap((v) => !v)}
            >
              {showMap ? "Ẩn bản đồ" : "+ Chọn vị trí"}
            </button>
          </div>

          {location && (
            <div className="attached-location-pill">
              <span>
                ✓ Đã gắn vị trí:{" "}
                {location.name || `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`}
              </span>
              <button
                type="button"
                className="clear-avatar-btn"
                onClick={() => setLocation(null)}
              >
                Bỏ vị trí
              </button>
            </div>
          )}

          {showMap && (
            <div className="modal-map-box">
              <MapErrorBoundary>
                <Suspense fallback={<p className="api-status">Đang tải bản đồ...</p>}>
                  <MapView onLocationChange={setLocation} />
                </Suspense>
              </MapErrorBoundary>
              <p className="map-coords-text">
                {location
                  ? `✓ Đã chọn: ${location.name || `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`}`
                  : "Chưa chọn vị trí — nhấn trực tiếp lên bản đồ hoặc bấm chọn 1 dòng gợi ý."}
              </p>
            </div>
          )}

          {mediaItems.length > 0 && (
            <div className="media-preview-grid">
              {mediaItems.map((item) => (
                <div key={item.id} className="media-preview-cell">
                  {item.type === "video" ? (
                    <video
                      src={item.previewUrl}
                      className="media-preview-el"
                      controls
                      muted
                      playsInline
                    />
                  ) : (
                    <img
                      src={item.previewUrl}
                      alt="Xem trước"
                      className="media-preview-el"
                    />
                  )}
                  <button
                    type="button"
                    className="remove-image-btn"
                    onClick={() => removeMediaItem(item.id)}
                    aria-label="Xóa tệp"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="primary-btn" disabled={submitting}>
            {submitting ? "Đang tải lên & đăng..." : "Đăng bài"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreatePostModal;
