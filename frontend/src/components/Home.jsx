import { useState } from "react";
import { TURN_SECONDS_OPTIONS, WORD_LENGTH_OPTIONS } from "../gameSettings";
import WordIllustration from "./WordIllustration";

export default function Home({ onLocal, onOnline, online = false }) {
  const [mode, setMode] = useState("multiplayer");
  const [lobbyTab, setLobbyTab] = useState("join");
  const [code, setCode] = useState("");
  const [wordLength, setWordLength] = useState(4);
  const [turnSeconds, setTurnSeconds] = useState(15);
  const settings = { wordLength, turnSeconds };

  function joinRoom() {
    const roomCode = code.trim().toUpperCase();
    if (/^[A-Z0-9]{6}$/.test(roomCode)) onOnline(roomCode, settings);
  }

  return (
    <main className="screen home-screen">
      <WordIllustration className="word-illustration home-illustration" />
      <div className="home-heading">
        <div>
          <p className="eyebrow">Ready for a word duel?</p>
          <h2>Choose your game</h2>
        </div>
        <span className={`online-indicator${online ? "" : " offline"}`}>
          <i /> {online ? "Live" : "Offline"}
        </span>
      </div>

      <div className="mode-tabs" role="tablist" aria-label="Game mode">
        <button
          className={mode === "multiplayer" ? "selected" : ""}
          onClick={() => setMode("multiplayer")}
          role="tab"
          aria-selected={mode === "multiplayer"}
        >
          Multiplayer
        </button>
        <button
          className={mode === "pass-play" ? "selected" : ""}
          onClick={() => setMode("pass-play")}
          role="tab"
          aria-selected={mode === "pass-play"}
        >
          Same Phone
        </button>
      </div>

      <section className="game-settings" aria-label="Game settings">
        <div className="setting-group">
          <div className="setting-heading">
            <span>Word length</span>
            <span>{wordLength} letters</span>
          </div>
          <div className="setting-options word-length-options" aria-label="Choose word length">
            {WORD_LENGTH_OPTIONS.map((length) => (
              <button
                type="button"
                className={wordLength === length ? "selected" : ""}
                key={length}
                onClick={() => setWordLength(length)}
                aria-pressed={wordLength === length}
              >
                {length}
              </button>
            ))}
          </div>
        </div>
        <div className="setting-group">
          <div className="setting-heading">
            <span>Time per turn</span>
            <span>{turnSeconds} sec</span>
          </div>
          <div className="setting-options" aria-label="Choose time per turn">
            {TURN_SECONDS_OPTIONS.map((seconds) => (
              <button
                type="button"
                className={turnSeconds === seconds ? "selected" : ""}
                key={seconds}
                onClick={() => setTurnSeconds(seconds)}
                aria-pressed={turnSeconds === seconds}
              >
                {seconds}s
              </button>
            ))}
          </div>
        </div>
        <p className="settings-note">Applies to same-phone games and rooms you create; room hosts set online rules.</p>
      </section>

      {mode === "multiplayer" ? (
        <section className="mode-content" aria-label="Multiplayer">
          <button className="btn primary create-room" onClick={() => onOnline("", settings)}>
            <span className="plus-icon" aria-hidden="true">+</span>
            Create New Room
          </button>

          <div className="lobby-tabs" role="tablist" aria-label="Find a room">
            <button
              className={lobbyTab === "public" ? "selected" : ""}
              onClick={() => setLobbyTab("public")}
              role="tab"
              aria-selected={lobbyTab === "public"}
            >
              <span aria-hidden="true">🌐</span> Public Rooms
            </button>
            <button
              className={lobbyTab === "join" ? "selected" : ""}
              onClick={() => setLobbyTab("join")}
              role="tab"
              aria-selected={lobbyTab === "join"}
            >
              <span aria-hidden="true">🔑</span> Join with Code
            </button>
          </div>

          {lobbyTab === "join" ? (
            <div className="join-panel">
              <label htmlFor="home-room-code">🔑 Room Code</label>
              <input
                id="home-room-code"
                className="room-code-input"
                maxLength={6}
                placeholder="Enter 6-character code"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                onKeyDown={(event) => event.key === "Enter" && joinRoom()}
              />
              <button
                className="btn primary full"
                onClick={joinRoom}
                disabled={!/^[A-Z0-9]{6}$/.test(code.trim())}
              >
                Join Room
              </button>
            </div>
          ) : (
            <div className="empty-rooms">
              <span className="empty-room-icon" aria-hidden="true">⌁</span>
              <strong>No public rooms yet</strong>
              <p>Start a room and invite a friend with a code.</p>
              <button className="btn secondary full" onClick={() => onOnline("", settings)}>
                Create a private room
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="mode-content pass-play-panel" aria-label="Same phone">
          <div className="pass-play-icon" aria-hidden="true">↔</div>
          <h3>Play together, pass the phone.</h3>
          <p>Take turns changing one letter to make a new {wordLength}-letter word.</p>
          <button className="btn primary full" onClick={() => onLocal(settings)}>Start Same-Phone Game</button>
        </section>
      )}

      <p className="home-footnote">Change one letter each turn. No valid word left? Challenge to win.</p>
    </main>
  );
}
