import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import {
  canShowFeedbackButton,
  canUseFeedback,
  validateFeedbackSubmission,
} from "../src/utils/feedbackPolicy.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

const GUEST = null;
const USER = {
  id: "user-1",
  displayName: "Minh User",
  isAdmin: false,
  isBanned: false,
};
const BANNED_USER = {
  id: "user-2",
  displayName: "Banned User",
  isAdmin: false,
  isBanned: true,
};
const ADMIN = {
  id: "admin-1",
  displayName: "Site Admin",
  isAdmin: true,
  isBanned: false,
};
const BANNED_ADMIN = {
  id: "admin-2",
  displayName: "Banned Admin",
  isAdmin: true,
  isBanned: true,
};

describe("feedbackPolicy rules", () => {
  it("shows Góp ý button for guest, regular user, and banned user, but never for admin", () => {
    assert.equal(canShowFeedbackButton(GUEST), true);
    assert.equal(canShowFeedbackButton(undefined), true);
    assert.equal(canShowFeedbackButton(USER), true);
    assert.equal(canShowFeedbackButton(BANNED_USER), true);
    assert.equal(canShowFeedbackButton(ADMIN), false);
    assert.equal(canShowFeedbackButton(BANNED_ADMIN), false);
  });

  it("allows opening feedback only for signed-in non-admin accounts", () => {
    assert.equal(canUseFeedback(GUEST), false);
    assert.equal(canUseFeedback(undefined), false);
    assert.equal(canUseFeedback(USER), true);
    assert.equal(canUseFeedback(BANNED_USER), true);
    assert.equal(canUseFeedback(ADMIN), false);
    assert.equal(canUseFeedback(BANNED_ADMIN), false);
  });

  it("blocks guest submission", () => {
    const res = validateFeedbackSubmission({
      user: GUEST,
      message: "Hello feedback",
      isSupabaseReady: true,
    });
    assert.deepEqual(res, {
      ok: false,
      error: "Bạn cần đăng nhập để gửi góp ý.",
    });
  });

  it("blocks admin submission", () => {
    const res = validateFeedbackSubmission({
      user: ADMIN,
      message: "Admin feedback",
      isSupabaseReady: true,
    });
    assert.deepEqual(res, {
      ok: false,
      error: "Tài khoản Admin không thể gửi góp ý.",
    });
  });

  it("blocks banned user submission", () => {
    const res = validateFeedbackSubmission({
      user: BANNED_USER,
      message: "Banned user feedback",
      isSupabaseReady: true,
    });
    assert.deepEqual(res, {
      ok: false,
      error: "Tài khoản của bạn đang bị khóa.",
    });
  });

  it("blocks empty, whitespace-only, and non-string feedback", () => {
    for (const bad of ["", "   ", "\n\t  ", null, undefined]) {
      const res = validateFeedbackSubmission({
        user: USER,
        message: bad,
        isSupabaseReady: true,
      });
      assert.deepEqual(res, {
        ok: false,
        error: "Vui lòng nhập nội dung góp ý.",
      });
    }
  });

  it("blocks submission when Supabase is not configured", () => {
    const res = validateFeedbackSubmission({
      user: USER,
      message: "Valid feedback",
      isSupabaseReady: false,
    });
    assert.deepEqual(res, {
      ok: false,
      error: "Chưa cấu hình Supabase.",
    });
  });

  it("accepts and trims valid feedback from regular user", () => {
    const res = validateFeedbackSubmission({
      user: USER,
      message: "  Giao diện đẹp lắm!\nThêm dark mode nhé.  ",
      isSupabaseReady: true,
    });
    assert.deepEqual(res, {
      ok: true,
      message: "Giao diện đẹp lắm!\nThêm dark mode nhé.",
    });
  });
});

describe("Header and FeedbackModal rendering across roles", () => {
  let vite;
  let Header;
  let FeedbackModal;

  before(async () => {
    vite = await createServer({
      root: projectRoot,
      cacheDir: path.join(projectRoot, "node_modules/.vite-test"),
      logLevel: "silent",
      server: { middlewareMode: true },
      appType: "custom",
    });
    Header = (await vite.ssrLoadModule("/src/components/Header.jsx")).default;
    FeedbackModal = (
      await vite.ssrLoadModule("/src/components/FeedbackModal.jsx")
    ).default;
  });

  after(async () => {
    if (vite) await vite.close();
  });

  it("Header renders Góp ý for guest and regular user, hides it for admin", () => {
    const guestHtml = renderToStaticMarkup(
      React.createElement(Header, { currentUser: GUEST })
    );
    assert.match(guestHtml, /header-btn--feedback/);
    assert.match(guestHtml, /Góp ý/);
    assert.doesNotMatch(guestHtml, /header-btn--admin/);

    const userHtml = renderToStaticMarkup(
      React.createElement(Header, { currentUser: USER })
    );
    assert.match(userHtml, /header-btn--feedback/);
    assert.match(userHtml, /Góp ý/);
    assert.doesNotMatch(userHtml, /header-btn--admin/);

    const adminHtml = renderToStaticMarkup(
      React.createElement(Header, { currentUser: ADMIN })
    );
    assert.doesNotMatch(adminHtml, /header-btn--feedback/);
    assert.doesNotMatch(adminHtml, /Góp ý/);
    assert.match(adminHtml, /header-btn--admin/);
  });

  it("FeedbackModal refuses to render for guest and admin", () => {
    const guestModal = renderToStaticMarkup(
      React.createElement(FeedbackModal, {
        currentUser: GUEST,
        onSendFeedback: async () => {},
        onClose: () => {},
      })
    );
    assert.equal(guestModal, "");

    const adminModal = renderToStaticMarkup(
      React.createElement(FeedbackModal, {
        currentUser: ADMIN,
        onSendFeedback: async () => {},
        onClose: () => {},
      })
    );
    assert.equal(adminModal, "");
  });

  it("FeedbackModal renders active form for regular user", () => {
    const userModal = renderToStaticMarkup(
      React.createElement(FeedbackModal, {
        currentUser: USER,
        onSendFeedback: async () => {},
        onClose: () => {},
      })
    );
    assert.match(userModal, /Gửi với tư cách:/);
    assert.match(userModal, /Minh User/);
    assert.doesNotMatch(userModal, /Tài khoản của bạn đang bị khóa/);
    assert.doesNotMatch(userModal, /disabled=""/);
  });

  it("FeedbackModal renders locked state for banned user", () => {
    const bannedModal = renderToStaticMarkup(
      React.createElement(FeedbackModal, {
        currentUser: BANNED_USER,
        onSendFeedback: async () => {},
        onClose: () => {},
      })
    );
    assert.match(bannedModal, /Banned User/);
    assert.match(bannedModal, /Tài khoản của bạn đang bị khóa/);
    assert.match(bannedModal, /<textarea[^>]*disabled=""/);
    assert.match(bannedModal, /<button[^>]*type="submit"[^>]*disabled=""/);
  });
});
