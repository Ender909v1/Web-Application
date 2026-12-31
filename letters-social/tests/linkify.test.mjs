import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseLinks, sliceSafePreview } from "../src/utils/linkify.js";

describe("linkify utilities", () => {
  it("parses https, http, and www links while trimming trailing punctuation", () => {
    const tokens = parseLinks(
      "Xem https://github.com/Ender909v1/Web-Application. Hoặc (www.google.com/search?q=test)!"
    );
    const links = tokens.filter((t) => t.type === "link");
    assert.deepEqual(links, [
      {
        type: "link",
        text: "https://github.com/Ender909v1/Web-Application",
        href: "https://github.com/Ender909v1/Web-Application",
      },
      {
        type: "link",
        text: "www.google.com/search?q=test",
        href: "https://www.google.com/search?q=test",
      },
    ]);
    assert.equal(tokens.map((t) => t.text).join(""), "Xem https://github.com/Ender909v1/Web-Application. Hoặc (www.google.com/search?q=test)!");
  });

  it("preserves balanced parentheses inside Wikipedia-style URLs", () => {
    const tokens = parseLinks("Đọc https://en.wikipedia.org/wiki/React_(software) nhé");
    const links = tokens.filter((t) => t.type === "link");
    assert.equal(links.length, 1);
    assert.equal(links[0].text, "https://en.wikipedia.org/wiki/React_(software)");
  });

  it("never turns javascript: or data: URIs into links", () => {
    const tokens = parseLinks("Try javascript:alert(1) and data:text/html,hi");
    assert.equal(tokens.filter((t) => t.type === "link").length, 0);
  });

  it("truncates long text without splitting a URL in half", () => {
    const prefix = "a".repeat(105) + " ";
    const url = "https://example.com/some/long/path/page";
    const full = `${prefix}${url} extra trailing words`;
    const preview = sliceSafePreview(full, 120);
    assert.ok(preview.includes(url));
    assert.ok(preview.endsWith("..."));
  });
});
