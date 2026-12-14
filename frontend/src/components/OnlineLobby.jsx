import { useEffect, useState } from "react";
import { socket } from "../socket";
import { tgUser, buildInviteLink, shareRoomOnTelegram } from "../telegram";
import WordIllustration from "./WordIllustration";
import { DEFAULT_GAME_SETTINGS } from "../gameSettings";

export default function OnlineLobby({ onBack, initialCode = "", settings = DEFAULT_GAME_SETTINGS }) {
  const [code, setCode] = useState(initialCode);
  const [myCode, setMyCode] = useState(null);
  const [err, setErr] = useState("");
  const [pending, setPending] = useState(false);
  const telegramName = tgUser();

  useEffect(() => {
    const onErr = (r) => setErr(r?.msg || "Socket error");
    socket.on("error_msg", onErr);
    return () => {
      socket.off("error_msg", onErr);
    };
  }, []);

  useEffect(() => {
    if (!initialCode) return;
    if (socket.connected) {
      join(initialCode);
      return;
    }

    const joinWhenConnected = () => join(initialCode);
    socket.once("connect", joinWhenConnected);
    return () => socket.off("connect", joinWhenConnected);
  }, [initialCode]);

  function host() {
    setErr("");
    if (!socket.connected) {
      setErr("Socket not connected — is the backend running?");
      return;
    }
    setPending(true);
    socket.emit("create_room", {
      name: telegramName || "Host",
      word_length: settings.wordLength,
      turn_seconds: settings.turnSeconds,
    }, (res) => {
      setPending(false);
      if (!res?.ok) {
        setErr(res?.msg || "Could not create room.");
        return;
      }
      setMyCode(res.code);
    });
  }

  function join(roomCodeInput = code) {
    setErr("");
    if (!socket.connected) {
      setErr("Socket not connected — is the backend running?");
      return;
    }
    const roomCode = roomCodeInput.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(roomCode)) {
      setErr("Enter a valid 6-character room code.");
      return;
    }

    setPending(true);
    socket.emit("join_room", { code: roomCode, name: telegramName || "Guest" }, (res) => {
      setPending(false);
      if (!res?.ok) setErr(res?.msg || "Room not found or full.");
    });
  }

  function cancelRoom() {
    if (!socket.connected) {
      onBack();
      return;
    }
    setPending(true);
    socket.emit("leave_room", { code: myCode }, (res) => {
      setPending(false);
      if (!res?.ok) {
        setErr(res?.msg || "Could not cancel the room.");
        return;
      }
      onBack();
    });
  }

  if (myCode) {
    return (
      <main className="screen">
        <WordIllustration className="word-illustration screen-illustration" />
        <div className="screen-heading">
          <p className="eyebrow">Room created</p>
          <h2>Invite your opponent</h2>
          <p>{settings.wordLength} letters · {settings.turnSeconds} seconds per turn</p>
          <p>Send your room code or link to a friend.</p>
        </div>
        <section className="invite-panel">
          <div className="section-label"><span>Room Code</span><span className="player-badge">Waiting</span></div>
          <div className="code">{myCode}</div>
          <button className="btn primary full" onClick={() => shareRoomOnTelegram(myCode)}>
            <span aria-hidden="true">💬</span>
            Share with Telegram
          </button>
          <p className="hint">Choose a Telegram chat to send your invite, or share this link:</p>
          <p className="hint">{buildInviteLink(myCode)}</p>
        </section>
        {err && <p className="msg" role="alert">{err}</p>}
        <div className="home-footer">
          <button className="btn text-button" onClick={cancelRoom} disabled={pending}>
            {pending ? "Canceling…" : "Cancel room"}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="screen">
      <WordIllustration className="word-illustration screen-illustration" />
      <div className="screen-heading">
        <p className="eyebrow">Multiplayer</p>
        <h2>Play with a friend</h2>
        <p>Create a new room or enter a six-character invite code.</p>
      </div>
      <section className="lobby-card">
        <button className="btn primary full" onClick={host} disabled={pending}>
          <span className="plus-icon" aria-hidden="true">+</span>
          {pending ? "Creating room…" : "Create New Room"}
        </button>
        <div className="lobby-tabs" aria-hidden="true">
          <span>🌐 Public Rooms</span>
          <span className="selected">🔑 Join with Code</span>
        </div>
        <div className="join-panel">
          <label htmlFor="room-code">🔑 Room Code</label>
          <input
            id="room-code"
            className="room-code-input"
            maxLength={6}
            placeholder="Enter 6-character code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            aria-label="Room code"
          />
          <button className="btn primary full" onClick={join} disabled={pending}>
            {pending ? "Joining room…" : "Join room"}
          </button>
        </div>
        {err && <p className="msg" role="alert">{err}</p>}
      </section>
      <div className="home-footer">
        <button className="btn text-button" onClick={onBack}>← Back</button>
      </div>
    </main>
  );
}