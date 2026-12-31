import { useEffect } from "react";
import PostCard from "./PostCard";

function NewsFeed({
  posts,
  currentUser,
  highlightedPostId = null,
  autoOpenComments = false,
  onLike,
  onAddComment,
  onEditPost,
  onDeletePost,
  onEditComment,
  onDeleteComment,
  onViewEditHistory,
  onRequireAuth,
  onViewProfile,
  onViewImage,
}) {
  console.log("Render NewsFeed");
  useEffect(() => {
    console.log("NewsFeed: effect setup");
    return () => console.log("NewsFeed: effect cleanup");
  }, []);

  if (posts.length === 0) {
    return (
      <p className="empty-feed">
        Chưa có bài viết nào. Hãy đăng bài đầu tiên!
      </p>
    );
  }

  return (
    <section className="feed">
      <h2>Bảng tin ({posts.length} bài viết)</h2>
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          currentUser={currentUser}
          isHighlighted={
            highlightedPostId !== null && String(highlightedPostId) === String(post.id)
          }
          autoOpenComments={autoOpenComments}
          onLike={onLike}
          onAddComment={onAddComment}
          onEditPost={onEditPost}
          onDeletePost={onDeletePost}
          onEditComment={onEditComment}
          onDeleteComment={onDeleteComment}
          onViewEditHistory={onViewEditHistory}
          onRequireAuth={onRequireAuth}
          onViewProfile={onViewProfile}
          onViewImage={onViewImage}
        />
      ))}
    </section>
  );
}

export default NewsFeed;
