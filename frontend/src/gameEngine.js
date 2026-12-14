import { apiUrl } from "./socket.js";

export function oneApart(a, b) {
  if (a.length !== b.length || a === b) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d === 1;
}

async function dictionaryRequest(path, body) {
  const dictionaryApiUrl = import.meta.env.DEV ? "" : apiUrl;
  const response = await fetch(`${dictionaryApiUrl}/api/dictionary/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || "Dictionary request failed.");
  }
  return result;
}

export async function isValid(word, length = 4) {
  const { valid } = await dictionaryRequest("validate", { word, length });
  return valid;
}

export async function randomWord(length = 4) {
  const { word } = await dictionaryRequest("random", { length });
  return word;
}

export async function legalMoves(current, used) {
  const { moves } = await dictionaryRequest("legal-moves", {
    current,
    used: [...used],
  });
  return moves;
}

export function submit(state, player, word, dictionaryValid) {
  word = word.trim().toLowerCase();
  if (state.winner !== null) return [false, "Game over."];
  if (player !== state.turn) return [false, "Not your turn."];
  if (state.used.has(word)) return [false, "Already used."];
  if (!oneApart(state.current, word)) return [false, "Change exactly one letter."];
  if (!dictionaryValid) return [false, "Not in dictionary."];
  state.current = word;
  state.used.add(word);
  state.history.push({ player, word });
  state.turn = 1 - player;
  return [true, "ok"];
}

export function challenge(state, player, moves) {
  if (state.winner !== null) return [false, "Game over."];
  if (player !== state.turn) return [false, "Not your turn."];
  if (moves.length) {
    state.winner = 1 - player;
    state.reason = `Challenge failed — ${moves.length} move(s) exist.`;
    return [false, state.reason];
  }
  state.winner = player;
  state.reason = "No valid moves — you win!";
  return [true, state.reason];
}