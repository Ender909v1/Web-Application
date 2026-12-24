const API_URL = "https://jsonplaceholder.typicode.com/posts";

export async function getPosts(signal) {
  const response = await fetch(API_URL + "?_limit=5", { signal });
  if (!response.ok) throw new Error("Không tải được bài viết");
  const data = await response.json();
  return data.map((item) => ({
    id: `api-${item.id}`,
    isApi: true,
    author: `Thành viên ${item.userId}`,
    time: "API",
    topic: "Công nghệ",
    content: item.body,
    imageUrl: null,
    authorAvatarUrl: null,
    avatarColor: "#0891b2",
    likes: 0,
    liked: false,
    comments: [],
  }));
}

export async function sendPost(post) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: post.topic,
      body: post.content,
      userId: 1,
    }),
  });
  if (!response.ok) throw new Error("Gửi bài viết thất bại");
  return response.json();
}
