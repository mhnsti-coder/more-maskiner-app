export const USER_ACTIVITY_ACTIVE_WINDOW_MS = 2 * 60 * 1000;
export const USER_ACTIVITY_RECENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export function getUserActivityStatus(user, { isActive = false, now = Date.now() } = {}) {
  if (isActive) return 'active';

  const activityTime = user?.last_activity_at ? Date.parse(user.last_activity_at) : NaN;
  if (Number.isFinite(activityTime)) {
    return now - activityTime <= USER_ACTIVITY_RECENT_WINDOW_MS ? 'recent' : 'inactive';
  }

  // Auth sign-in is retained separately. If no interaction has yet been
  // recorded, an account with a sign-in is not labelled "never logged in".
  return user?.last_sign_in_at ? 'inactive' : 'never';
}

export function formatActivityDate(value, now = Date.now()) {
  if (!value) return 'Ej registrerad';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Ej registrerad';

  const dateKey = d => [d.getFullYear(), d.getMonth(), d.getDate()].join('-');
  const today = new Date(now);
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const day = dateKey(date) === dateKey(today)
    ? 'Idag'
    : dateKey(date) === dateKey(yesterday)
      ? 'Igår'
      : date.toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' });
  return day + ' ' + date.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
}
