import { useEffect, useMemo, useRef, useState } from "react";
import { submit, challenge, isValid, legalMoves, randomWord } from "../gameEngine";
import WordBoard from "./WordBoard";
import WordKeyboard from "./WordKeyboard";
import WordIllustration from "./WordIllustration";
import AdsgramReplayButton from "./AdsgramReplayButton";
import { DEFAULT_GAME_SETTINGS } from "../gameSettings";

export default function LocalGame({ onExit, settings = DEFAULT_GAME_SETTINGS }) {
  const [p1, setP1] = useState("Player 1");
  const [p2, setP2] = useState("Player 2");
  const [started, setStarted] = useState(false);
  const [state, setState] = useState(() => ({
    current: "", turn: 0, used: new Set(),
    history: [], winner: null, reason: "",
  }));
  const stateRef = useRef(state);
  const [guess, setGuess] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [msg, setMsg] = useState("");
  const [checking, setChecking] = useState(false);
  const [starting, setStarting] = useState(false);
  const [left, setLeft] = useState(settings.turnSeconds);
  const keyboardInputRef = useRef(null);
  const gameVersionRef = useRef(0);
  const turnDeadlineRef = useRef(0);
  const turnIndexRef = useRef(null);
  const names = useMemo(
    () => [p1.trim() || "Player 1", p2.trim() || "Player 2"],
    [p1, p2],
  );
  const previousWord = state.history[state.history.length - 2]?.word;
  const lastWord = state.history[state.history.length - 1]?.word;
  const highlightedLetter = previousWord && lastWord
    ? [...lastWord].find((letter, index) => letter !== previousWord[index]) || ""
    : "";

  useEffect(() => {
    if (!started || state.winner !== null) return;
    if (turnIndexRef.current !== state.turn || !turnDeadlineRef.current) {
      turnIndexRef.current = state.turn;
      turnDeadlineRef.current = Date.now() + settings.turnSeconds * 1000;
    }
    let timerId;
    const tick = () => {
      const remaining = turnDeadlineRef.current - Date.now();
      setLeft(Math.max(0, Math.ceil(remaining / 1000)));
      if (remaining <= 0) {
        clearInterval(timerId);
        expireTurn();
      }
    };
    timerId = setInterval(tick, 200);
    tick();
    return () => clearInterval(timerId);
  }, [state.turn, started, state.winner, names, settings.turnSeconds]);

  function expireTurn() {
    const current = stateRef.current;
    if (current.winner !== null || Date.now() < turnDeadlineRef.current) return false;
    const next = {
      ...current,
      winner: 1 - current.turn,
      reason: `${names[current.turn]} ran out of time.`,
    };
    stateRef.current = next;
    setState(next);
    setLeft(0);
    return true;
  }

  async function startMatch() {
    if (starting) return;
    const gameVersion = ++gameVersionRef.current;
    setStarting(true);
    setMsg("");
    try {
      const startingWord = await randomWord(settings.wordLength);
      if (gameVersion !== gameVersionRef.current) return;
      const next = {
        current: startingWord,
        turn: 0,
        used: new Set([startingWord]),
        history: [{ player: -1, word: startingWord }],
        winner: null,
        reason: "",
      };
      turnIndexRef.current = 0;
      turnDeadlineRef.current = Date.now() + settings.turnSeconds * 1000;
      stateRef.current = next;
      setState(next);
      setGuess("");
      setSelectedIndex(null);
      setLeft(settings.turnSeconds);
      setStarted(true);
    } catch (error) {
      if (gameVersion === gameVersionRef.current) {
        setMsg(`Could not choose a starting word: ${error.message}`);
      }
    } finally {
      if (gameVersion === gameVersionRef.current) setStarting(false);
    }
  }

  async function doSubmit() {
    if (checking) return;
    if (expireTurn()) return;
    if (selectedIndex === null || !guess || guess === state.current) {
      setMsg("Tap a tile, then choose a different letter.");
      return;
    }
    const gameVersion = gameVersionRef.current;
    setChecking(true);
    try {
      const word = guess.trim().toLowerCase();
      const valid = await isValid(word, settings.wordLength);
      if (gameVersion !== gameVersionRef.current) return;
      if (expireTurn()) return;
      const current = stateRef.current;
      const [ok, message] = submit(current, current.turn, word, valid);
      if (ok) {
        turnIndexRef.current = current.turn;
        turnDeadlineRef.current = Date.now() + settings.turnSeconds * 1000;
        setLeft(settings.turnSeconds);
      }
      stateRef.current = { ...current };
      setState(stateRef.current);
      setMsg(ok ? "" : message);
      if (ok) {
        setGuess("");
        setSelectedIndex(null);
      }
    } catch (error) {
      if (gameVersion === gameVersionRef.current) {
        setMsg(`Dictionary check failed: ${error.message}`);
      }
    } finally {
      if (gameVersion === gameVersionRef.current) setChecking(false);
    }
  }

  async function doChallenge() {
    if (checking) return;
    if (expireTurn()) return;
    const gameVersion = gameVersionRef.current;
    setChecking(true);
    try {
      const moves = await legalMoves(state.current, state.used);
      if (gameVersion !== gameVersionRef.current) return;
      if (expireTurn()) return;
      const current = stateRef.current;
      const [, message] = challenge(current, current.turn, moves);
      stateRef.current = { ...current };
      setState(stateRef.current);
      setMsg(message);
    } catch (error) {
      if (gameVersion === gameVersionRef.current) {
        setMsg(`Dictionary check failed: ${error.message}`);
      }
    } finally {
      if (gameVersion === gameVersionRef.current) setChecking(false);
    }
  }

  function handleKeyboardKey(key) {
    if (checking || expireTurn()) return;
    if (key === "Enter") {
      doSubmit();
    } else if (key === "Backspace") {
      setGuess((value) => {
        if (selectedIndex === null) return "";
        return value.slice(0, selectedIndex) + state.current[selectedIndex] + value.slice(selectedIndex + 1);
      });
    } else {
      const position = selectedIndex === null
        ? state.current.split("").findIndex((letter) => letter !== key)
        : selectedIndex;
      if (position !== -1) {
        setSelectedIndex(position);
        const base = guess || state.current;
        if (position < base.length) {
          setGuess(base.slice(0, position) + key + base.slice(position + 1));
        }
        setMsg("");
      }
    }
    keyboardInputRef.current?.focus();
  }

  function selectLetter(index) {
    if (expireTurn()) return;
    setGuess(state.current);
    setSelectedIndex(index);
    setMsg("");
    keyboardInputRef.current?.focus();
  }

  if (!started) {
    return (
      <main className="screen">
        <WordIllustration className="word-illustration screen-illustration" />
        <div className="screen-heading">
          <p className="eyebrow">Pass and play</p>
          <h2>Who’s playing?</h2>
          <p>Take turns changing one letter in a {settings.wordLength}-letter word.</p>
        </div>
        <section className="lobby-card">
          <label className="field-label" htmlFor="player-one">Player 1</label>
          <input id="player-one" className="row-input" maxLength={16} value={p1}
            onChange={(e) => setP1(e.target.value)} />
          <label className="field-label" htmlFor="player-two">Player 2</label>
          <input id="player-two" className="row-input" maxLength={16} value={p2}
            onChange={(e) => setP2(e.target.value)} />
          <p className="settings-note">
            A random {settings.wordLength}-letter starter · {settings.turnSeconds} seconds per turn
          </p>
          {msg && <p className="msg" role="alert">{msg}</p>}
          <button className="btn primary full" onClick={startMatch} disabled={starting}>
            {starting ? "Choosing a word…" : "Start match"}
          </button>
        </section>
        <div className="home-footer">
          <button className="btn text-button" onClick={onExit}>← Back</button>
        </div>
      </main>
    );
  }

  if (state.winner !== null) {
    return (
      <main className="screen result-card">
        <div className="big">🏆</div>
        <h2>{names[state.winner]} wins!</h2>
        <p className="msg">{state.reason}</p>
        {msg && <p className="msg" role="alert">{msg}</p>}
        <AdsgramReplayButton
          onReward={startMatch}
          label={starting ? "Choosing a word…" : "Watch ad & play again"}
        />
        <button className="btn text-button full" onClick={onExit}>Home</button>
      </main>
    );
  }

  return (
    <main className="screen">
      <div className="screen-heading">
        <p className="eyebrow">Same phone · {settings.wordLength}-letter words</p>
        <h2>Your turn to think.</h2>
      </div>
      <section className="game-card">
        <div className="players">
          {names.map((n, i) => (
            <div key={i} className={"pcard" + (state.turn === i ? " active" : "")}>
              <div className="name">{n || `Player ${i + 1}`}</div>
              <div className="tag">{state.turn === i ? "Your turn" : "Up next"}</div>
            </div>
          ))}
        </div>
        <div className="turn-timer">
          <span>Time remaining</span>
          <strong className={"timer" + (left <= 5 ? " urgent" : "")}>{left}s</strong>
        </div>
        <div className="bar"><div style={{ width: `${(left / settings.turnSeconds) * 100}%` }} /></div>
        <p className="board-caption">Tap a letter to change, then choose its replacement</p>
        <WordBoard
          current={state.current}
          guess={guess}
          selectedIndex={selectedIndex}
          onSelectLetter={selectLetter}
        />
        <p className="msg" role="status">{msg}</p>
        <input
          ref={keyboardInputRef}
          className="keyboard-capture"
          maxLength={settings.wordLength}
          value={guess}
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
          autoFocus
        />
        <WordKeyboard onKey={handleKeyboardKey} disabled={checking} highlightedLetter={highlightedLetter} />
        <div className="action-row">
          <button className="btn primary" onClick={doSubmit}
            disabled={checking || selectedIndex === null || guess === state.current}>Play word</button>
          <button className="btn bad" onClick={doChallenge} disabled={checking}>Challenge</button>
        </div>
        <p className="moves-caption">{state.history.length - 1} moves played · select a tile to edit it</p>
        <button className="btn text-button full" onClick={() => setState((s) => {
          const next = { ...s, winner: 1 - s.turn, reason: `${names[s.turn]} gave up.` };
          stateRef.current = next;
          return next;
        })}>Give up</button>
      </section>
      <div className="home-footer">
        <button className="btn text-button" onClick={onExit}>← Home</button>
      </div>
    </main>
  );
}