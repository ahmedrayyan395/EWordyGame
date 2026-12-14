import { io } from "socket.io-client";
import { inTelegram } from "./telegram";

export const apiUrl = import.meta.env.VITE_API_URL
  || (import.meta.env.DEV
    ? window.location.origin
    : `${window.location.protocol}//${window.location.hostname}:5000`);

export const socket = io(apiUrl, {
  autoConnect: false,
  transports: ["polling"],
  auth: { initData: inTelegram ? window.Telegram?.WebApp?.initData || "" : "" },
});