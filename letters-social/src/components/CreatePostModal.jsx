import { useState } from "react";
import { TOPICS } from "../data/posts";

function CreatePostModal({
  currentUser,
  attachedLocation,
  onClearLocation,
  onCreatePost,
  onClose,
}) {
  const [content, setContent] = useState("");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function processImageFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Chỉ hỗ trợ file ảnh từ máy.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Ảnh tối đa 4MB.");
      return;
    }
    setError("");
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleFileChange(e) {
    processImageFile(e.target.files?.[0]);
  }

  function handlePaste(e) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          const ext = (file.type.split("/")[1] || "png").replace("jpeg", "jpg");
          const namedFile = new File([file], `pasted-${Date.now()}.${ext}`, {
            type: file.type,
          });
          processImageFile(namedFile);
          break;
        }
      }
    }
  }

  function clearImage() {
    setImageFile(null);
    setPreviewUrl("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed && !imageFile) {
      setError("Nhập nội dung hoặc chọn/dán ảnh trước khi đăng.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await onCreatePost({
        content: trimmed,
        topic,
        imageFile,
        imageDataUrl: null,
        location: attachedLocation || null,
      });
      onClose();
    } catch {
      setError("Đăng bài thất bại. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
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

        {attachedLocation && (
          <div className="attached-location-pill">
            <span>
              Vị trí đính kèm: {attachedLocation.lat.toFixed(5)}, {attachedLocation.lng.toFixed(5)}
            </span>
            <button
              type="button"
              className="clear-avatar-btn"
              onClick={onClearLocation}
            >
              Bỏ vị trí
            </button>
          </div>
        )}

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

          <label className="field">
            <span>Nội dung bài viết (Shift + Enter xuống dòng · Ctrl + V dán ảnh)</span>
            <textarea
              rows={4}
              placeholder="Bạn đang nghĩ gì? (Có thể Ctrl + V để dán ảnh)"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </label>

          <div className="image-upload-group">
            <label className="upload-file-btn">
              <span>+ Chọn ảnh từ thư mục máy (hoặc Ctrl + V dán ảnh)</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                hidden
              />
            </label>
          </div>

          {previewUrl && (
            <div className="image-preview-wrap">
              <img src={previewUrl} alt="Xem trước ảnh" className="image-preview" />
              <button
                type="button"
                className="remove-image-btn"
                onClick={clearImage}
              >
                Xóa ảnh
              </button>
            </div>
          )}

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="primary-btn" disabled={submitting}>
            {submitting ? "Đang đăng..." : "Đăng bài"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreatePostModal;
