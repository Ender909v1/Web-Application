import { useEffect, useState } from "react";
import Header from "./components/Header";
import NewsFeed from "./components/NewsFeed";
import Footer from "./components/Footer";
import AuthModal from "./components/AuthModal";
import AccountModal from "./components/AccountModal";
import CreatePostModal from "./components/CreatePostModal";
import { initialPosts } from "./data/posts";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

const STORAGE_GUEST_ID_KEY = "letters_social_guest_id_v1";
const STORAGE_SAVED_EMAILS_KEY = "letters_social_saved_profiles_v1";

function getGuestKey() {
  let id = localStorage.getItem(STORAGE_GUEST_ID_KEY);
  if (!id) {
    id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(STORAGE_GUEST_ID_KEY, id);
  }
  return `guest:${id}`;
}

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
  const [posts, setPosts] = useState(() => makeFallbackPosts());
  const [showFeed, setShowFeed] = useState(true);
  const [openModal, setOpenModal] = useState(null); // "auth" | "account" | "create" | null
  const [pendingCreatePost, setPendingCreatePost] = useState(false);

  const likerKey = currentUser ? `user:${currentUser.id}` : getGuestKey();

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

  function handleOpenCreatePost() {
    if (currentUser) {
      setOpenModal("create");
    } else {
      setPendingCreatePost(true);
      setOpenModal("auth");
    }
  }

  function handleAuthSuccess() {
    if (pendingCreatePost) {
      setPendingCreatePost(false);
      setOpenModal("create");
    } else {
      setOpenModal(null);
    }
  }

  // Sync Supabase Auth session & profile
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

  // Load posts, comments, and current liker's likes from Supabase
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    async function fetchFeed() {
      const [postsRes, likesRes] = await Promise.all([
        supabase
          .from("posts")
          .select("*, comments(*)")
          .order("created_at", { ascending: false }),
        supabase
          .from("post_likes")
          .select("post_id")
          .eq("liker_key", likerKey),
      ]);

      if (!active || postsRes.error || !Array.isArray(postsRes.data)) return;

      const likedSet = new Set(
        (likesRes.data || []).map((row) => row.post_id)
      );

      const mapped = postsRes.data.map((row) => ({
        id: row.id,
        dbId: row.id,
        author: row.author,
        avatarColor: row.author_avatar_color || null,
        authorAvatarUrl: row.author_avatar_url || null,
        time: formatNowTime(row.created_at),
        content: row.content,
        imageUrl: row.image_url || null,
        likes: row.likes || 0,
        liked: likedSet.has(row.id),
        comments: (row.comments || [])
          .slice()
          .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
          .map((c) => ({
            id: c.id,
            author: c.author,
            avatarColor: c.author_avatar_color || null,
            avatarUrl: c.author_avatar_url || null,
            time: formatNowTime(c.created_at),
            text: c.text,
          })),
      }));

      if (mapped.length > 0) {
        setPosts(mapped);
      }
    }

    fetchFeed();
    return () => {
      active = false;
    };
  }, [likerKey]);

  useEffect(() => {
    document.title = `Letters Social - ${posts.length} bài viết`;
  }, [posts.length]);

  async function handleLogin({ email, password }) {
    if (!supabase) return { error: "Chưa cấu hình Supabase." };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return {};
  }

  async function handleRegister({ email, password, displayName }) {
    if (!supabase) return { error: "Chưa cấu hình Supabase." };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });
    if (error) return { error: error.message };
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
          "Đăng ký thành công! Kiểm tra email để xác nhận (hoặc tắt Confirm email trong Supabase Auth).",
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
  }

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
  }

  async function handleCreatePost({ content, imageFile, imageDataUrl }) {
    if (!supabase || !currentUser) return;
    let finalImageUrl = imageDataUrl || null;

    if (imageFile) {
      finalImageUrl = await uploadImageToStorage(imageFile, "posts");
    }

    const { data: inserted, error: insertError } = await supabase
      .from("posts")
      .insert({
        user_id: currentUser.id,
        author: currentUser.displayName,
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
      author: inserted.author,
      avatarColor: inserted.author_avatar_color || currentUser.avatarColor,
      authorAvatarUrl: inserted.author_avatar_url || currentUser.avatarUrl,
      time: formatNowTime(inserted.created_at),
      content: inserted.content,
      imageUrl: inserted.image_url || null,
      likes: 0,
      liked: false,
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
  }

  async function handleLike(id) {
    const target = posts.find((p) => p.id === id);
    if (!target) return;

    const nextLiked = !target.liked;
    const nextLikes = Math.max(0, target.likes + (nextLiked ? 1 : -1));

    setPosts((prev) =>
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
      await supabase
        .from("posts")
        .update({ likes: nextLikes })
        .eq("id", target.dbId);
    }
  }

  async function handleAddComment(postId, text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const target = posts.find((p) => p.id === postId);
    const author = currentUser ? currentUser.displayName : "Guest";
    const avatarColor = currentUser?.avatarColor || null;
    const avatarUrl = currentUser?.avatarUrl || null;

    const tempId = `temp-${Date.now()}`;
    const optimistic = {
      id: tempId,
      author,
      avatarColor,
      avatarUrl,
      time: formatNowTime(),
      text: trimmed,
    };

    setPosts((prev) =>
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
          user_id: currentUser?.id || null,
          author,
          author_avatar_url: avatarUrl,
          author_avatar_color: avatarColor,
          text: trimmed,
        })
        .select()
        .single();

      if (inserted) {
        setPosts((prev) =>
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

  return (
    <>
      <Header
        currentUser={currentUser}
        onOpenAuth={() => {
          setPendingCreatePost(false);
          setOpenModal("auth");
        }}
        onOpenAccount={() => setOpenModal("account")}
        onOpenCreatePost={handleOpenCreatePost}
      />

      <main className="page">
        <div className="page-toolbar">
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => setShowFeed((prev) => !prev)}
          >
            {showFeed ? "Ẩn bảng tin" : "Hiện bảng tin"}
          </button>

          <button
            type="button"
            className="toolbar-btn toolbar-btn--primary"
            onClick={handleOpenCreatePost}
          >
            + Đăng bài mới
          </button>
        </div>

        {showFeed && (
          <NewsFeed
            posts={posts}
            currentUser={currentUser}
            onLike={handleLike}
            onAddComment={handleAddComment}
          />
        )}
      </main>

      <Footer />

      {openModal === "auth" && (
        <AuthModal
          accounts={savedProfiles}
          notice={pendingCreatePost ? "Đăng nhập hoặc đăng ký để đăng bài viết." : ""}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onSuccess={handleAuthSuccess}
          onClose={() => {
            setPendingCreatePost(false);
            setOpenModal(null);
          }}
        />
      )}

      {openModal === "account" && currentUser && (
        <AccountModal
          currentUser={currentUser}
          accounts={savedProfiles}
          onUpdateProfile={handleUpdateProfile}
          onOpenAddAccount={() => {
            setPendingCreatePost(false);
            setOpenModal("auth");
          }}
          onLogout={handleLogout}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === "create" && currentUser && (
        <CreatePostModal
          currentUser={currentUser}
          onCreatePost={handleCreatePost}
          onClose={() => setOpenModal(null)}
        />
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
