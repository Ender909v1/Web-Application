import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Header from "./components/Header";
import NewsFeed from "./components/NewsFeed";
import Footer from "./components/Footer";
import AuthModal from "./components/AuthModal";
import AccountModal from "./components/AccountModal";
import CreatePostModal from "./components/CreatePostModal";
import AdminModal from "./components/AdminModal";
import FeedbackModal from "./components/FeedbackModal";
import UserProfileModal from "./components/UserProfileModal";
import EditHistoryModal from "./components/EditHistoryModal";
import LeftSidebar from "./components/LeftSidebar";
import MobileBottomNav from "./components/MobileBottomNav";
import FriendsSidebar from "./components/FriendsSidebar";
import NotificationsView from "./components/NotificationsView";
import PeopleView from "./components/PeopleView";
import SettingsView from "./components/SettingsView";
import ChatBox from "./components/ChatBox";
import HomePage from "./pages/HomePage";
import CreatePostPage from "./pages/CreatePostPage";
import MapPage from "./pages/MapPage";
import ProfilePage from "./pages/ProfilePage";
import AboutPage from "./pages/AboutPage";
import HelpPage from "./pages/HelpPage";
import { initialPosts, TOPICS } from "./data/posts";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import { getPosts, sendPost } from "./services/postService";
import {
  canShowFeedbackButton,
  canUseFeedback,
  validateFeedbackSubmission,
} from "./utils/feedbackPolicy";
import { rankHomeFeed } from "./utils/feedRanker";

const TAB_PATHS = {
  home: "/",
  search: "/search",
  notifications: "/notifications",
  people: "/people",
  liked: "/liked",
  followed: "/followed",
  settings: "/settings",
};

const STORAGE_SAVED_EMAILS_KEY = "letters_social_saved_profiles_v1";
const STORAGE_SETTINGS_KEY = "letters_social_settings_v1";

const DEFAULT_SETTINGS = {
  darkMode: false,
  textSize: "md",
  allowStrangerDm: true,
  showApiPosts: true,
};

function normalizeSearchText(value) {
  return (value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatNowTime(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) return "Vừa xong";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${hh}:${mm} · ${dd}/${mo}/${yyyy}`;
}

function makeFallbackPosts() {
  return initialPosts.map((post) => ({
    ...post,
    dbId: post.id,
    createdAt: null,
    editedAt: null,
    editHistory: [],
    liked: false,
    imageUrl: null,
    media: null,
    textStyle: null,
    location: null,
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
  const location = useLocation();
  const navigate = useNavigate();

  const normalizedPath = location.pathname.replace(/\/+$/, "") || "/";
  const activeTab =
    normalizedPath === "/"
      ? "home"
      : normalizedPath === "/search"
        ? "search"
        : normalizedPath === "/notifications"
          ? "notifications"
          : normalizedPath === "/people"
            ? "people"
            : normalizedPath === "/liked"
              ? "liked"
              : normalizedPath === "/followed"
                ? "followed"
                : normalizedPath === "/settings"
                  ? "settings"
                  : "";

  function navigateToTab(tab) {
    navigate(TAB_PATHS[tab] || "/");
  }

  const [savedProfiles, setSavedProfiles] = useState(() =>
    readJson(STORAGE_SAVED_EMAILS_KEY, [])
  );
  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...readJson(STORAGE_SETTINGS_KEY, {}),
  }));
  const [currentUser, setCurrentUser] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const profilesRef = useRef([]);
  useEffect(() => {
    profilesRef.current = profiles;
  }, [profiles]);
  const [followingIds, setFollowingIds] = useState(() => new Set());
  const [followerCounts, setFollowerCounts] = useState({});
  const [friendships, setFriendships] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [allMessages, setAllMessages] = useState([]);

  const [dbPosts, setDbPosts] = useState(() => makeFallbackPosts());
  const [apiPosts, setApiPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadingApi, setReloadingApi] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const [selectedLocation, setSelectedLocation] = useState(null);
  const [peopleSubTab, setPeopleSubTab] = useState("all"); // "all" | "incoming" | "outgoing"
  const [highlightTarget, setHighlightTarget] = useState(null); // { postId, openComments } | null
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileFriendsOpen, setMobileFriendsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showFeed, setShowFeed] = useState(true);
  const [showAllHomePosts, setShowAllHomePosts] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState("Tất cả");
  const [likedOnly, setLikedOnly] = useState(false);

  const [openModal, setOpenModal] = useState(null); // "auth" | "account" | "create" | "admin" | "feedback" | null
  const [viewingProfile, setViewingProfile] = useState(null);
  const [viewingEditHistory, setViewingEditHistory] = useState(null);
  const [viewingImage, setViewingImage] = useState(null);
  const [activeChatUser, setActiveChatUser] = useState(null);
  const activeChatUserRef = useRef(null);
  useEffect(() => {
    activeChatUserRef.current = activeChatUser;
  }, [activeChatUser]);
  const [authNotice, setAuthNotice] = useState("");
  const [authInitialEmail, setAuthInitialEmail] = useState("");
  const [pendingModal, setPendingModal] = useState(null); // "create" | "feedback" | null
  const [rankTimestamp] = useState(() => Date.now());

  const posts = useMemo(
    () => (settings.showApiPosts !== false ? [...dbPosts, ...apiPosts] : dbPosts),
    [dbPosts, apiPosts, settings.showApiPosts]
  );
  const likerKey = currentUser ? `user:${currentUser.id}` : null;

  const friendIds = useMemo(() => {
    const set = new Set();
    if (!currentUser) return set;
    for (const f of friendships) {
      if (f.status !== "accepted") continue;
      if (f.requester_id === currentUser.id) set.add(f.addressee_id);
      else if (f.addressee_id === currentUser.id) set.add(f.requester_id);
    }
    return set;
  }, [friendships, currentUser]);

  const acceptedFriends = useMemo(
    () => profiles.filter((p) => friendIds.has(p.id)),
    [profiles, friendIds]
  );

  const conversations = useMemo(() => {
    if (!currentUser) return [];
    const profileMap = new Map(profiles.map((p) => [p.id, p]));
    const peerIds = new Set(acceptedFriends.map((f) => f.id));
    const lastByPeer = new Map();
    const unreadByPeer = new Map();

    for (const msg of allMessages) {
      const peerId =
        msg.sender_id === currentUser.id
          ? msg.receiver_id
          : msg.receiver_id === currentUser.id
            ? msg.sender_id
            : null;
      if (!peerId || peerId === currentUser.id) continue;
      peerIds.add(peerId);

      const prevLast = lastByPeer.get(peerId);
      if (
        !prevLast ||
        new Date(msg.created_at).getTime() >= new Date(prevLast.created_at).getTime()
      ) {
        lastByPeer.set(peerId, msg);
      }

      if (msg.sender_id === peerId && msg.receiver_id === currentUser.id && !msg.read_at) {
        unreadByPeer.set(peerId, (unreadByPeer.get(peerId) || 0) + 1);
      }
    }

    const items = [];
    for (const peerId of peerIds) {
      const peer = profileMap.get(peerId);
      if (!peer) continue;
      items.push({
        peer,
        lastMessage: lastByPeer.get(peerId) || null,
        unreadCount: unreadByPeer.get(peerId) || 0,
        isFriend: friendIds.has(peerId),
      });
    }

    items.sort((a, b) => {
      const ta = a.lastMessage?.created_at ? new Date(a.lastMessage.created_at).getTime() : 0;
      const tb = b.lastMessage?.created_at ? new Date(b.lastMessage.created_at).getTime() : 0;
      if (tb !== ta) return tb - ta;
      return (a.peer.display_name || "").localeCompare(b.peer.display_name || "");
    });

    return items;
  }, [currentUser, profiles, acceptedFriends, allMessages, friendIds]);

  const totalUnreadMessages = useMemo(
    () => conversations.reduce((sum, item) => sum + item.unreadCount, 0),
    [conversations]
  );

  const pendingIncomingCount = useMemo(() => {
    if (!currentUser) return 0;
    return friendships.filter(
      (f) => f.addressee_id === currentUser.id && f.status === "pending"
    ).length;
  }, [friendships, currentUser]);

  const visibleNotifications = useMemo(
    () => (currentUser ? notifications : []),
    [currentUser, notifications]
  );

  const unreadNotificationsCount = useMemo(
    () => visibleNotifications.filter((n) => !n.is_read).length,
    [visibleNotifications]
  );

  const likedPostsCount = useMemo(
    () => posts.filter((p) => p.liked).length,
    [posts]
  );

  const homeFeedBuckets = useMemo(
    () =>
      rankHomeFeed(posts, {
        currentUserId: currentUser?.id || null,
        friendIds,
        followingIds,
        nowMs: rankTimestamp,
      }),
    [posts, currentUser?.id, friendIds, followingIds, rankTimestamp]
  );

  const chronologicalPosts = useMemo(() => {
    return [...posts].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  }, [posts]);

  const allPosters = useMemo(() => {
    const map = new Map();
    for (const p of profiles) {
      map.set(`uid:${p.id}`, {
        key: `uid:${p.id}`,
        userId: p.id,
        name: p.display_name || "Thành viên",
        bio: p.bio || "",
        avatarUrl: p.avatar_url || null,
        avatarColor: p.avatar_color || "#2563eb",
        postCount: 0,
        followerCount: followerCounts[p.id] || 0,
      });
    }
    for (const post of posts) {
      const key = post.userId
        ? `uid:${post.userId}`
        : `name:${(post.author || "Thành viên").trim().toLowerCase()}`;
      const existing = map.get(key);
      if (existing) {
        existing.postCount += 1;
      } else {
        map.set(key, {
          key,
          userId: post.userId || null,
          name: post.author || "Thành viên",
          bio: "",
          avatarUrl: post.authorAvatarUrl || null,
          avatarColor: post.avatarColor || "#2563eb",
          postCount: 1,
          followerCount: post.userId ? followerCounts[post.userId] || 0 : 0,
        });
      }
    }
    return [...map.values()].sort(
      (a, b) => b.postCount - a.postCount || a.name.localeCompare(b.name)
    );
  }, [profiles, posts, followerCounts]);

  const matchedPosters = useMemo(() => {
    const qNorm = normalizeSearchText(searchQuery.trim());
    if (!qNorm) return [];
    return allPosters.filter(
      (poster) =>
        normalizeSearchText(poster.name).includes(qNorm) ||
        normalizeSearchText(poster.bio).includes(qNorm)
    );
  }, [allPosters, searchQuery]);

  const homeFiltered = useMemo(() => {
    const matchesHomeFilter = (post) =>
      (selectedTopic === "Tất cả" || post.topic === selectedTopic) &&
      (!likedOnly || post.liked);

    const curated = homeFeedBuckets.curated.filter(matchesHomeFilter);
    const overflow = homeFeedBuckets.overflow.filter(matchesHomeFilter);
    const autoExpand = curated.length < 20;

    if (autoExpand || showAllHomePosts) {
      return {
        posts: [...curated, ...overflow],
        remainingCount: 0,
      };
    }

    return {
      posts: curated,
      remainingCount: overflow.length,
    };
  }, [homeFeedBuckets, selectedTopic, likedOnly, showAllHomePosts]);

  const displayedPosts = useMemo(() => {
    if (activeTab === "home") {
      return homeFiltered.posts;
    }
    if (activeTab === "search") {
      const qNorm = normalizeSearchText(searchQuery.trim());
      return chronologicalPosts.filter((post) => {
        if (selectedTopic !== "Tất cả" && post.topic !== selectedTopic) return false;
        if (!qNorm) return true;
        return (
          normalizeSearchText(post.content).includes(qNorm) ||
          normalizeSearchText(post.author).includes(qNorm) ||
          normalizeSearchText(post.topic).includes(qNorm) ||
          normalizeSearchText(post.location?.name).includes(qNorm)
        );
      });
    }
    if (activeTab === "liked") {
      return chronologicalPosts.filter((post) => post.liked);
    }
    if (activeTab === "followed") {
      return chronologicalPosts.filter(
        (post) => post.userId && followingIds.has(post.userId)
      );
    }
    return [];
  }, [
    activeTab,
    homeFiltered.posts,
    chronologicalPosts,
    selectedTopic,
    searchQuery,
    followingIds,
  ]);

  const hasHomeFilter = selectedTopic !== "Tất cả" || likedOnly;
  const hasSearchFilter =
    selectedTopic !== "Tất cả" || searchQuery.trim() !== "";

  console.log("Render App");

  // Scroll to top cleanly when switching SPA routes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  // Apply Dark Mode & Text Size globally
  useEffect(() => {
    document.documentElement.dataset.theme = settings.darkMode ? "dark" : "light";
    document.documentElement.dataset.fontSize = settings.textSize || "md";
    writeJson(STORAGE_SETTINGS_KEY, settings);
  }, [settings]);

  // Mobile edge-swipe gestures & Escape / scroll-lock for left/right drawers
  useEffect(() => {
    if (!mobileNavOpen && !mobileFriendsOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKeyDown(e) {
      if (e.key === "Escape") {
        setMobileNavOpen(false);
        setMobileFriendsOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileNavOpen, mobileFriendsOpen]);

  useEffect(() => {
    let startX = 0;
    let startY = 0;
    let tracking = false;

    function handleTouchStart(e) {
      if (e.touches.length !== 1) return;
      if (openModal || viewingProfile || viewingImage || activeChatUser) return;
      const target = e.target;
      if (
        target instanceof Element &&
        target.closest(".map-container, .search-poster-chips, input, textarea, select")
      ) {
        return;
      }
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
    }

    function handleTouchEnd(e) {
      if (!tracking || e.changedTouches.length !== 1) return;
      tracking = false;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.5) return;

      const vw = window.innerWidth;
      if (mobileNavOpen && dx < -56) {
        setMobileNavOpen(false);
      } else if (mobileFriendsOpen && dx > 56) {
        setMobileFriendsOpen(false);
      } else if (!mobileNavOpen && !mobileFriendsOpen) {
        if (vw <= 820 && startX <= 32 && dx > 56) {
          setMobileNavOpen(true);
        } else if (vw <= 960 && startX >= vw - 32 && dx < -56) {
          setMobileFriendsOpen(true);
        }
      }
    }

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [
    mobileNavOpen,
    mobileFriendsOpen,
    openModal,
    viewingProfile,
    viewingImage,
    activeChatUser,
  ]);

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

  function requireAuth(message, nextModal = null, initialEmail = "") {
    setAuthNotice(message);
    setAuthInitialEmail(initialEmail);
    setPendingModal(nextModal);
    setOpenModal("auth");
  }

  function handleOpenCreatePost() {
    if (openModal === "create") {
      setOpenModal(null);
      return;
    }
    if (currentUser) {
      if (normalizedPath === "/create") return;
      setOpenModal("create");
    } else {
      requireAuth("Đăng nhập hoặc đăng ký để đăng bài viết.", normalizedPath === "/create" ? null : "create");
    }
  }

  function handleOpenFeedback() {
    if (currentUser?.isAdmin) return;
    if (openModal === "feedback") {
      setOpenModal(null);
      return;
    }
    if (canUseFeedback(currentUser)) {
      setOpenModal("feedback");
    } else {
      requireAuth("Đăng nhập hoặc đăng ký để gửi góp ý ứng dụng.", "feedback");
    }
  }

  function handleAuthSuccess(loggedInUser) {
    setAuthNotice("");
    const nextModal = pendingModal;
    setPendingModal(null);
    if (nextModal === "create") {
      setOpenModal("create");
    } else if (nextModal === "feedback") {
      const isAdminAccount = loggedInUser?.app_metadata?.role === "admin";
      setOpenModal(isAdminAccount ? null : "feedback");
    } else {
      setOpenModal(null);
    }
  }

  // Load auth session & user profile
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    async function loadProfile(user) {
      if (!user) {
        if (active) {
          setCurrentUser(null);
          setFollowingIds(new Set());
          setFriendships([]);
          setNotifications([]);
          setAllMessages([]);
          setPeopleSubTab("all");
          setActiveChatUser(null);
        }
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
        allowStrangerDm: data?.allow_stranger_dm !== false,
      };
      setCurrentUser(profile);
      rememberProfile(profile);

      if (data) {
        setSettings((prev) => ({
          ...prev,
          ...(data.settings && typeof data.settings === "object" ? data.settings : {}),
          allowStrangerDm: data.allow_stranger_dm !== false,
        }));
      }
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

  // Load all public profiles + current user's follows & friendships
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    async function loadSocialGraph() {
      const [profilesRes, allFollowsRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, display_name, bio, avatar_color, avatar_url, role, is_banned, allow_stranger_dm")
          .order("created_at", { ascending: false }),
        supabase.from("follows").select("follower_id, following_id"),
      ]);

      if (!active) return;
      if (!profilesRes.error && Array.isArray(profilesRes.data)) {
        setProfiles(profilesRes.data);
      }

      if (!allFollowsRes.error && Array.isArray(allFollowsRes.data)) {
        const counts = {};
        const myFollowing = new Set();
        for (const row of allFollowsRes.data) {
          counts[row.following_id] = (counts[row.following_id] || 0) + 1;
          if (currentUser?.id && row.follower_id === currentUser.id) {
            myFollowing.add(row.following_id);
          }
        }
        setFollowerCounts(counts);
        if (currentUser?.id) {
          setFollowingIds(myFollowing);
        }
      }

      if (!currentUser?.id) return;

      const friendsRes = await supabase
        .from("friendships")
        .select("*")
        .or(`requester_id.eq.${currentUser.id},addressee_id.eq.${currentUser.id}`);

      if (!active) return;
      if (!friendsRes.error && Array.isArray(friendsRes.data)) {
        setFriendships(friendsRes.data);
      }
    }

    loadSocialGraph();
    return () => {
      active = false;
    };
  }, [currentUser?.id]);

  // Load notifications & subscribe realtime
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !currentUser?.id) return;
    let active = true;

    async function loadNotifications() {
      const { data, error: notifErr } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(60);

      if (!active || notifErr || !Array.isArray(data)) return;
      setNotifications(data);
    }

    loadNotifications();

    const channel = supabase
      .channel(`notifications:${currentUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${currentUser.id}`,
        },
        (payload) => {
          const row = payload.new;
          if (!row) return;
          setNotifications((prev) =>
            prev.some((n) => n.id === row.id) ? prev : [row, ...prev]
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${currentUser.id}`,
        },
        (payload) => {
          const row = payload.new;
          if (!row) return;
          setNotifications((prev) =>
            prev.map((n) => (n.id === row.id ? row : n))
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${currentUser.id}`,
        },
        (payload) => {
          const oldRow = payload.old;
          if (!oldRow?.id) return;
          setNotifications((prev) => prev.filter((n) => n.id !== oldRow.id));
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [currentUser?.id]);

  // Load all user's DM messages & keep unread counts synced in realtime
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !currentUser?.id) return;
    let active = true;

    async function loadInboxMessages() {
      const { data, error: msgErr } = await supabase
        .from("messages")
        .select("id, sender_id, receiver_id, content, created_at, edited_at, edit_history, read_at")
        .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`)
        .order("created_at", { ascending: true });

      if (!active || msgErr || !Array.isArray(data)) return;
      setAllMessages(data);
    }

    loadInboxMessages();

    const channel = supabase
      .channel(`inbox-messages:${currentUser.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const msg = payload.new;
          if (!msg?.id) return;
          const involvesMe =
            msg.sender_id === currentUser.id || msg.receiver_id === currentUser.id;
          if (!involvesMe) return;

          const peerId = msg.sender_id === currentUser.id ? msg.receiver_id : msg.sender_id;
          if (!profilesRef.current.some((p) => p.id === peerId)) {
            supabase
              .from("profiles")
              .select("id, display_name, bio, avatar_color, avatar_url, role, is_banned, allow_stranger_dm")
              .eq("id", peerId)
              .maybeSingle()
              .then(({ data: peerProfile }) => {
                if (!active || !peerProfile) return;
                setProfiles((prev) =>
                  prev.some((p) => p.id === peerProfile.id) ? prev : [peerProfile, ...prev]
                );
              });
          }

          const isOpenPeer =
            activeChatUserRef.current?.id === msg.sender_id &&
            msg.receiver_id === currentUser.id;

          if (isOpenPeer && !msg.read_at) {
            const readAt = new Date().toISOString();
            const marked = { ...msg, read_at: readAt };
            setAllMessages((prev) =>
              prev.some((m) => m.id === msg.id) ? prev : [...prev, marked]
            );
            supabase
              .from("messages")
              .update({ read_at: readAt })
              .eq("id", msg.id)
              .eq("receiver_id", currentUser.id);
          } else {
            setAllMessages((prev) =>
              prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
            );
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        (payload) => {
          const msg = payload.new;
          if (!msg?.id) return;
          setAllMessages((prev) =>
            prev.map((m) => (m.id === msg.id ? { ...m, ...msg } : m))
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages" },
        (payload) => {
          const oldId = payload.old?.id;
          if (!oldId) return;
          setAllMessages((prev) => prev.filter((m) => m.id !== oldId));
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [currentUser?.id]);

  // Load posts from Supabase
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    async function fetchFeed() {
      const { data: rows, error: fetchErr } = await supabase
        .from("posts")
        .select("*, comments(*), post_likes(liker_key)")
        .order("created_at", { ascending: false });

      if (!active || fetchErr || !Array.isArray(rows)) return;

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
          createdAt: row.created_at || null,
          editedAt: row.edited_at || null,
          editHistory: Array.isArray(row.edit_history) ? row.edit_history : [],
          time: formatNowTime(row.created_at),
          content: row.content,
          imageUrl: row.image_url || null,
          media: Array.isArray(row.media) ? row.media : null,
          textStyle: row.text_style || null,
          location: row.location || null,
          likes: (row.likes || 0) + likesList.length,
          liked: Boolean(likerKey && likesList.some((l) => l.liker_key === likerKey)),
          comments: (row.comments || [])
            .slice()
            .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
            .map((c) => ({
              id: c.id,
              parentId: c.parent_id || null,
              replyToAuthor: c.reply_to_author || null,
              userId: c.user_id || null,
              author: c.author,
              avatarColor: c.author_avatar_color || null,
              avatarUrl: c.author_avatar_url || null,
              createdAt: c.created_at || null,
              editedAt: c.edited_at || null,
              editHistory: Array.isArray(c.edit_history) ? c.edit_history : [],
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

  // Buổi 8: GET REST API posts with AbortController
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
    const { data, error: loginErr } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (loginErr) return { error: translateAuthError(loginErr.message, "login") };
    return { user: data.user };
  }

  async function handleRegister({ email, password, displayName }) {
    if (!supabase) return { error: "Chưa cấu hình Supabase." };
    const { data, error: regErr } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });
    if (regErr) return { error: translateAuthError(regErr.message, "register") };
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
        allow_stranger_dm: true,
      });
    }
    if (!data.session) {
      return {
        error: "Đăng ký thành công! Vui lòng xác nhận email để đăng nhập.",
      };
    }
    return { user: data.user };
  }

  async function handleUpdateProfile({ displayName, bio, avatarColor, avatarUrl, avatarFile }) {
    if (!supabase || !currentUser) return;
    let finalAvatarUrl = avatarUrl || null;
    if (avatarFile) {
      finalAvatarUrl = await uploadImageToStorage(avatarFile, "avatars");
    }

    const { error: upsertErr } = await supabase.from("profiles").upsert({
      id: currentUser.id,
      display_name: displayName,
      bio,
      avatar_color: avatarColor,
      avatar_url: finalAvatarUrl,
    });
    if (upsertErr) throw upsertErr;

    const updated = {
      ...currentUser,
      displayName,
      bio,
      avatarColor,
      avatarUrl: finalAvatarUrl,
    };
    setCurrentUser(updated);
    rememberProfile(updated);

    setProfiles((prev) =>
      prev.map((p) =>
        p.id === currentUser.id
          ? { ...p, display_name: displayName, bio, avatar_color: avatarColor, avatar_url: finalAvatarUrl }
          : p
      )
    );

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

  async function handleChangeSettings(nextSettings) {
    setSettings(nextSettings);
    if (supabase && currentUser) {
      await supabase
        .from("profiles")
        .update({
          allow_stranger_dm: nextSettings.allowStrangerDm,
          settings: {
            darkMode: nextSettings.darkMode,
            textSize: nextSettings.textSize,
            showApiPosts: nextSettings.showApiPosts,
          },
        })
        .eq("id", currentUser.id);

      setProfiles((prev) =>
        prev.map((p) =>
          p.id === currentUser.id
            ? { ...p, allow_stranger_dm: nextSettings.allowStrangerDm }
            : p
        )
      );
    }
  }

  async function createNotification({
    targetUserId,
    type,
    postId = null,
    message = "",
  }) {
    if (
      !supabase ||
      !currentUser ||
      !targetUserId ||
      targetUserId === currentUser.id
    ) {
      return;
    }
    await supabase.from("notifications").insert({
      user_id: targetUserId,
      actor_id: currentUser.id,
      actor_name: currentUser.displayName,
      actor_avatar_url: currentUser.avatarUrl || null,
      actor_avatar_color: currentUser.avatarColor || "#2563eb",
      type,
      post_id: postId,
      message: (message || "").slice(0, 140),
      is_read: false,
    });
  }

  async function handleMarkNotificationRead(notifId) {
    if (!currentUser) return;
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, is_read: true } : n))
    );
    if (supabase) {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notifId)
        .eq("user_id", currentUser.id);
    }
  }

  async function handleMarkAllNotificationsRead() {
    if (!currentUser) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    if (supabase) {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", currentUser.id)
        .eq("is_read", false);
    }
  }

  async function handleDeleteNotification(notifId) {
    if (!currentUser) return;
    setNotifications((prev) => prev.filter((n) => n.id !== notifId));
    if (supabase) {
      await supabase
        .from("notifications")
        .delete()
        .eq("id", notifId)
        .eq("user_id", currentUser.id);
    }
  }

  function handleOpenPostFromNotification(postId, options = {}) {
    navigate("/search");
    setSearchQuery("");
    setSelectedTopic("Tất cả");
    setLikedOnly(false);
    setShowFeed(true);
    setHighlightTarget({
      postId,
      openComments: Boolean(options.openComments),
    });
    setTimeout(() => {
      const el = document.getElementById(`post-${postId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 80);
    setTimeout(() => {
      setHighlightTarget((prev) =>
        prev && String(prev.postId) === String(postId) ? null : prev
      );
    }, 3500);
  }

  async function handleToggleFollow(targetUserId) {
    if (!currentUser) {
      requireAuth("Đăng nhập để theo dõi người dùng.");
      return;
    }
    if (!supabase || targetUserId === currentUser.id) return;

    const already = followingIds.has(targetUserId);
    setFollowingIds((prev) => {
      const next = new Set(prev);
      if (already) next.delete(targetUserId);
      else next.add(targetUserId);
      return next;
    });
    setFollowerCounts((prev) => ({
      ...prev,
      [targetUserId]: Math.max(0, (prev[targetUserId] || 0) + (already ? -1 : 1)),
    }));

    if (already) {
      const { error: unfollowErr } = await supabase
        .from("follows")
        .delete()
        .eq("follower_id", currentUser.id)
        .eq("following_id", targetUserId);
      if (unfollowErr) {
        setFollowingIds((prev) => new Set([...prev, targetUserId]));
        setFollowerCounts((prev) => ({
          ...prev,
          [targetUserId]: (prev[targetUserId] || 0) + 1,
        }));
      }
    } else {
      const { error: followErr } = await supabase
        .from("follows")
        .upsert(
          { follower_id: currentUser.id, following_id: targetUserId },
          { ignoreDuplicates: true }
        );
      if (followErr) {
        setFollowingIds((prev) => {
          const next = new Set(prev);
          next.delete(targetUserId);
          return next;
        });
        setFollowerCounts((prev) => ({
          ...prev,
          [targetUserId]: Math.max(0, (prev[targetUserId] || 1) - 1),
        }));
      } else {
        createNotification({ targetUserId, type: "follow" });
      }
    }
  }

  async function handleSendFriendRequest(targetUserId) {
    if (!currentUser) {
      requireAuth("Đăng nhập để gửi lời mời kết bạn.");
      return;
    }
    if (!supabase || targetUserId === currentUser.id) return;
    const { data, error: err } = await supabase
      .from("friendships")
      .insert({
        requester_id: currentUser.id,
        addressee_id: targetUserId,
        status: "pending",
      })
      .select()
      .single();
    if (!err && data) {
      setFriendships((prev) => [...prev, data]);
      createNotification({ targetUserId, type: "friend_request" });
    }
  }

  async function handleAcceptFriendRequest(friendshipId) {
    if (!supabase || !currentUser) return;
    const { data, error: err } = await supabase
      .from("friendships")
      .update({ status: "accepted" })
      .eq("id", friendshipId)
      .select()
      .single();
    if (!err && data) {
      setFriendships((prev) => prev.map((f) => (f.id === friendshipId ? data : f)));
      createNotification({
        targetUserId: data.requester_id,
        type: "friend_accepted",
      });
    }
  }

  async function handleRemoveFriendship(friendshipId) {
    if (!supabase || !currentUser) return;
    const { error: err } = await supabase
      .from("friendships")
      .delete()
      .eq("id", friendshipId);
    if (!err) {
      setFriendships((prev) => prev.filter((f) => f.id !== friendshipId));
    }
  }

  async function markConversationRead(peerId) {
    if (!currentUser?.id || !peerId) return;
    const nowIso = new Date().toISOString();
    setAllMessages((prev) => {
      let changed = false;
      const next = prev.map((m) => {
        if (m.sender_id === peerId && m.receiver_id === currentUser.id && !m.read_at) {
          changed = true;
          return { ...m, read_at: nowIso };
        }
        return m;
      });
      return changed ? next : prev;
    });

    if (supabase) {
      await supabase
        .from("messages")
        .update({ read_at: nowIso })
        .eq("sender_id", peerId)
        .eq("receiver_id", currentUser.id)
        .is("read_at", null);
    }
  }

  function handleOpenChat(peer) {
    if (!peer?.id) return;
    setActiveChatUser(peer);
    markConversationRead(peer.id);
  }

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
    setNotifications([]);
    setAllMessages([]);
    setPeopleSubTab("all");
    setActiveChatUser(null);
  }

  async function handleCreatePost({
    content,
    topic,
    mediaFiles = [],
    textStyle = null,
    location = null,
  }) {
    if (!supabase || !currentUser) return;
    if (currentUser.isBanned) {
      throw new Error("Tài khoản của bạn đang bị khóa.");
    }

    setSending(true);
    setSendError("");
    try {
      await sendPost({ topic: topic || "Chia sẻ", content: content || "(Media)" });

      const uploadedMedia = await Promise.all(
        mediaFiles.map(async ({ file, type }) => {
          const url = await uploadImageToStorage(file, type === "video" ? "videos" : "posts");
          return { url, type };
        })
      );

      const firstImage = uploadedMedia.find((m) => m.type === "image")?.url || null;

      const { data: inserted, error: insertError } = await supabase
        .from("posts")
        .insert({
          user_id: currentUser.id,
          author: currentUser.displayName,
          topic: topic || "Chia sẻ",
          author_avatar_url: currentUser.avatarUrl || null,
          author_avatar_color: currentUser.avatarColor || "#2563eb",
          content,
          image_url: firstImage,
          media: uploadedMedia.length > 0 ? uploadedMedia : null,
          text_style: textStyle || null,
          location: location || null,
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
        createdAt: inserted.created_at || new Date().toISOString(),
        editedAt: null,
        editHistory: [],
        time: formatNowTime(inserted.created_at),
        content: inserted.content,
        imageUrl: inserted.image_url || firstImage,
        media: Array.isArray(inserted.media)
          ? inserted.media
          : uploadedMedia.length > 0
            ? uploadedMedia
            : null,
        textStyle: inserted.text_style || textStyle || null,
        location: inserted.location || location || null,
        likes: 0,
        liked: false,
        comments: [],
      };
      setDbPosts((prev) => [newPost, ...prev]);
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
        const { error: likeErr } = await supabase
          .from("post_likes")
          .upsert(
            { post_id: target.dbId, liker_key: likerKey },
            { ignoreDuplicates: true }
          );
        if (!likeErr && target.userId && target.userId !== currentUser.id) {
          createNotification({
            targetUserId: target.userId,
            type: "like",
            postId: target.dbId,
            message: target.content || "Bài viết có ảnh/video",
          });
        }
      } else {
        await supabase
          .from("post_likes")
          .delete()
          .eq("post_id", target.dbId)
          .eq("liker_key", likerKey);
      }
    }
  }

  async function handleAddComment(postId, text, replyMeta = null) {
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
    const parentId = replyMeta?.rootCommentId || null;
    const replyToAuthor = replyMeta?.replyToAuthor || null;
    const replyToUserId = replyMeta?.replyToUserId || null;

    const tempId = `temp-${Date.now()}`;
    const optimistic = {
      id: tempId,
      parentId,
      replyToAuthor,
      userId: currentUser.id,
      author,
      avatarColor,
      avatarUrl,
      createdAt: new Date().toISOString(),
      editedAt: null,
      editHistory: [],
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
      const numericParentId =
        parentId !== null && Number.isFinite(Number(parentId))
          ? Number(parentId)
          : null;

      const { data: inserted } = await supabase
        .from("comments")
        .insert({
          post_id: target.dbId,
          parent_id: numericParentId,
          reply_to_author: replyToAuthor,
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
                    c.id === tempId
                      ? {
                          ...c,
                          id: inserted.id,
                          parentId: inserted.parent_id || parentId,
                        }
                      : c
                  ),
                }
              : post
          )
        );
        if (replyToUserId && replyToUserId !== currentUser.id) {
          createNotification({
            targetUserId: replyToUserId,
            type: "reply",
            postId: target.dbId,
            message: trimmed,
          });
        }
        if (
          target.userId &&
          target.userId !== currentUser.id &&
          target.userId !== replyToUserId
        ) {
          createNotification({
            targetUserId: target.userId,
            type: "comment",
            postId: target.dbId,
            message: trimmed,
          });
        }
      }
    }
  }

  async function handleEditOwnPost(postId, { content, topic }) {
    if (!supabase || !currentUser) return;
    const { data, error: err } = await supabase
      .from("posts")
      .update({ content, topic })
      .eq("id", postId)
      .eq("user_id", currentUser.id)
      .select("content, topic, edited_at, edit_history")
      .single();
    if (err) {
      throw new Error("Không thể lưu chỉnh sửa bài viết.");
    }
    if (data) {
      setDbPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                content: data.content,
                topic: data.topic || topic,
                editedAt: data.edited_at || p.editedAt,
                editHistory: Array.isArray(data.edit_history)
                  ? data.edit_history
                  : p.editHistory,
              }
            : p
        )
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

  async function handleDeletePost(postId) {
    if (!currentUser) return;
    if (String(postId).startsWith("api-")) {
      if (currentUser.isAdmin) {
        setApiPosts((prev) => prev.filter((p) => p.id !== postId));
      }
      return;
    }
    if (!supabase) return;
    let query = supabase.from("posts").delete().eq("id", postId);
    if (!currentUser.isAdmin) {
      query = query.eq("user_id", currentUser.id);
    }
    const { error: err } = await query;
    if (!err) {
      setDbPosts((prev) => prev.filter((p) => p.id !== postId));
    }
  }

  async function handleEditComment(postId, commentId, nextText) {
    if (!currentUser) return;
    const trimmed = nextText.trim();
    if (!trimmed) return;

    if (String(postId).startsWith("api-")) {
      const nowIso = new Date().toISOString();
      setApiPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: p.comments.map((c) => {
                  if (c.id !== commentId) return c;
                  const history = [
                    ...(Array.isArray(c.editHistory) ? c.editHistory : []),
                    { text: c.text, at: c.editedAt || c.createdAt || nowIso },
                  ];
                  return { ...c, text: trimmed, editedAt: nowIso, editHistory: history };
                }),
              }
            : p
        )
      );
      return;
    }

    if (!supabase) return;
    const { data, error: err } = await supabase
      .from("comments")
      .update({ text: trimmed })
      .eq("id", commentId)
      .eq("user_id", currentUser.id)
      .select("text, edited_at, edit_history")
      .single();

    if (err) {
      throw new Error("Không thể chỉnh sửa bình luận.");
    }
    if (data) {
      setDbPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: p.comments.map((c) =>
                  c.id === commentId
                    ? {
                        ...c,
                        text: data.text,
                        editedAt: data.edited_at || c.editedAt,
                        editHistory: Array.isArray(data.edit_history)
                          ? data.edit_history
                          : c.editHistory,
                      }
                    : c
                ),
              }
            : p
        )
      );
    }
  }

  async function handleDeleteComment(postId, commentId) {
    if (!currentUser) return;
    const keepComment = (c) =>
      c.id !== commentId && String(c.parentId) !== String(commentId);

    if (String(postId).startsWith("api-")) {
      setApiPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: p.comments.filter(keepComment) }
            : p
        )
      );
      return;
    }

    if (!supabase) return;
    let query = supabase.from("comments").delete().eq("id", commentId);
    if (!currentUser.isAdmin) {
      query = query.eq("user_id", currentUser.id);
    }
    const { error: err } = await query;
    if (!err) {
      setDbPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: p.comments.filter(keepComment) }
            : p
        )
      );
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
    const { data, error: err } = await supabase
      .from("posts")
      .update({ topic: nextTopic })
      .eq("id", postId)
      .select("topic, edited_at, edit_history")
      .single();
    if (!err) {
      setDbPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                topic: data?.topic || nextTopic,
                editedAt: data?.edited_at || p.editedAt,
                editHistory: Array.isArray(data?.edit_history)
                  ? data.edit_history
                  : p.editHistory,
              }
            : p
        )
      );
    }
  }

  async function handleAdminDeleteComment(postId, commentId) {
    const keepComment = (c) =>
      c.id !== commentId && String(c.parentId) !== String(commentId);
    if (String(postId).startsWith("api-")) {
      setApiPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: p.comments.filter(keepComment) }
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
            ? { ...p, comments: p.comments.filter(keepComment) }
            : p
        )
      );
    }
  }

  async function handleSendFeedback(message) {
    const check = validateFeedbackSubmission({
      user: currentUser,
      message,
      isSupabaseReady: Boolean(supabase),
    });
    if (!check.ok) {
      throw new Error(check.error);
    }
    const { error: fbErr } = await supabase.from("feedback").insert({
      user_id: currentUser.id,
      author: currentUser.displayName,
      message: check.message,
    });
    if (fbErr) throw fbErr;
  }

  const searchFeedElement = (
    <>
      <div className="page-toolbar">
        <div className="toolbar-group">
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => setShowFeed((prev) => !prev)}
          >
            {showFeed ? "Ẩn bảng tin" : "Hiện bảng tin"}
          </button>
        </div>

        <Link to="/create" className="toolbar-btn toolbar-btn--primary nav-cta-link">
          + Tạo bài viết
        </Link>
      </div>

      <div className="search-tab-bar">
        <input
          type="text"
          className="view-search-input"
          placeholder="Tìm bài viết hoặc người đăng (mới nhất → cũ nhất)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Tìm bài viết hoặc người đăng"
        />

        {searchQuery.trim() === "" ? (
          allPosters.some((p) => p.postCount > 0) && (
            <div className="search-poster-chips" aria-label="Người đăng">
              <span className="search-poster-chips-label">Người đăng:</span>
              {allPosters
                .filter((p) => p.postCount > 0)
                .slice(0, 12)
                .map((poster) => (
                  <button
                    key={poster.key}
                    type="button"
                    className="search-poster-chip"
                    onClick={() => setSearchQuery(poster.name)}
                    title={`Tìm bài viết của ${poster.name}`}
                  >
                    {poster.avatarUrl ? (
                      <img
                        src={poster.avatarUrl}
                        alt={poster.name}
                        className="search-chip-avatar search-chip-avatar--img"
                      />
                    ) : (
                      <span
                        className="search-chip-avatar"
                        style={{ background: poster.avatarColor }}
                      >
                        {getInitials(poster.name)}
                      </span>
                    )}
                    <span>{poster.name}</span>
                    <small>({poster.postCount})</small>
                  </button>
                ))}
            </div>
          )
        ) : (
          matchedPosters.length > 0 && (
            <section className="search-posters-box" aria-label="Người đăng phù hợp">
              <h3>Người đăng ({matchedPosters.length})</h3>
              <div className="search-posters-list">
                {matchedPosters.map((poster) => (
                  <div key={poster.key} className="search-poster-card">
                    <button
                      type="button"
                      className="search-poster-info"
                      onClick={() =>
                        setViewingProfile({
                          userId: poster.userId,
                          name: poster.name,
                          avatarUrl: poster.avatarUrl,
                          avatarColor: poster.avatarColor,
                        })
                      }
                    >
                      {poster.avatarUrl ? (
                        <img
                          src={poster.avatarUrl}
                          alt={poster.name}
                          className="friend-avatar friend-avatar--img"
                        />
                      ) : (
                        <span
                          className="friend-avatar"
                          style={{ background: poster.avatarColor }}
                        >
                          {getInitials(poster.name)}
                        </span>
                      )}
                      <span className="search-poster-meta">
                        <strong>{poster.name}</strong>
                        <small>
                          {poster.postCount} bài viết
                          {poster.userId ? ` · ${poster.followerCount} người theo dõi` : ""}
                          {poster.bio ? ` · ${poster.bio}` : ""}
                        </small>
                      </span>
                    </button>
                    <div className="search-poster-actions">
                      <button
                        type="button"
                        className="mini-action-btn"
                        onClick={() => setSearchQuery(poster.name)}
                      >
                        Lọc bài
                      </button>
                      <button
                        type="button"
                        className="mini-action-btn mini-action-btn--active"
                        onClick={() =>
                          setViewingProfile({
                            userId: poster.userId,
                            name: poster.name,
                            avatarUrl: poster.avatarUrl,
                            avatarColor: poster.avatarColor,
                          })
                        }
                      >
                        Hồ sơ
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )
        )}
      </div>

      <div className="filter-bar">
        <div className="filter-controls">
          <label htmlFor="topic-filter-search" className="filter-label">
            Chủ đề:
            <select
              id="topic-filter-search"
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
        </div>

        <div className="filter-meta">
          <span className="filter-count">
            Đang hiển thị <strong>{displayedPosts.length}/{posts.length}</strong> bài viết
          </span>
          {hasSearchFilter && (
            <button
              type="button"
              className="clear-filter-btn"
              onClick={() => {
                setSelectedTopic("Tất cả");
                setSearchQuery("");
              }}
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {showFeed && (
        <NewsFeed
          posts={displayedPosts}
          currentUser={currentUser}
          highlightedPostId={highlightTarget?.postId ?? null}
          autoOpenComments={Boolean(highlightTarget?.openComments)}
          onLike={handleLike}
          onAddComment={handleAddComment}
          onEditPost={handleEditOwnPost}
          onDeletePost={handleDeletePost}
          onEditComment={handleEditComment}
          onDeleteComment={handleDeleteComment}
          onViewEditHistory={(item) => setViewingEditHistory(item)}
          onRequireAuth={() => requireAuth("Đăng nhập hoặc đăng ký để bình luận.")}
          onViewProfile={(target) => setViewingProfile(target)}
          onViewImage={(url) => setViewingImage(url)}
        />
      )}
    </>
  );

  const likedFeedElement = (
    <>
      <p className="feed-mode-banner">
        <strong>Đã thích</strong> · Các bài viết bạn đã nhấn thích ({likedPostsCount})
      </p>
      <NewsFeed
        posts={displayedPosts}
        currentUser={currentUser}
        highlightedPostId={highlightTarget?.postId ?? null}
        autoOpenComments={Boolean(highlightTarget?.openComments)}
        onLike={handleLike}
        onAddComment={handleAddComment}
        onEditPost={handleEditOwnPost}
        onDeletePost={handleDeletePost}
        onEditComment={handleEditComment}
        onDeleteComment={handleDeleteComment}
        onViewEditHistory={(item) => setViewingEditHistory(item)}
        onRequireAuth={() => requireAuth("Đăng nhập hoặc đăng ký để bình luận.")}
        onViewProfile={(target) => setViewingProfile(target)}
        onViewImage={(url) => setViewingImage(url)}
      />
    </>
  );

  const followedFeedElement = (
    <>
      <p className="feed-mode-banner">
        <strong>Đang theo dõi</strong> · Bài viết từ {followingIds.size} người bạn đang theo dõi
      </p>
      <NewsFeed
        posts={displayedPosts}
        currentUser={currentUser}
        highlightedPostId={highlightTarget?.postId ?? null}
        autoOpenComments={Boolean(highlightTarget?.openComments)}
        onLike={handleLike}
        onAddComment={handleAddComment}
        onEditPost={handleEditOwnPost}
        onDeletePost={handleDeletePost}
        onEditComment={handleEditComment}
        onDeleteComment={handleDeleteComment}
        onViewEditHistory={(item) => setViewingEditHistory(item)}
        onRequireAuth={() => requireAuth("Đăng nhập hoặc đăng ký để bình luận.")}
        onViewProfile={(target) => setViewingProfile(target)}
        onViewImage={(url) => setViewingImage(url)}
      />
    </>
  );

  return (
    <>
      <Header
        currentUser={currentUser}
        unreadMessagesCount={totalUnreadMessages}
        onOpenAuth={() => {
          setAuthNotice("");
          setPendingModal(null);
          setOpenModal("auth");
        }}
        onOpenCreatePost={handleOpenCreatePost}
        onOpenAdmin={() => setOpenModal("admin")}
        onOpenFeedback={handleOpenFeedback}
        onOpenFriends={() => {
          setMobileNavOpen(false);
          setMobileFriendsOpen((prev) => !prev);
        }}
      />

      <div className="social-layout">
        <LeftSidebar
          unreadNotificationsCount={unreadNotificationsCount}
          pendingRequestsCount={pendingIncomingCount}
          hasSelectedLocation={Boolean(selectedLocation)}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => {
            setMobileNavOpen(false);
            setMobileFriendsOpen(false);
          }}
        />

        <main className="page center-column">
          <Routes>
            <Route
              path="/"
              element={
                <HomePage
                  posts={displayedPosts}
                  totalPostsCount={posts.length}
                  dbPostsCount={dbPosts.length}
                  apiPostsCount={apiPosts.length}
                  remainingHomeCount={homeFiltered.remainingCount}
                  currentUser={currentUser}
                  highlightedPostId={highlightTarget?.postId ?? null}
                  autoOpenComments={Boolean(highlightTarget?.openComments)}
                  showFeed={showFeed}
                  onToggleFeed={() => setShowFeed((prev) => !prev)}
                  loading={loading}
                  error={error}
                  reloadingApi={reloadingApi}
                  onReloadApi={handleReloadApi}
                  sending={sending}
                  sendError={sendError}
                  topic={selectedTopic}
                  setTopic={setSelectedTopic}
                  likedOnly={likedOnly}
                  setLikedOnly={setLikedOnly}
                  hasActiveFilter={hasHomeFilter}
                  onClearFilters={() => {
                    setSelectedTopic("Tất cả");
                    setLikedOnly(false);
                  }}
                  onShowAllHomePosts={() => setShowAllHomePosts(true)}
                  onLike={handleLike}
                  onAddComment={handleAddComment}
                  onEditPost={handleEditOwnPost}
                  onDeletePost={handleDeletePost}
                  onEditComment={handleEditComment}
                  onDeleteComment={handleDeleteComment}
                  onViewEditHistory={(item) => setViewingEditHistory(item)}
                  onRequireAuth={() => requireAuth("Đăng nhập hoặc đăng ký để bình luận.")}
                  onViewProfile={(target) => setViewingProfile(target)}
                  onViewImage={(url) => setViewingImage(url)}
                />
              }
            />
            <Route
              path="/create"
              element={
                <CreatePostPage
                  currentUser={currentUser}
                  selectedLocation={selectedLocation}
                  onLocationChange={setSelectedLocation}
                  onCreatePost={handleCreatePost}
                  sending={sending}
                  sendError={sendError}
                  onOpenAuth={() => requireAuth("Đăng nhập hoặc đăng ký để đăng bài viết.")}
                />
              }
            />
            <Route
              path="/map"
              element={
                <MapPage
                  selectedLocation={selectedLocation}
                  onChooseLocation={setSelectedLocation}
                  posts={posts}
                  onOpenPost={(postId) => handleOpenPostFromNotification(postId)}
                />
              }
            />
            <Route
              path="/profile"
              element={
                <ProfilePage
                  currentUser={currentUser}
                  posts={posts}
                  followerCount={currentUser ? followerCounts[currentUser.id] || 0 : 0}
                  followingCount={followingIds.size}
                  friendsCount={acceptedFriends.length}
                  onOpenAccount={() => setOpenModal("account")}
                  onLogout={handleLogout}
                  onOpenAuth={() => requireAuth("Đăng nhập để xem và chỉnh sửa hồ sơ cá nhân.")}
                  onViewImage={(url) => setViewingImage(url)}
                />
              }
            />
            <Route path="/about" element={<AboutPage />} />
            <Route
              path="/help"
              element={
                <HelpPage
                  canShowFeedback={canShowFeedbackButton(currentUser)}
                  onOpenFeedback={handleOpenFeedback}
                />
              }
            />
            <Route path="/search" element={searchFeedElement} />
            <Route
              path="/notifications"
              element={
                <NotificationsView
                  currentUser={currentUser}
                  notifications={visibleNotifications}
                  profiles={profiles}
                  posts={posts}
                  onMarkRead={handleMarkNotificationRead}
                  onMarkAllRead={handleMarkAllNotificationsRead}
                  onDeleteNotification={handleDeleteNotification}
                  onOpenPost={handleOpenPostFromNotification}
                  onViewProfile={(target) => setViewingProfile(target)}
                  onOpenFriendRequests={() => {
                    setPeopleSubTab("incoming");
                    navigate("/people");
                  }}
                  onOpenAuth={() => requireAuth("Đăng nhập để xem thông báo.")}
                />
              }
            />
            <Route
              path="/people"
              element={
                <PeopleView
                  currentUser={currentUser}
                  profiles={profiles}
                  friendships={friendships}
                  followingIds={followingIds}
                  followerCounts={followerCounts}
                  subTab={peopleSubTab}
                  onChangeSubTab={setPeopleSubTab}
                  onToggleFollow={handleToggleFollow}
                  onSendFriendRequest={handleSendFriendRequest}
                  onAcceptFriendRequest={handleAcceptFriendRequest}
                  onRemoveFriendship={handleRemoveFriendship}
                  onViewProfile={(target) => setViewingProfile(target)}
                  onStartChat={handleOpenChat}
                  onOpenAuth={() => requireAuth("Đăng nhập để kết bạn và nhắn tin.")}
                />
              }
            />
            <Route path="/liked" element={likedFeedElement} />
            <Route path="/followed" element={followedFeedElement} />
            <Route
              path="/settings"
              element={
                <SettingsView
                  currentUser={currentUser}
                  settings={settings}
                  onChangeSettings={handleChangeSettings}
                  onOpenAuth={() => requireAuth("Đăng nhập để lưu quyền nhắn tin.")}
                />
              }
            />
            <Route
              path="*"
              element={
                <section className="spa-page-card not-found-card">
                  <h2>404 · Không tìm thấy trang.</h2>
                  <p className="panel-sub">
                    Đường dẫn <code>{location.pathname}</code> không tồn tại trong ứng dụng.
                  </p>
                  <Link to="/" className="toolbar-btn toolbar-btn--primary nav-cta-link">
                    Quay về Trang chủ
                  </Link>
                </section>
              }
            />
          </Routes>
        </main>

        <FriendsSidebar
          currentUser={currentUser}
          conversations={conversations}
          totalUnreadCount={totalUnreadMessages}
          activeChatUserId={activeChatUser?.id || null}
          mobileOpen={mobileFriendsOpen}
          onCloseMobile={() => setMobileFriendsOpen(false)}
          onOpenChat={handleOpenChat}
          onOpenPeople={() => {
            setPeopleSubTab("all");
            navigate("/people");
          }}
          onOpenAuth={() => requireAuth("Đăng nhập để xem và gửi tin nhắn.")}
        />
      </div>

      <MobileBottomNav
        activeTab={activeTab}
        unreadNotificationsCount={unreadNotificationsCount}
        pendingRequestsCount={pendingIncomingCount}
        drawerOpen={mobileNavOpen}
        onSelectTab={(tab) => {
          navigateToTab(tab);
          setMobileNavOpen(false);
          setMobileFriendsOpen(false);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onToggleDrawer={() => {
          setMobileFriendsOpen(false);
          setMobileNavOpen((prev) => !prev);
        }}
      />

      <Footer />

      {activeChatUser && currentUser && (
        <ChatBox
          currentUser={currentUser}
          peer={activeChatUser}
          onClose={() => setActiveChatUser(null)}
          onMarkRead={markConversationRead}
          onMessageInserted={(msg) =>
            setAllMessages((prev) =>
              prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
            )
          }
          onMessageUpdated={(msg) =>
            setAllMessages((prev) =>
              prev.map((m) => (m.id === msg.id ? { ...m, ...msg } : m))
            )
          }
          onMessageDeleted={(msgId) =>
            setAllMessages((prev) => prev.filter((m) => m.id !== msgId))
          }
          onViewEditHistory={(item) => setViewingEditHistory(item)}
        />
      )}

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
            setPendingModal(null);
            setOpenModal(null);
          }}
        />
      )}

      {openModal === "account" && currentUser && (
        <AccountModal
          currentUser={currentUser}
          accounts={savedProfiles}
          myPosts={posts.filter((p) => p.userId === currentUser.id)}
          followerCount={followerCounts[currentUser.id] || 0}
          followingCount={followingIds.size}
          onUpdateProfile={handleUpdateProfile}
          onEditOwnPost={handleEditOwnPost}
          onDeleteOwnPost={handleDeleteOwnPost}
          onOpenAddAccount={() => {
            setAuthNotice("");
            setAuthInitialEmail("");
            setPendingModal(null);
            setOpenModal("auth");
          }}
          onSwitchToAccount={(email) => {
            requireAuth(`Nhập mật khẩu để chuyển sang ${email}`, null, email);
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

      {openModal === "admin" && currentUser?.isAdmin && (
        <AdminModal
          posts={posts}
          currentUser={currentUser}
          onDeletePost={handleAdminDeletePost}
          onChangePostTopic={handleAdminChangeTopic}
          onDeleteComment={handleAdminDeleteComment}
          onViewEditHistory={(item) => setViewingEditHistory(item)}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === "feedback" && canUseFeedback(currentUser) && (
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
          currentUser={currentUser}
          friendships={friendships}
          followingIds={followingIds}
          followerCount={viewingProfile.userId ? followerCounts[viewingProfile.userId] || 0 : 0}
          onToggleFollow={handleToggleFollow}
          onSendFriendRequest={handleSendFriendRequest}
          onAcceptFriendRequest={handleAcceptFriendRequest}
          onRemoveFriendship={handleRemoveFriendship}
          onStartChat={handleOpenChat}
          onRequireAuth={(msg) => requireAuth(msg)}
          onViewEditHistory={(item) => setViewingEditHistory(item)}
          onViewImage={(url) => setViewingImage(url)}
          onClose={() => setViewingProfile(null)}
        />
      )}

      {viewingEditHistory && (
        <EditHistoryModal
          item={viewingEditHistory}
          onClose={() => setViewingEditHistory(null)}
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
