import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

describe("Buổi 10 React Router SPA Navigation & Pages", () => {
  let vite;
  let Navigation;
  let AboutPage;
  let ProfilePage;
  let HelpPage;

  before(async () => {
    vite = await createServer({
      root: projectRoot,
      cacheDir: path.join(projectRoot, "node_modules/.vite-test"),
      logLevel: "silent",
      server: { middlewareMode: true },
      appType: "custom",
    });
    Navigation = (await vite.ssrLoadModule("/src/components/Navigation.jsx")).default;
    AboutPage = (await vite.ssrLoadModule("/src/pages/AboutPage.jsx")).default;
    ProfilePage = (await vite.ssrLoadModule("/src/pages/ProfilePage.jsx")).default;
    HelpPage = (await vite.ssrLoadModule("/src/pages/HelpPage.jsx")).default;
  });

  after(async () => {
    if (vite) await vite.close();
  });

  it("Navigation renders Vietnamese left sidebar routes and marks only active route with end on /", () => {
    const homeHtml = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/"] },
        React.createElement(Navigation, {})
      )
    );
    for (const label of [
      "Trang chủ",
      "Tìm kiếm",
      "Thông báo",
      "Mọi người",
      "Đã thích",
      "Đang theo dõi",
      "Đăng bài",
      "Bản đồ",
      "Hồ sơ",
      "Giới thiệu",
      "Trợ giúp",
      "Cài đặt",
    ]) {
      assert.match(homeHtml, new RegExp(label));
    }
    assert.match(homeHtml, /class="left-nav-item left-nav-item--active nav-link active"[^>]*href="\/"/);

    const aboutHtml = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/about"] },
        React.createElement(Navigation, {})
      )
    );
    assert.match(aboutHtml, /class="left-nav-item nav-link"[^>]*href="\/"/);
    assert.match(aboutHtml, /class="left-nav-item left-nav-item--active nav-link active"[^>]*href="\/about"/);
  });

  it("AboutPage displays developer profile details and Buổi 10 milestones", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/about"] },
        React.createElement(AboutPage, {})
      )
    );
    assert.match(html, /Ender909/);
    assert.match(html, /CD25CT5/);
    assert.match(html, /Ứng dụng web - CD25CT\.N3/);
    assert.match(html, /github\.com\/Ender909v1/);
    assert.match(html, /Buổi 10/);
  });

  it("ProfilePage renders guest summary and signed-in profile cleanly", () => {
    const guestHtml = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/profile"] },
        React.createElement(ProfilePage, { currentUser: null, posts: [] })
      )
    );
    assert.match(guestHtml, /Hồ sơ cá nhân/);
    assert.match(guestHtml, /Chưa đăng nhập/);

    const userHtml = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/profile"] },
        React.createElement(ProfilePage, {
          currentUser: { id: "u1", displayName: "Minh Dev", email: "minh@test.app", bio: "Hi" },
          posts: [],
          followerCount: 5,
          followingCount: 3,
          friendsCount: 2,
        })
      )
    );
    assert.match(userHtml, /Minh Dev/);
    assert.match(userHtml, /Người theo dõi/);
  });

  it("HelpPage renders SPA FAQ and location handoff instructions", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/help"] },
        React.createElement(HelpPage, { canShowFeedback: true, onOpenFeedback: () => {} })
      )
    );
    assert.match(html, /Trợ giúp/);
    assert.match(html, /href="\/map"/);
    assert.match(html, /href="\/create"/);
  });
});
