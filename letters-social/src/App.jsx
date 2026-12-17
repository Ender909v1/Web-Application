import { useEffect, useState } from "react";
import Header from "./components/Header";
import NewsFeed from "./components/NewsFeed";
import Footer from "./components/Footer";
import { initialPosts } from "./data/posts";

function formatNowTime() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function App() {
  const [posts, setPosts] = useState(() =>
    initialPosts.map((post) => ({ ...post, liked: false, comments: [] }))
  );
  const [showFeed, setShowFeed] = useState(true);
  console.log("Render App");

  function handleLike(id) {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === id
          ? {
              ...post,
              likes: post.liked ? post.likes - 1 : post.likes + 1,
              liked: !post.liked,
            }
          : post
      )
    );
  }

  function handleAddComment(postId, text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const newComment = {
      id: Date.now(),
      author: "Guest",
      time: formatNowTime(),
      text: trimmed,
    };

    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, comments: [...post.comments, newComment] }
          : post
      )
    );
  }

  useEffect(() => {
    document.title = `Letters Social - ${posts.length} bài viết`;
  }, [posts.length]);

  return (
    <>
      <Header />
      <main className="page">
        <button onClick={() => setShowFeed((prev) => !prev)}>
          {showFeed ? "Ẩn bảng tin" : "Hiện bảng tin"}
        </button>
        {showFeed && (
          <NewsFeed
            posts={posts}
            onLike={handleLike}
            onAddComment={handleAddComment}
          />
        )}
      </main>
      <Footer />
      <a
        href="/Web-Application/"
        className="back-home-fab"
        aria-label="Quay về trang chủ"
        title="Quay về trang chủ"
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12H5" />
          <path d="m12 19-7-7 7-7" />
        </svg>
      </a>
    </>
  );
}

export default App;
