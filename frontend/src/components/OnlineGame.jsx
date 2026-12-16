import { useEffect, useRef, useState } from "react";
import { socket } from "../socket";
import WordBoard from "./WordBoard";
import WordKeyboard from "./WordKeyboard";
import AdsgramReplayButton from "./AdsgramReplayButton";

export default function OnlineGame({ state, playerIdx, onExit }) {
  const [guess, setGuess] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [msg, setMsg] = useState("");
  const [left, setLeft] = useState(state.turn_seconds);
  const [pendingAction, setPendingAction] = useState(false);
  const [connectionLost, setConnectionLost] = useState(!socket.connected);
  const keyboardInputRef = useRef(null);
  const lastWord = state.history[state.history.length - 1]?.word;
  const previousWord = state.history[state.history.length - 2]?.word;
  const highlightedLetter = previousWord && lastWord
    ? [...lastWord].find((letter, index) => letter !== previousWord[index]) || ""
    : "";

  useEffect(() => {
    const onMoveResult = (result) => {
      setPendingAction(false);
      if (result.ok) {
        setMsg("");
        setGuess("");
        setSelectedIndex(null);
      } else {
        setMsg(result.msg);
      }
    };
    const onChallengeResult = (result) => {
      setPendingAction(false);
      setMsg(result.msg);
    };
    const onDisconnect = () => {
      setConnectionLost(true);
      setPendingAction(false);
      setMsg("Connection lost. Return home and start or join another room.");
    };
    socket.on("move_result", onMoveResult);
    socket.on("challenge_result", onChallengeResult);
    socket.on("disconnect", onDisconnect);
    return () => {
      socket.off("move_result", onMoveResult);
      socket.off("challenge_result", onChallengeResult);
      socket.off("disconnect", onDisconnect);
    };
  }, []);

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.round(state.deadline - Date.now() / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.deadline]);

  const myTurn = state.winner === null && state.current_turn === playerIdx && !connectionLost;
  const names = state.players;

  function submitMove() {
    if (!myTurn || left <= 0 || pendingAction) return;
    if (selectedIndex === null || !guess || guess === state.current_word) {
      setMsg("Tap a tile, then choose a different letter.");
      return;
    }
    setPendingAction(true);
    socket.emit("submit_move", { code: state.code, word: guess, player: playerIdx });
  }
  function doChallenge() {
    if (!myTurn || left <= 0 || pendingAction) return;
    setPendingAction(true);
    socket.emit("challenge", { code: state.code, player: playerIdx });
  }
  function surrender() {
    if (state.winner !== null || connectionLost) return;
    socket.emit("surrender", { code: state.code, player: playerIdx });
  }
  function handleKeyboardKey(key) {
    if (!myTurn || left <= 0 || pendingAction) return;
    if (key === "Enter") {
      submitMove();
    } else if (key === "Backspace") {
      setGuess((value) => {
        if (selectedIndex === null) return "";
        return value.slice(0, selectedIndex) + state.current_word[selectedIndex] + value.slice(selectedIndex + 1);
      });
    } else {
      const position = selectedIndex === null
        ? state.current_word.split("").findIndex((letter) => letter !== key)
        : selectedIndex;
      if (position !== -1) {
        setSelectedIndex(position);
        const base = guess || state.current_word;
        if (position < base.length) {
          setGuess(base.slice(0, position) + key + base.slice(position + 1));
        }
        setMsg("");
      }
    }
    keyboardInputRef.current?.focus();
  }
  function selectLetter(index) {
    setGuess(state.current_word);
    setSelectedIndex(index);
    setMsg("");
    keyboardInputRef.current?.focus();
  }

  if (state.winner !== null) {
    return (
      <main className="screen result-card">
        <div className="big">{state.winner === playerIdx ? "🏆" : "💀"}</div>
        <h2>{names[state.winner]} wins!</h2>
        <p className="msg">{state.reason}</p>
        <AdsgramReplayButton onReward={onExit} label="Watch ad & find another match" />
        <button className="btn text-button full" onClick={onExit}>Back to home</button>
      </main>
    );
  }

  return (
    <main className="screen">
      <div className="screen-heading">
        <p className="eyebrow">Online match · {state.word_length}-letter words</p>
        <h2>{myTurn ? "Your turn to think." : "Opponent’s turn."}</h2>
      </div>
      <section className="game-card">
        <div className="players">
          {names.map((n, i) => (
            <div key={i} className={"pcard" + (state.current_turn === i ? " active" : "")}>
              <div className="name-row">
                <div className="name">{n || (i === playerIdx ? "You" : "Opponent")}</div>
                {i === playerIdx && <span className="you-badge">YOU</span>}
              </div>
              <div className="tag">{state.current_turn === i ? "Your turn" : "Up next"}</div>
            </div>
          ))}
        </div>
        <div className="turn-timer">
          <span>Time remaining</span>
          <strong className={"timer" + (left <= 5 ? " urgent" : "")}>{left}s</strong>
        </div>
        <div className="bar"><div style={{ width: `${(left / state.turn_seconds) * 100}%` }} /></div>
        <p className="board-caption">Tap a letter to change, then choose its replacement</p>
        <WordBoard
          current={state.current_word}
          guess={guess}
          selectedIndex={selectedIndex}
          onSelectLetter={selectLetter}
          disabled={!myTurn || left <= 0 || pendingAction}
        />
        <p className="msg" role="status">
          {msg || (connectionLost ? "Connection lost. Return home and start or join another room." : left <= 0 ? "Time is up — waiting for the match result…" : !myTurn ? "Waiting for your opponent to play…" : "")}
        </p>
        <input ref={keyboardInputRef} className="keyboard-capture" maxLength={state.word_length} value={guess}
          readOnly
          onKeyDown={(event) => {
            const key = event.key.toLowerCase();
            if (event.key === "Enter" || event.key === "Backspace" || /^[a-z]$/.test(key)) {
              event.preventDefault();
              handleKeyboardKey(event.key === "Enter" ? "Enter" : event.key === "Backspace" ? "Backspace" : key);
            }
          }}
          aria-label="Enter your word"
          inputMode="none"
          autoComplete="off"
          disabled={!myTurn || left <= 0 || pendingAction} autoFocus />
        <WordKeyboard onKey={handleKeyboardKey} disabled={!myTurn || left <= 0 || pendingAction} highlightedLetter={highlightedLetter} />
        <div className="action-row">
          <button className="btn primary" onClick={submitMove}
            disabled={!myTurn || left <= 0 || pendingAction || selectedIndex === null || guess === state.current_word}>Play word</button>
            <button className="btn bad" onClick={doChallenge} disabled={!myTurn || left <= 0 || pendingAction}>Challenge</button>
        </div>
        <p className="moves-caption">{state.history.length - 1} moves played</p>
        <button className="btn text-button full" onClick={surrender} disabled={connectionLost}>Give up</button>
      </section>
      <div className="home-footer">
        <button className="btn text-button" onClick={onExit}>← Home</button>
      </div>
    </main>
  );
}