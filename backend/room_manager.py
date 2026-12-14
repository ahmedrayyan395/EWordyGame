import random, string, time
from threading import Lock
from config import Config
from game_engine import GameState
from word_validator import validator

class RoomManager:
    """In-memory for dev; swap for Redis in prod."""
    def __init__(self):
        self.rooms = {}   # code -> dict
        self._lock = Lock()

    def _code(self):
        return "".join(random.choices(string.ascii_uppercase + string.digits, k=6))

    def create(
        self,
        host_sid,
        host_name,
        word_length=Config.WORD_LENGTH,
        turn_seconds=Config.TURN_SECONDS,
    ):
        starting_word = validator.random_word(word_length)
        with self._lock:
            code = self._code()
            while code in self.rooms:
                code = self._code()
            self.rooms[code] = {
                "host": host_sid,
                "sids": [host_sid, None],
                "names": [host_name, None],
                "state": None,
                "starting_word": starting_word,
                "word_length": word_length,
                "turn_seconds": turn_seconds,
                "created": time.time(),
            }
            return code

    def join(self, code, sid, name):
        with self._lock:
            room = self.rooms.get(code)
            if not room or room["host"] == sid or room["sids"][1] is not None:
                return None
            room["sids"][1] = sid
            room["names"][1] = name
            st = GameState(
                starting_word=room["starting_word"],
                current_word=room["starting_word"],
                current_turn=0,
                players=room["names"],
                word_length=room["word_length"],
                turn_seconds=room["turn_seconds"],
            )
            st.start()
            room["state"] = st
            return room

    def leave(self, sid):
        with self._lock:
            for code, room in list(self.rooms.items()):
                if sid not in room["sids"]:
                    continue
                player = room["sids"].index(sid)
                state = room["state"]
                if state is None:
                    if sid != room["host"]:
                        return None
                    del self.rooms[code]
                    return code, None

                if state.winner is None:
                    state.winner = 1 - player
                    state.reason = f"{room['names'][player]} left the match."
                room["sids"][player] = None
                if all(player_sid is None for player_sid in room["sids"]):
                    del self.rooms[code]
                return code, state
        return None

rooms = RoomManager()