const URL_REGEX = /\b((?:https?:\/\/|www\.)[^\s<>"{}|\\^`[\]]+)/gi;
const TRAILING_PUNCT_RE = /[.,!?;:'"”’›»]+$/;

function trimTrailingChars(rawUrl) {
  let url = rawUrl;
  let trailing = "";

  // Strip common sentence-ending punctuation
  const punctMatch = url.match(TRAILING_PUNCT_RE);
  if (punctMatch) {
    trailing = punctMatch[0] + trailing;
    url = url.slice(0, -punctMatch[0].length);
  }

  // Strip unbalanced closing parentheses or brackets at the end of the URL
  while (url.endsWith(")") || url.endsWith("]")) {
    const closeChar = url[url.length - 1];
    const openChar = closeChar === ")" ? "(" : "[";
    const openCount = (url.match(new RegExp(`\\${openChar}`, "g")) || []).length;
    const closeCount = (url.match(new RegExp(`\\${closeChar}`, "g")) || []).length;
    if (closeCount > openCount) {
      trailing = closeChar + trailing;
      url = url.slice(0, -1);
    } else {
      break;
    }
  }

  return { url, trailing };
}

function toSafeHref(displayUrl) {
  const candidate = /^https?:\/\//i.test(displayUrl)
    ? displayUrl
    : `https://${displayUrl}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Splits plain text into ordered text and safe http(s) link tokens.
 */
export function parseLinks(text) {
  if (typeof text !== "string" || text.length === 0) return [];
  const tokens = [];
  let lastIndex = 0;
  URL_REGEX.lastIndex = 0;

  let match;
  while ((match = URL_REGEX.exec(text)) !== null) {
    const matchStart = match.index;
    const rawMatch = match[0];

    if (matchStart > lastIndex) {
      tokens.push({ type: "text", text: text.slice(lastIndex, matchStart) });
    }

    const { url, trailing } = trimTrailingChars(rawMatch);
    const href = url ? toSafeHref(url) : null;

    if (href) {
      tokens.push({ type: "link", text: url, href });
      if (trailing) {
        tokens.push({ type: "text", text: trailing });
      }
    } else {
      tokens.push({ type: "text", text: rawMatch });
    }

    lastIndex = matchStart + rawMatch.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: "text", text: text.slice(lastIndex) });
  }

  return tokens;
}

/**
 * Truncates long post content without splitting a URL in half.
 */
export function sliceSafePreview(text, maxLen = 120) {
  if (typeof text !== "string" || text.length <= maxLen) return text || "";

  URL_REGEX.lastIndex = 0;
  let cut = maxLen;
  let match;
  while ((match = URL_REGEX.exec(text)) !== null) {
    const start = match.index;
    const { url } = trimTrailingChars(match[0]);
    const end = start + url.length;
    if (start < maxLen && end > maxLen) {
      cut = end <= maxLen + 80 ? end : start;
      break;
    }
  }

  const sliced = text.slice(0, cut).trimEnd();
  return sliced.length < text.length ? `${sliced}...` : sliced;
}
