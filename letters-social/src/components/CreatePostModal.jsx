import { useState } from "react";

function CreatePostModal({ currentUser, onCreatePost, onClose }) {
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Chỉ hỗ trợ file ảnh.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Ảnh tối đa 4MB.");
      return;
    }
    setError("");
    setImageFile(file);
    setImageUrl("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleUrlChange(val) {
    setImageUrl(val);
    setImageFile(null);
    setPreviewUrl(val.trim());
    setError("");
  }

  function clearImage() {
    setImageFile(null);
    setImageUrl("");
    setPreviewUrl("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed && !previewUrl) {
      setError("Nhập nội dung hoặc chọn ảnh trước khi đăng.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await onCreatePost({
        content: trimmed,
        imageFile,
        imageDataUrl: previewUrl || null,
      });
      onClose();
    } catch (err) {
      setError(err?.message || "Đăng bài thất bại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Tạo bài viết mới</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>

        <p className="posting-as">
          Đăng với tư cách:{" "}
          <strong>{currentUser ? currentUser.displayName : "Guest"}</strong>
        </p>

        <form className="modal-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Nội dung bài viết</span>
            <textarea
              rows={4}
              placeholder="Bạn đang nghĩ gì?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </label>

          <div className="image-upload-group">
            <label className="upload-file-btn">
              <span>+ Chọn ảnh từ máy</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                hidden
              />
            </label>
            <input
              type="url"
              className="url-input"
              placeholder="Hoặc dán link ảnh (https://...)"
              value={imageUrl}
              onChange={(e) => handleUrlChange(e.target.value)}
            />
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
