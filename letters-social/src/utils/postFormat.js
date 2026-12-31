export const FONT_FAMILIES = [
  { label: "Mặc định", value: "default", css: "inherit" },
  { label: "Serif", value: "serif", css: 'Georgia, "Times New Roman", serif' },
  { label: "Mono", value: "mono", css: 'ui-monospace, SFMono-Regular, Consolas, monospace' },
  { label: "Viết tay", value: "cursive", css: '"Comic Sans MS", "Segoe Print", cursive' },
  { label: "Hiện đại", value: "rounded", css: '"Trebuchet MS", "Segoe UI", sans-serif' },
];

export const FONT_SIZES = [
  { label: "Nhỏ", value: "sm", css: "0.88rem" },
  { label: "Vừa", value: "md", css: "1rem" },
  { label: "Lớn", value: "lg", css: "1.22rem" },
  { label: "Rất lớn", value: "xl", css: "1.48rem" },
];

export const TEXT_COLORS = [
  "default",
  "#2563eb",
  "#dc2626",
  "#059669",
  "#7c3aed",
  "#d97706",
  "#db2777",
];

export const DEFAULT_TEXT_STYLE = {
  fontFamily: "default",
  fontSize: "md",
  color: "default",
  bold: false,
  italic: false,
  underline: false,
  align: "left",
};

const FAMILY_MAP = new Map(FONT_FAMILIES.map((f) => [f.value, f.css]));
const SIZE_MAP = new Map(FONT_SIZES.map((s) => [s.value, s.css]));
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function isDefaultColor(color) {
  return !color || color === "default" || color.toLowerCase() === "#1e293b";
}

export function isDefaultTextStyle(style) {
  if (!style) return true;
  return (
    (style.fontFamily || "default") === "default" &&
    (style.fontSize || "md") === "md" &&
    isDefaultColor(style.color) &&
    !style.bold &&
    !style.italic &&
    !style.underline &&
    (style.align || "left") === "left"
  );
}

export function getPostTextStyle(textStyle) {
  if (!textStyle || typeof textStyle !== "object") return undefined;
  const style = {};
  const familyCss = FAMILY_MAP.get(textStyle.fontFamily);
  if (familyCss && textStyle.fontFamily !== "default") {
    style.fontFamily = familyCss;
  }
  const sizeCss = SIZE_MAP.get(textStyle.fontSize);
  if (sizeCss && textStyle.fontSize !== "md") {
    style.fontSize = sizeCss;
  }
  if (
    typeof textStyle.color === "string" &&
    !isDefaultColor(textStyle.color) &&
    HEX_COLOR_RE.test(textStyle.color)
  ) {
    style.color = textStyle.color;
  }
  if (textStyle.bold) style.fontWeight = 700;
  if (textStyle.italic) style.fontStyle = "italic";
  if (textStyle.underline) style.textDecoration = "underline";
  if (textStyle.align === "center" || textStyle.align === "right") {
    style.textAlign = textStyle.align;
  }
  return Object.keys(style).length > 0 ? style : undefined;
}

export function normalizePostMedia(post) {
  if (Array.isArray(post?.media) && post.media.length > 0) {
    return post.media.filter((item) => item && typeof item.url === "string" && item.url);
  }
  if (post?.imageUrl) {
    return [{ url: post.imageUrl, type: "image" }];
  }
  return [];
}
