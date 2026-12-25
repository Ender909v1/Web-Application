export function canShowFeedbackButton(user) {
  return !user?.isAdmin;
}

export function canUseFeedback(user) {
  return Boolean(user && !user.isAdmin);
}

export function validateFeedbackSubmission({
  user,
  message,
  isSupabaseReady = true,
}) {
  if (!user) {
    return { ok: false, error: "Bạn cần đăng nhập để gửi góp ý." };
  }
  if (user.isAdmin) {
    return { ok: false, error: "Tài khoản Admin không thể gửi góp ý." };
  }
  if (user.isBanned) {
    return { ok: false, error: "Tài khoản của bạn đang bị khóa." };
  }
  const trimmed = typeof message === "string" ? message.trim() : "";
  if (!trimmed) {
    return { ok: false, error: "Vui lòng nhập nội dung góp ý." };
  }
  if (!isSupabaseReady) {
    return { ok: false, error: "Chưa cấu hình Supabase." };
  }
  return { ok: true, message: trimmed };
}
