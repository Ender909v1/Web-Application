import { lazy, Suspense, useEffect, useState } from "react";
import Header from "./components/Header";
import NewsFeed from "./components/NewsFeed";
import Footer from "./components/Footer";
import AuthModal from "./components/AuthModal";
import AccountModal from "./components/AccountModal";
import CreatePostModal from "./components/CreatePostModal";
import AdminModal from "./components/AdminModal";
import FeedbackModal from "./components/FeedbackModal";
import UserProfileModal from "./components/UserProfileModal";
const MapView = lazy(() => import("./components/MapView"));
import { initialPosts, TOPICS } from "./data/posts";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import { getPosts, sendPost } from "./services/postService";

const STORAGE_SAVED_EMAILS_KEY = "letters_social_saved_profiles_v1";

function formatNowTime(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) return "Vừa xong";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function makeFallbackPosts() {
  return initialPosts.map((post) => ({
    ...post,
    dbId: post.id,
    liked: false,
    imageUrl: null,
    authorAvatarUrl: null,
    avatarColor: null,
    comments: [],
  }));
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

async function uploadImageToStorage(file, folder) {
  if (!supabase || !file) return null;
  const ext = file.name.split(".").pop() || "png";
  const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { error } = await supabase.storage.from("post-images").upload(filePath, file, {
    upsert: true,
  });
  if (error) throw error;
  const { data } = supabase.storage.from("post-images").getPublicUrl(filePath);
  return data.publicUrl;
}

function App() {
  const [savedProfiles, setSavedProfiles] = useState(() =>
    readJson(STORAGE_SAVED_EMAILS_KEY, [])
  );
  const [currentUser, setCurrentUser] = useState(null);
  const [dbPosts, setDbPosts] = useState(() => makeFallbackPosts());
  const [apiPosts, setApiPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadingApi, setReloadingApi] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [showFeed, setShowFeed] = useState(true);
  const [showMap, setShowMap] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [attachedLocation, setAttachedLocation] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState("Tất cả");
  const [likedOnly, setLikedOnly] = useState(false);
  const [openModal, setOpenModal] = useState(null); // "auth" | "account" | "create" | "admin" | "feedback" | null
  const [viewingProfile, setViewingProfile] = useState(null);
  const [viewingImage, setViewingImage] = useState(null);
  const [authNotice, setAuthNotice] = useState("");
  const [authInitialEmail, setAuthInitialEmail] = useState("");
  const [pendingCreatePost, setPendingCreatePost] = useState(false);

  const posts = [...dbPosts, ...apiPosts];
  const likerKey = currentUser ? `user:${currentUser.id}` : null;
  const filteredPosts = posts.filter(
    (post) =>
      (selectedTopic === "Tất cả" || post.topic === selectedTopic) &&
      (!likedOnly || post.liked)
  );
  const hasActiveFilter = selectedTopic !== "Tất cả" || likedOnly;

  console.log("Render App");

  function rememberProfile(profile) {
    if (!profile?.email) return;
    setSavedProfiles((prev) => {
      const next = [
        profile,
        ...prev.filter((p) => p.email !== profile.email),
      ].slice(0, 6);
      writeJson(STORAGE_SAVED_EMAILS_KEY, next);
      return next;
    });
  }

  function requireAuth(message, openCreateAfter = false, initialEmail = "") {
    setAuthNotice(message);
    setAuthInitialEmail(initialEmail);
    setPendingCreatePost(openCreateAfter);
    setOpenModal("auth");
  }

  function handleOpenCreatePost() {
    if (openModal === "create") {
      setOpenModal(null);
      return;
    }
    if (currentUser) {
      setOpenModal("create");
    } else {
      requireAuth("Đăng nhập hoặc đăng ký để đăng bài viết.", true);
    }
  }

  function handleAuthSuccess() {
    setAuthNotice("");
    if (pendingCreatePost) {
      setPendingCreatePost(false);
      setOpenModal("create");
    } else {
      setOpenModal(null);
    }
  }

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    async function loadProfile(user) {
      if (!user) {
        if (active) setCurrentUser(null);
        return;
      }
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;
      const profile = {
        id: user.id,
        email: user.email || "",
        displayName:
          data?.display_name ||
          user.user_metadata?.display_name ||
          (user.email ? user.email.split("@")[0] : "User"),
        bio: data?.bio || "",
        avatarColor: data?.avatar_color || "#2563eb",
        avatarUrl: data?.avatar_url || null,
        isAdmin: user.app_metadata?.role === "admin",
        isBanned: Boolean(data?.is_banned),
      };
      setCurrentUser(profile);
      rememberProfile(profile);
    }

    supabase.auth.getSession().then(({ data }) => {
      loadProfile(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      loadProfile(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    async function fetchFeed() {
      const { data: rows, error } = await supabase
        .from("posts")
        .select("*, comments(*), post_likes(liker_key)")
        .order("created_at", { ascending: false });

      if (!active || error || !Array.isArray(rows)) return;

      const mapped = rows.map((row) => {
        const likesList = row.post_likes || [];
        return {
          id: row.id,
          dbId: row.id,
          userId: row.user_id || null,
          author: row.author,
          topic: row.topic || "Chia sẻ",
          avatarColor: row.author_avatar_color || null,
          authorAvatarUrl: row.author_avatar_url || null,
          time: formatNowTime(row.created_at),
          content: row.content,
          imageUrl: row.image_url || null,
          likes: (row.likes || 0) + likesList.length,
          liked: Boolean(likerKey && likesList.some((l) => l.liker_key === likerKey)),
          comments: (row.comments || [])
            .slice()
            .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
            .map((c) => ({
              id: c.id,
              userId: c.user_id || null,
              author: c.author,
              avatarColor: c.author_avatar_color || null,
              avatarUrl: c.author_avatar_url || null,
              time: formatNowTime(c.created_at),
              text: c.text,
            })),
        };
      });

      if (mapped.length > 0) {
        setDbPosts(mapped);
      }
    }

    fetchFeed();
    return () => {
      active = false;
    };
  }, [likerKey]);

  // Buổi 8: GET bài viết từ REST API (JSONPlaceholder) kèm AbortController
  useEffect(() => {
    const controller = new AbortController();
    async function loadApiPosts() {
      try {
        setLoading(true);
        setError("");
        const fetched = await getPosts(controller.signal);
        setApiPosts((prev) => {
          const prevMap = new Map(prev.map((p) => [p.id, p]));
          return fetched.map((item) => prevMap.get(item.id) || item);
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Không tải được bài viết");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }
    loadApiPosts();
    return () => controller.abort();
  }, []);

  async function handleReloadApi() {
    try {
      setReloadingApi(true);
      setError("");
      const fetched = await getPosts();
      setApiPosts((prev) => {
        const prevMap = new Map(prev.map((p) => [p.id, p]));
        return fetched.map((item) => prevMap.get(item.id) || item);
      });
    } catch (err) {
      setError(err.message || "Không tải được bài viết");
    } finally {
      setReloadingApi(false);
    }
  }

  useEffect(() => {
    document.title = `Letters Social - ${posts.length} bài viết`;
  }, [posts.length]);

  function translateAuthError(message, mode) {
    const msg = (message || "").toLowerCase();
    if (msg.includes("already registered") || msg.includes("already exists")) {
      return "Tài khoản đã tồn tại";
    }
    if (msg.includes("invalid login credentials")) {
      return "Đăng nhập không thành công";
    }
    if (msg.includes("email not confirmed")) {
      return "Tài khoản chưa xác nhận email";
    }
    if (msg.includes("password") && msg.includes("6")) {
      return "Mật khẩu phải có ít nhất 6 ký tự";
    }
    if (msg.includes("invalid email") || msg.includes("unable to validate email")) {
      return "Email không hợp lệ";
    }
    if (msg.includes("email logins are disabled")) {
      return "Đăng nhập bằng email đang bị tắt";
    }
    return mode === "register"
      ? "Đăng ký không thành công"
      : "Đăng nhập không thành công";
  }

  async function handleLogin({ email, password }) {
    if (!supabase) return { error: "Chưa cấu hình Supabase." };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: translateAuthError(error.message, "login") };
    return {};
  }

  async function handleRegister({ email, password, displayName }) {
    if (!supabase) return { error: "Chưa cấu hình Supabase." };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });
    if (error) return { error: translateAuthError(error.message, "register") };
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return { error: "Tài khoản đã tồn tại" };
    }
    if (data.user) {
      await supabase.from("profiles").upsert({
        id: data.user.id,
        display_name: displayName,
        bio: "",
        avatar_color: "#2563eb",
        avatar_url: null,
      });
    }
    if (!data.session) {
      return {
        error:
          "Đăng ký thành công! Vui lòng xác nhận email để đăng nhập.",
      };
    }
    return {};
  }

  async function handleUpdateProfile({ displayName, bio, avatarColor, avatarUrl, avatarFile }) {
    if (!supabase || !currentUser) return;
    let finalAvatarUrl = avatarUrl || null;
    if (avatarFile) {
      finalAvatarUrl = await uploadImageToStorage(avatarFile, "avatars");
    }

    const { error } = await supabase.from("profiles").upsert({
      id: currentUser.id,
      display_name: displayName,
      bio,
      avatar_color: avatarColor,
      avatar_url: finalAvatarUrl,
    });
    if (error) throw error;

    const updated = {
      ...currentUser,
      displayName,
      bio,
      avatarColor,
      avatarUrl: finalAvatarUrl,
    };
    setCurrentUser(updated);
    rememberProfile(updated);

    // Sync updated display name & avatar onto user's own posts and comments
    await Promise.all([
      supabase
        .from("posts")
        .update({
          author: displayName,
          author_avatar_url: finalAvatarUrl,
          author_avatar_color: avatarColor,
        })
        .eq("user_id", currentUser.id),
      supabase
        .from("comments")
        .update({
          author: displayName,
          author_avatar_url: finalAvatarUrl,
          author_avatar_color: avatarColor,
        })
        .eq("user_id", currentUser.id),
    ]);

    setDbPosts((prev) =>
      prev.map((post) => ({
        ...post,
        ...(post.userId === currentUser.id
          ? {
              author: displayName,
              authorAvatarUrl: finalAvatarUrl,
              avatarColor,
            }
          : {}),
        comments: post.comments.map((c) =>
          c.userId === currentUser.id
            ? {
                ...c,
                author: displayName,
                avatarUrl: finalAvatarUrl,
                avatarColor,
              }
            : c
        ),
      }))
    );
  }

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
  }

  async function handleCreatePost({ content, topic, imageFile, imageDataUrl, location }) {
    if (!supabase || !currentUser) return;
    if (currentUser.isBanned) {
      throw new Error("Tài khoản của bạn đang bị khóa.");
    }

    setSending(true);
    setSendError("");
    try {
      await sendPost({ topic: topic || "Chia sẻ", content });

      let finalImageUrl = imageDataUrl || null;
      if (imageFile) {
        finalImageUrl = await uploadImageToStorage(imageFile, "posts");
      }

      const { data: inserted, error: insertError } = await supabase
        .from("posts")
        .insert({
          user_id: currentUser.id,
          author: currentUser.displayName,
          topic: topic || "Chia sẻ",
          author_avatar_url: currentUser.avatarUrl || null,
          author_avatar_color: currentUser.avatarColor || "#2563eb",
          content,
          image_url: finalImageUrl,
          likes: 0,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      const newPost = {
        id: inserted.id,
        dbId: inserted.id,
        userId: currentUser.id,
        author: inserted.author,
        topic: inserted.topic || topic || "Chia sẻ",
        avatarColor: inserted.author_avatar_color || currentUser.avatarColor,
        authorAvatarUrl: inserted.author_avatar_url || currentUser.avatarUrl,
        time: formatNowTime(inserted.created_at),
        content: inserted.content,
        imageUrl: inserted.image_url || null,
        location: location || null,
        likes: 0,
        liked: false,
        comments: [],
      };
      setDbPosts((prev) => [newPost, ...prev]);
      setAttachedLocation(null);
      setShowFeed(true);
      setSelectedTopic("Tất cả");
      setLikedOnly(false);
    } catch (err) {
      setSendError(err?.message || "Gửi bài viết thất bại");
      throw err;
    } finally {
      setSending(false);
    }
  }

  async function handleLike(id) {
    if (!currentUser || !likerKey) {
      requireAuth("Đăng nhập hoặc đăng ký để thích bài viết.");
      return;
    }
    const target = posts.find((p) => p.id === id);
    if (!target) return;

    const nextLiked = !target.liked;
    const nextLikes = Math.max(0, target.likes + (nextLiked ? 1 : -1));

    if (target.isApi) {
      setApiPosts((prev) =>
        prev.map((post) =>
          post.id === id ? { ...post, likes: nextLikes, liked: nextLiked } : post
        )
      );
      return;
    }

    setDbPosts((prev) =>
      prev.map((post) =>
        post.id === id ? { ...post, likes: nextLikes, liked: nextLiked } : post
      )
    );

    if (supabase && target.dbId) {
      if (nextLiked) {
        await supabase
          .from("post_likes")
          .upsert({ post_id: target.dbId, liker_key: likerKey });
      } else {
        await supabase
          .from("post_likes")
          .delete()
          .eq("post_id", target.dbId)
          .eq("liker_key", likerKey);
      }
    }
  }

  async function handleAddComment(postId, text) {
    if (!currentUser) {
      requireAuth("Đăng nhập hoặc đăng ký để bình luận.");
      return;
    }
    if (currentUser.isBanned) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    const target = posts.find((p) => p.id === postId);
    const author = currentUser.displayName;
    const avatarColor = currentUser.avatarColor || null;
    const avatarUrl = currentUser.avatarUrl || null;

    const tempId = `temp-${Date.now()}`;
    const optimistic = {
      id: tempId,
      userId: currentUser.id,
      author,
      avatarColor,
      avatarUrl,
      time: formatNowTime(),
      text: trimmed,
    };

    if (target?.isApi) {
      setApiPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? { ...post, comments: [...post.comments, optimistic] }
            : post
        )
      );
      return;
    }

    setDbPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, comments: [...post.comments, optimistic] }
          : post
      )
    );

    if (supabase && target?.dbId) {
      const { data: inserted } = await supabase
        .from("comments")
        .insert({
          post_id: target.dbId,
          user_id: currentUser.id,
          author,
          author_avatar_url: avatarUrl,
          author_avatar_color: avatarColor,
          text: trimmed,
        })
        .select()
        .single();

      if (inserted) {
        setDbPosts((prev) =>
          prev.map((post) =>
            post.id === postId
              ? {
                  ...post,
                  comments: post.comments.map((c) =>
                    c.id === tempId ? { ...c, id: inserted.id } : c
                  ),
                }
              : post
          )
        );
      }
    }
  }

  async function handleEditOwnPost(postId, { content, topic }) {
    if (!supabase || !currentUser) return;
    const { error: err } = await supabase
      .from("posts")
      .update({ content, topic })
      .eq("id", postId)
      .eq("user_id", currentUser.id);
    if (!err) {
      setDbPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, content, topic } : p))
      );
    }
  }

  async function handleDeleteOwnPost(postId) {
    if (!supabase || !currentUser) return;
    const { error: err } = await supabase
      .from("posts")
      .delete()
      .eq("id", postId)
      .eq("user_id", currentUser.id);
    if (!err) {
      setDbPosts((prev) => prev.filter((p) => p.id !== postId));
    }
  }

  async function handleAdminDeletePost(postId) {
    if (String(postId).startsWith("api-")) {
      setApiPosts((prev) => prev.filter((p) => p.id !== postId));
      return;
    }
    if (!supabase || !currentUser?.isAdmin) return;
    const { error: err } = await supabase.from("posts").delete().eq("id", postId);
    if (!err) {
      setDbPosts((prev) => prev.filter((p) => p.id !== postId));
    }
  }

  async function handleAdminChangeTopic(postId, nextTopic) {
    if (String(postId).startsWith("api-")) {
      setApiPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, topic: nextTopic } : p))
      );
      return;
    }
    if (!supabase || !currentUser?.isAdmin) return;
    const { error: err } = await supabase
      .from("posts")
      .update({ topic: nextTopic })
      .eq("id", postId);
    if (!err) {
      setDbPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, topic: nextTopic } : p))
      );
    }
  }

  async function handleAdminDeleteComment(postId, commentId) {
    if (String(postId).startsWith("api-")) {
      setApiPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) }
            : p
        )
      );
      return;
    }
    if (!supabase || !currentUser?.isAdmin) return;
    const { error: err } = await supabase.from("comments").delete().eq("id", commentId);
    if (!err) {
      setDbPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) }
            : p
        )
      );
    }
  }

  async function handleSendFeedback(message) {
    if (supabase && currentUser) {
      const { error } = await supabase.from("feedback").insert({
        user_id: currentUser.id,
        author: currentUser.displayName,
        message,
      });
      if (error) throw error;
    }
  }

  return (
    <>
      <Header
        currentUser={currentUser}
        onOpenAuth={() => {
          setAuthNotice("");
          setPendingCreatePost(false);
          setOpenModal("auth");
        }}
        onOpenAccount={() => setOpenModal("account")}
        onOpenCreatePost={handleOpenCreatePost}
        onOpenAdmin={() => setOpenModal("admin")}
        onOpenFeedback={() => setOpenModal("feedback")}
      />

      <main className="page">
        <div className="page-toolbar">
          <div className="toolbar-group">
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => setShowFeed((prev) => !prev)}
            >
              {showFeed ? "Ẩn bảng tin" : "Hiện bảng tin"}
            </button>

            <button
              type="button"
              className="toolbar-btn"
              onClick={handleReloadApi}
              disabled={reloadingApi || loading}
            >
              {reloadingApi ? "Đang tải API..." : "Tải lại từ API"}
            </button>

            <button
              type="button"
              className="toolbar-btn"
              onClick={() => setShowMap((v) => !v)}
            >
              {showMap ? "Ẩn bản đồ" : "Hiện bản đồ"}
            </button>
          </div>

          <button
            type="button"
            className="toolbar-btn toolbar-btn--primary"
            onClick={handleOpenCreatePost}
          >
            {openModal === "create" ? "Đóng biểu mẫu" : "+ Tạo bài viết"}
          </button>
        </div>

        {showMap && (
          <section className="map-panel">
            <h2>Bản đồ cộng đồng Letters Social Mini</h2>
            <Suspense fallback={<p className="api-status">Đang tải bản đồ...</p>}>
              <MapView onLocationChange={setSelectedLocation} />
            </Suspense>
            <div className="map-coords-row">
              {selectedLocation ? (
                <>
                  <p className="map-coords-text">
                    Đã chọn: {selectedLocation.lat.toFixed(5)},{" "}
                    {selectedLocation.lng.toFixed(5)}
                  </p>
                  <button
                    type="button"
                    className="toolbar-btn toolbar-btn--primary"
                    onClick={() => {
                      setAttachedLocation(selectedLocation);
                      handleOpenCreatePost();
                    }}
                  >
                    Sử dụng vị trí này cho bài đăng
                  </button>
                </>
              ) : (
                <p className="map-coords-text">
                  Nhấn vào bản đồ để chọn vị trí.
                </p>
              )}
            </div>
          </section>
        )}

        <div className="filter-bar">
          <div className="filter-controls">
            <label htmlFor="topic-filter" className="filter-label">
              Chủ đề:
              <select
                id="topic-filter"
                className="filter-select"
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
              >
                <option value="Tất cả">Tất cả</option>
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="filter-checkbox">
              <input
                type="checkbox"
                checked={likedOnly}
                onChange={(e) => setLikedOnly(e.target.checked)}
              />
              <span>Chỉ xem bài đã thích</span>
            </label>
          </div>

          <div className="filter-meta">
            <span className="filter-count">
              Đang hiển thị <strong>{filteredPosts.length}/{posts.length}</strong> bài viết
            </span>
            {posts.length > 0 && (
              <span className="source-counts">
                Cục bộ/DB: <strong>{dbPosts.length}</strong> · API: <strong>{apiPosts.length}</strong>
              </span>
            )}
            {hasActiveFilter && (
              <button
                type="button"
                className="clear-filter-btn"
                onClick={() => {
                  setSelectedTopic("Tất cả");
                  setLikedOnly(false);
                }}
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>

        {loading && (
          <p className="api-status" role="status">
            Đang tải bài viết từ API...
          </p>
        )}
        {error && (
          <p className="api-error" role="alert">
            {error}. Đang dùng dữ liệu mẫu.
          </p>
        )}
        {sending && (
          <p className="api-status" role="status">
            Đang gửi bài viết...
          </p>
        )}
        {sendError && (
          <p className="api-error" role="alert">
            {sendError}
          </p>
        )}

        {showFeed && (
          <NewsFeed
            posts={filteredPosts}
            currentUser={currentUser}
            onLike={handleLike}
            onAddComment={handleAddComment}
            onRequireAuth={() => requireAuth("Đăng nhập hoặc đăng ký để bình luận.")}
            onViewProfile={(target) => setViewingProfile(target)}
            onViewImage={(url) => setViewingImage(url)}
          />
        )}
      </main>

      <Footer />

      {openModal === "auth" && (
        <AuthModal
          key={authInitialEmail || "auth-default"}
          accounts={savedProfiles}
          initialEmail={authInitialEmail}
          notice={authNotice}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onSuccess={handleAuthSuccess}
          onClose={() => {
            setAuthNotice("");
            setAuthInitialEmail("");
            setPendingCreatePost(false);
            setOpenModal(null);
          }}
        />
      )}

      {openModal === "account" && currentUser && (
        <AccountModal
          currentUser={currentUser}
          accounts={savedProfiles}
          myPosts={posts.filter((p) => p.userId === currentUser.id)}
          onUpdateProfile={handleUpdateProfile}
          onEditOwnPost={handleEditOwnPost}
          onDeleteOwnPost={handleDeleteOwnPost}
          onOpenAddAccount={() => {
            setAuthNotice("");
            setAuthInitialEmail("");
            setPendingCreatePost(false);
            setOpenModal("auth");
          }}
          onSwitchToAccount={(email) => {
            requireAuth(`Nhập mật khẩu để chuyển sang ${email}`, false, email);
          }}
          onLogout={handleLogout}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === "create" && currentUser && (
        <CreatePostModal
          currentUser={currentUser}
          attachedLocation={attachedLocation}
          onClearLocation={() => setAttachedLocation(null)}
          onCreatePost={handleCreatePost}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === "admin" && currentUser?.isAdmin && (
        <AdminModal
          posts={posts}
          currentUser={currentUser}
          onDeletePost={handleAdminDeletePost}
          onChangePostTopic={handleAdminChangeTopic}
          onDeleteComment={handleAdminDeleteComment}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === "feedback" && (
        <FeedbackModal
          currentUser={currentUser}
          onSendFeedback={handleSendFeedback}
          onClose={() => setOpenModal(null)}
        />
      )}

      {viewingProfile && (
        <UserProfileModal
          target={viewingProfile}
          posts={posts}
          onViewImage={(url) => setViewingImage(url)}
          onClose={() => setViewingProfile(null)}
        />
      )}

      {viewingImage && (
        <div
          className="lightbox-backdrop"
          onClick={() => setViewingImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh đầy đủ"
        >
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setViewingImage(null)}
            aria-label="Đóng ảnh"
          >
            ✕
          </button>
          <img
            src={viewingImage}
            alt="Ảnh đầy đủ"
            className="lightbox-img"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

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
