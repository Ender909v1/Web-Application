import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

describe("Right Messages Sidebar & People Friends Tab", () => {
  let vite;
  let FriendsSidebar;
  let PeopleView;

  before(async () => {
    vite = await createServer({
      root: projectRoot,
      cacheDir: path.join(projectRoot, "node_modules/.vite-test"),
      logLevel: "silent",
      server: { middlewareMode: true },
      appType: "custom",
    });
    FriendsSidebar = (await vite.ssrLoadModule("/src/components/FriendsSidebar.jsx")).default;
    PeopleView = (await vite.ssrLoadModule("/src/components/PeopleView.jsx")).default;
  });

  after(async () => {
    if (vite) await vite.close();
  });

  it("FriendsSidebar renders Tin nhắn heading, preview, and unread badge when unread > 0", () => {
    const html = renderToStaticMarkup(
      React.createElement(FriendsSidebar, {
        currentUser: { id: "u1", displayName: "Minh" },
        totalUnreadCount: 3,
        conversations: [
          {
            peer: { id: "u2", display_name: "Alice", bio: "Hi" },
            lastMessage: {
              id: 10,
              sender_id: "u2",
              receiver_id: "u1",
              content: "Hello Minh!",
              created_at: new Date().toISOString(),
            },
            unreadCount: 3,
            isFriend: true,
          },
          {
            peer: { id: "u3", display_name: "Bob", bio: "Dev" },
            lastMessage: null,
            unreadCount: 0,
            isFriend: true,
          },
        ],
        onOpenChat: () => {},
        onOpenPeople: () => {},
        onOpenAuth: () => {},
      })
    );
    assert.match(html, /<h3>Tin nhắn<\/h3>/);
    assert.match(html, /chat-total-unread-badge[^>]*>3</);
    assert.match(html, /chat-unread-badge[^>]*>3</);
    assert.match(html, /Hello Minh!/);
    assert.match(html, /friend-row-btn--unread/);

    const readHtml = renderToStaticMarkup(
      React.createElement(FriendsSidebar, {
        currentUser: { id: "u1", displayName: "Minh" },
        totalUnreadCount: 0,
        conversations: [
          {
            peer: { id: "u2", display_name: "Alice", bio: "Hi" },
            lastMessage: {
              id: 10,
              sender_id: "u2",
              receiver_id: "u1",
              content: "Hello Minh!",
              created_at: new Date().toISOString(),
            },
            unreadCount: 0,
            isFriend: true,
          },
        ],
        onOpenChat: () => {},
        onOpenPeople: () => {},
        onOpenAuth: () => {},
      })
    );
    assert.doesNotMatch(readHtml, /chat-total-unread-badge/);
    assert.doesNotMatch(readHtml, /chat-unread-badge/);
  });

  it("PeopleView renders Bạn bè tab and displays accepted friends", () => {
    const html = renderToStaticMarkup(
      React.createElement(PeopleView, {
        currentUser: { id: "u1", displayName: "Minh" },
        profiles: [
          { id: "u1", display_name: "Minh", bio: "" },
          { id: "u2", display_name: "Alice Friend", bio: "Bestie" },
          { id: "u3", display_name: "Stranger", bio: "Other" },
        ],
        friendships: [
          { id: 1, requester_id: "u1", addressee_id: "u2", status: "accepted" },
        ],
        followingIds: new Set(),
        followerCounts: { u2: 4 },
        subTab: "friends",
        onChangeSubTab: () => {},
        onToggleFollow: () => {},
        onSendFriendRequest: () => {},
        onAcceptFriendRequest: () => {},
        onRemoveFriendship: () => {},
        onViewProfile: () => {},
        onStartChat: () => {},
        onOpenAuth: () => {},
      })
    );
    assert.match(html, /Bạn bè \(1\)/);
    assert.match(html, /Alice Friend/);
    assert.doesNotMatch(html, /Stranger/);
  });
});
