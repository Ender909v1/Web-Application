import { useState } from "react";

const EMOTE_GROUPS = [
  {
    id: "faces",
    label: "😀",
    items: [
      "😀", "😂", "🤣", "😊", "🥰", "😍", "😎", "🤩",
      "🥳", "🤔", "😮", "😢", "😭", "😡", "🤯", "😴",
      "🥺", "😜", "😇", "🫡", "🤗", "😬", "🫠", "🤓",
    ],
  },
  {
    id: "gestures",
    label: "👍",
    items: [
      "👍", "👎", "👏", "🙌", "🤝", "🙏", "💪", "✌️",
      "👌", "🫶", "❤️", "🧡", "💛", "💚", "💙", "💜",
      "🖤", "💔", "💯", "🔥", "✨", "⚡", "🎉", "🎊",
    ],
  },
  {
    id: "fun",
    label: "🚀",
    items: [
      "🚀", "💻", "📱", "🎮", "🎵", "🎬", "📸", "🎨",
      "📚", "✏️", "🏆", "⭐", "🌈", "☀️", "🌙", "🌸",
      "☕", "🧋", "🍕", "🍜", "🍰", "🐱", "🐶", "🦊",
    ],
  },
];

function EmotePicker({ onSelect, align = "left", label = "😀" }) {
  const [open, setOpen] = useState(false);
  const [groupId, setGroupId] = useState("faces");

  const activeGroup = EMOTE_GROUPS.find((g) => g.id === groupId) || EMOTE_GROUPS[0];

  return (
    <div className="emote-picker-wrap">
      <button
        type="button"
        className={`emote-trigger-btn ${open ? "emote-trigger-btn--active" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Chọn biểu cảm"
        title="Thêm emote"
      >
        {label}
      </button>

      {open && (
        <div
          className={`emote-popover ${align === "right" ? "emote-popover--right" : ""}`}
          role="dialog"
          aria-label="Bảng chọn emote"
        >
          <div className="emote-tabs">
            {EMOTE_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`emote-tab ${g.id === groupId ? "emote-tab--active" : ""}`}
                onClick={() => setGroupId(g.id)}
              >
                {g.label}
              </button>
            ))}
            <button
              type="button"
              className="emote-close-btn"
              onClick={() => setOpen(false)}
              aria-label="Đóng bảng emote"
            >
              ✕
            </button>
          </div>
          <div className="emote-grid">
            {activeGroup.items.map((emote) => (
              <button
                key={emote}
                type="button"
                className="emote-item-btn"
                onClick={() => onSelect(emote)}
              >
                {emote}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default EmotePicker;
