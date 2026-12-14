import { useEffect, useLayoutEffect, useState } from "react";
import { socket } from "./socket";
import { tgExpand, tgStartRoomCode, tgUser } from "./telegram";
import Home from "./components/Home";
import LocalGame from "./components/LocalGame";
import OnlineLobby from "./components/OnlineLobby";
import OnlineGame from "./components/OnlineGame";
import { DEFAULT_GAME_SETTINGS } from "./gameSettings";

export default function App() {
  const [startupRoomCode] = useState(tgStartRoomCode);
  const [screen, setScreen] = useState(startupRoomCode ? "online-lobby" : "home");
  const [room, setRoom] = useState(null);
  const [playerIdx, setPlayerIdx] = useState(null);
  const [initialRoomCode, setInitialRoomCode] = useState(startupRoomCode);
  const [gameSettings, setGameSettings] = useState(DEFAULT_GAME_SETTINGS);
  const [socketConnected, setSocketConnected] = useState(socket.connected);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  useEffect(() => {
    const onGameStart = (payload) => {
      setRoom(payload);
      setPlayerIdx(payload.player);
      setScreen("online-game");
    };
    const onState = (payload) => setRoom(payload);
    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);

    tgExpand();
    socket.on("game_start", onGameStart);
    socket.on("state", onState);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.connect();
    setSocketConnected(socket.connected);
    return () => {
      socket.off("game_start", onGameStart);
      socket.off("state", onState);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.disconnect();
    };
  }, []);

  function leaveOnlineGame() {
    if (room?.code && socket.connected) {
      socket.emit("leave_room", { code: room.code });
    }
    setRoom(null);
    setPlayerIdx(null);
    setInitialRoomCode("");
    setScreen("home");
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand-copy">
          <p className="app-title">WORD BATTLE</p>
          <h1>Hi, {tgUser() || "Word Player"}</h1>
        </div>
        <div className="profile-avatar" aria-label="Player profile">
          {(tgUser() || "W").charAt(0).toUpperCase()}
        </div>
      </header>
      {screen === "home" && (
        <Home
          online={socketConnected}
          onLocal={(settings) => {
            setGameSettings(settings);
            setScreen("local");
          }}
          onOnline={(code = "", settings = gameSettings) => {
            setInitialRoomCode(code);
            setGameSettings(settings);
            setScreen("online-lobby");
          }}
        />
      )}
      {screen === "local" && <LocalGame settings={gameSettings} onExit={() => setScreen("home")} />}
      {screen === "online-lobby" && (
        <OnlineLobby
          initialCode={initialRoomCode}
          settings={gameSettings}
          onBack={() => setScreen("home")}
        />
      )}
      {screen === "online-game" && room && (
        <OnlineGame state={room} playerIdx={playerIdx} onExit={leaveOnlineGame} />
      )}
    </div>
  );
}