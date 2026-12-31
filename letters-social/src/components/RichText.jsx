import { parseLinks } from "../utils/linkify";

function RichText({ text, linkClassName = "post-link" }) {
  if (!text) return null;
  const tokens = parseLinks(text);
  return tokens.map((token, idx) =>
    token.type === "link" ? (
      <a
        key={`${idx}-${token.href}`}
        href={token.href}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClassName}
        onClick={(e) => e.stopPropagation()}
      >
        {token.text}
      </a>
    ) : (
      token.text
    )
  );
}

export default RichText;
