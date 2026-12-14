export const inTelegram = import.meta.env.VITE_IN_TELEGRAM === "true";

export function tgUser() {
  if (!inTelegram) return import.meta.env.DEV ? "Demo Player" : null;
  const u = window.Telegram?.WebApp?.initDataUnsafe?.user;
  if (!u) return null;
  return [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || null;
}

export function tgStartRoomCode() {
  const startParam =
    window.Telegram?.WebApp?.initDataUnsafe?.start_param
    || new URLSearchParams(window.location.search).get("startapp")
    || new URLSearchParams(window.location.search).get("start_param")
    || "";
  const match = /^join_([A-Z0-9]{6})$/i.exec(startParam);
  return match ? match[1].toUpperCase() : "";
}

export function tgExpand() {
  if (!inTelegram) return;
  window.Telegram?.WebApp?.expand?.();
}

export function buildInviteLink(code) {
  const bot = import.meta.env.VITE_BOT_USERNAME || "WrdGamebot";
  return `https://t.me/${bot}?startapp=join_${code}`;
}

export function shareRoomOnTelegram(code) {
  const shareUrl = new URL("https://t.me/share/url");
  shareUrl.searchParams.set("url", buildInviteLink(code));
  shareUrl.searchParams.set("text", "Join my Word Battle room!");

  const telegram = window.Telegram?.WebApp;
  if (inTelegram && typeof telegram?.openTelegramLink === "function") {
    telegram.openTelegramLink(shareUrl.toString());
    return;
  }

  window.open(shareUrl.toString(), "_blank", "noopener,noreferrer");
}