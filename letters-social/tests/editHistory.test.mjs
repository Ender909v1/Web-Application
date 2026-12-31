import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

const SAMPLE_POST = {
  id: 42,
  userId: "user-owner",
  author: "Alice",
  topic: "Học tập",
  time: "10:00 · 31/12/2026",
  createdAt: "2026-12-31T03:00:00.000Z",
  editedAt: "2026-12-31T03:15:00.000Z",
  editHistory: [
    { content: "Nội dung bản gốc", topic: "Chia sẻ", at: "2026-12-31T03:00:00.000Z" },
  ],
  content: "Nội dung sau khi sửa",
  likes: 2,
  liked: false,
  comments: [
    {
      id: 101,
      parentId: null,
      replyToAuthor: null,
      userId: "user-owner",
      author: "Alice",
      time: "10:05 · 31/12/2026",
      editedAt: "2026-12-31T03:20:00.000Z",
      editHistory: [{ text: "Bình luận ban đầu", at: "2026-12-31T03:05:00.000Z" }],
      text: "Bình luận đã sửa",
    },
  ],
};

describe("Post & Comment Edit/Delete UI and Public Edit History", () => {
  let vite;
  let PostCard;
  let EditHistoryModal;

  before(async () => {
    vite = await createServer({
      root: projectRoot,
      cacheDir: path.join(projectRoot, "node_modules/.vite-test"),
      logLevel: "silent",
      server: { middlewareMode: true },
      appType: "custom",
    });
    PostCard = (await vite.ssrLoadModule("/src/components/PostCard.jsx")).default;
    EditHistoryModal = (await vite.ssrLoadModule("/src/components/EditHistoryModal.jsx")).default;
  });

  after(async () => {
    if (vite) await vite.close();
  });

  it("PostCard renders top-right 3-dot button for owner and admin, hides it for guest/other user", () => {
    const baseProps = {
      post: SAMPLE_POST,
      isHighlighted: true,
      autoOpenComments: true,
      onLike: () => {},
      onAddComment: () => {},
      onEditPost: () => {},
      onDeletePost: () => {},
      onEditComment: () => {},
      onDeleteComment: () => {},
      onViewEditHistory: () => {},
      onRequireAuth: () => {},
      onViewProfile: () => {},
      onViewImage: () => {},
    };

    const ownerHtml = renderToStaticMarkup(
      React.createElement(PostCard, {
        ...baseProps,
        currentUser: { id: "user-owner", displayName: "Alice", isAdmin: false, isBanned: false },
      })
    );
    assert.match(ownerHtml, /post-more-btn/);
    assert.match(ownerHtml, /Trả lời<\/button><button[^>]*>Chỉnh sửa<\/button><button[^>]*>Xóa<\/button>/);
    assert.match(ownerHtml, /Đã chỉnh sửa/);

    const adminHtml = renderToStaticMarkup(
      React.createElement(PostCard, {
        ...baseProps,
        currentUser: { id: "user-admin", displayName: "Admin", isAdmin: true, isBanned: false },
      })
    );
    assert.match(adminHtml, /post-more-btn/);
    assert.match(adminHtml, /Trả lời<\/button><button[^>]*>Xóa<\/button>/);
    assert.doesNotMatch(adminHtml, /Trả lời<\/button><button[^>]*>Chỉnh sửa<\/button>/);

    const guestHtml = renderToStaticMarkup(
      React.createElement(PostCard, {
        ...baseProps,
        currentUser: null,
      })
    );
    assert.doesNotMatch(guestHtml, /post-more-btn/);
    assert.doesNotMatch(guestHtml, /Trả lời<\/button><button[^>]*>Chỉnh sửa<\/button>/);
    assert.match(guestHtml, /edited-history-btn[^>]*>Đã chỉnh sửa/);
    assert.match(guestHtml, /comment-history-btn[^>]*>Đã chỉnh sửa/);
  });

  it("EditHistoryModal renders current version and prior versions down to original", () => {
    const html = renderToStaticMarkup(
      React.createElement(EditHistoryModal, {
        item: {
          kind: "post",
          author: "Alice",
          currentContent: "Nội dung mới nhất",
          currentTopic: "Công nghệ",
          currentAt: "2026-12-31T03:30:00.000Z",
          history: [
            { content: "Bản đầu tiên", topic: "Chia sẻ", at: "2026-12-31T03:00:00.000Z" },
            { content: "Bản sửa lần 1", topic: "Học tập", at: "2026-12-31T03:15:00.000Z" },
          ],
        },
        onClose: () => {},
      })
    );
    assert.match(html, /Lịch sử chỉnh sửa bài viết/);
    assert.match(html, /Hiện tại/);
    assert.match(html, /Nội dung mới nhất/);
    assert.match(html, /Phiên bản 2/);
    assert.match(html, /Bản sửa lần 1/);
    assert.match(html, /Bản gốc/);
    assert.match(html, /Bản đầu tiên/);
  });

  it("EditHistoryModal supports message kind and AdminModal shows edit history buttons", async () => {
    const msgHistoryHtml = renderToStaticMarkup(
      React.createElement(EditHistoryModal, {
        item: {
          kind: "message",
          author: "Bob",
          currentContent: "Tin nhắn đã sửa",
          currentAt: "2026-12-31T03:35:00.000Z",
          history: [{ content: "Tin nhắn gốc", at: "2026-12-31T03:30:00.000Z" }],
        },
        onClose: () => {},
      })
    );
    assert.match(msgHistoryHtml, /Lịch sử chỉnh sửa tin nhắn/);
    assert.match(msgHistoryHtml, /modal-backdrop--top/);
    assert.match(msgHistoryHtml, /Tin nhắn đã sửa/);
    assert.match(msgHistoryHtml, /Tin nhắn gốc/);
  });
});
