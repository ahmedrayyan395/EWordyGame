import time
from dataclasses import dataclass, field
from config import Config
from word_validator import validator

@dataclass
class GameState:
    starting_word: str
    current_word: str
    current_turn: int          # 0 or 1
    players: list[str]
    word_length: int = Config.WORD_LENGTH
    turn_seconds: int = Config.TURN_SECONDS
    used: set = field(default_factory=set)
    history: list = field(default_factory=list)   # [{player, word, ts}]
    deadline: float = 0.0
    winner: int | None = None
    reason: str = ""

    def start(self):
        self.used.add(self.current_word)
        self.history.append({"player": -1, "word": self.current_word, "ts": time.time()})
        self.deadline = time.time() + self.turn_seconds

class GameEngine:
    def submit(self, state: GameState, player: int, word: str) -> tuple[bool, str]:
        if not isinstance(word, str):
            return False, f"Must be {state.word_length} letters."
        word = word.strip().lower()
        if state.winner is not None:
            return False, "Game already over."
        if player != state.current_turn:
            return False, "Not your turn."
        if time.time() >= state.deadline:
            return self._timeout(state)
        if len(word) != state.word_length:
            return False, f"Must be {state.word_length} letters."
        if not validator.is_valid(word, state.word_length):
            return False, "Not in dictionary."
        if word in state.used:
            return False, "Word already used this match."
        if not validator.one_letter_apart(state.current_word, word):
            return False, "Change exactly one letter."

        state.current_word = word
        state.used.add(word)
        state.history.append({"player": player, "word": word, "ts": time.time()})
        state.current_turn = 1 - player
        state.deadline = time.time() + state.turn_seconds
        return True, "ok"

    def challenge(self, state: GameState, player: int) -> tuple[bool, str]:
        if state.winner is not None:
            return False, "Game already over."
        if player != state.current_turn:
            return False, "Not your turn."
        if time.time() >= state.deadline:
            return self._timeout(state)
        moves = validator.legal_moves(state.current_word, state.used)
        if moves:
            state.winner = 1 - player
            state.reason = f"Challenge failed — {len(moves)} valid move(s) existed."
            return False, state.reason
        state.winner = player
        state.reason = "No valid moves exist — challenger wins!"
        return True, state.reason

    def surrender(self, state: GameState, player: int):
        if state.winner is not None:
            return False, "Game already over."
        if type(player) is not int or player not in (0, 1):
            return False, "Invalid player."
        if time.time() >= state.deadline:
            return self._timeout(state)
        state.winner = 1 - player
        state.reason = f"{state.players[player]} gave up."
        return True, state.reason

    def check_timeout(self, state: GameState):
        if state.winner is None and time.time() >= state.deadline:
            return self._timeout(state)
        return False, ""

    def _timeout(self, state: GameState):
        loser = state.current_turn
        state.winner = 1 - loser
        state.reason = f"{state.players[loser]} ran out of time."
        return False, state.reason

engine = GameEngine()