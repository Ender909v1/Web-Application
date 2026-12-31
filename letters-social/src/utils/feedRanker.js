import { normalizePostMedia } from "./postFormat";

/**
 * Ranks posts for the Home feed using recency decay, engagement popularity,
 * friend/follow relevance, topic affinity, and author diversity so Home surfaces
 * fresh, popular, and relevant posts first, while preserving overflow posts
 * so small feeds automatically show all posts and larger feeds can expand them.
 */
export function rankHomeFeed(
  posts,
  { currentUserId, friendIds, followingIds, nowMs }
) {
  const now = typeof nowMs === "number" ? nowMs : 0;

  // Build topic affinity from posts the user has liked
  const likedTopicCounts = new Map();
  for (const post of posts) {
    if (post.liked && post.topic) {
      likedTopicCounts.set(post.topic, (likedTopicCounts.get(post.topic) || 0) + 1);
    }
  }

  const scored = posts.map((post, index) => {
    const createdMs = post.createdAt ? new Date(post.createdAt).getTime() : NaN;
    const hoursOld =
      now > 0 && !Number.isNaN(createdMs)
        ? Math.max(0, (now - createdMs) / 3600000)
        : 12 + index * 2;

    const mediaCount = normalizePostMedia(post).length;
    const engagement =
      (post.likes || 0) * 2.2 +
      (post.comments?.length || 0) * 3.5 +
      (mediaCount > 0 ? 2.5 : 0) +
      (post.location ? 1 : 0);

    const isFriend = Boolean(post.userId && friendIds.has(post.userId));
    const isFollowed = Boolean(post.userId && followingIds.has(post.userId));
    const isOwn = Boolean(currentUserId && post.userId === currentUserId);

    let relationBoost = 0;
    if (isFriend) relationBoost += 9;
    else if (isFollowed) relationBoost += 5.5;
    else if (isOwn) relationBoost += 3;

    const topicAffinity = (likedTopicCounts.get(post.topic) || 0) > 0 ? 3.5 : 0;
    const freshBonus = hoursOld < 6 ? 6 : hoursOld < 24 ? 3 : 0;

    // Gravity decay: newer posts stay boosted while high-engagement posts remain visible
    const decay = 1 / Math.pow(hoursOld + 2, 0.72);
    const score = (engagement + relationBoost + topicAffinity + freshBonus + 2) * decay;

    return { post, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // Author diversity cap for top curated slice (at most 2 posts per author first)
  const authorCounts = new Map();
  const curated = [];
  const overflow = [];
  for (const entry of scored) {
    const authorKey = entry.post.userId || entry.post.author || "unknown";
    const count = authorCounts.get(authorKey) || 0;
    if (count < 2) {
      authorCounts.set(authorKey, count + 1);
      curated.push(entry.post);
    } else {
      overflow.push(entry.post);
    }
  }

  return { curated, overflow };
}

export function rankHomePosts(posts, options) {
  const { curated, overflow } = rankHomeFeed(posts, options);
  return curated.length < 20 ? [...curated, ...overflow] : curated;
}
