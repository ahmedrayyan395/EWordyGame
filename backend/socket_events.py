import sqlite3
import time

from flask import current_app, request
from flask_socketio import SocketIO, emit, join_room, leave_room as leave_socket_room

from config import Config
from room_manager import rooms
from game_engine import GameState, engine
from telegram_auth import validate_init_data
from user_database import save_telegram_user


def schedule_timeout(socketio: SocketIO, code: str, state: GameState):
    expected_deadline = state.deadline

    def expire():
        while True:
            remaining = expected_deadline - time.time()
            if remaining <= 0:
                break
            socketio.sleep(remaining)
        room = rooms.rooms.get(code)
        if (
            room is None
            or room["state"] is not state
            or state.winner is not None
            or state.deadline != expected_deadline
        ):
            return
        engine.check_timeout(state)
        if state.winner is not None:
            payload = serialize(state)
            payload["code"] = code
            socketio.emit("state", payload, to=code)

    socketio.start_background_task(expire)


def register(socketio: SocketIO):

    @socketio.on("connect")
    def on_connect(auth):
        init_data = auth.get("initData") if isinstance(auth, dict) else None
        if Config.IN_TELEGRAM and not init_data:
            current_app.logger.warning("Rejected socket connection: Telegram initData is missing.")
            return False
        if init_data:
            user = validate_init_data(init_data)
            if not user:
                current_app.logger.warning("Rejected socket connection: Telegram initData is invalid.")
                return False
            try:
                save_telegram_user(user)
            except (OSError, sqlite3.Error, ValueError):
                current_app.logger.exception("Could not save Telegram user profile.")
                return False
        emit("connected", {"ok": True, "sid": request.sid})

    @socketio.on("create_room")
    def create_room(data):
        data = data if isinstance(data, dict) else {}
        name = data.get("name")
        name = name.strip()[:16] if isinstance(name, str) and name.strip() else "Player 1"
        word_length = data.get("word_length", Config.WORD_LENGTH)
        turn_seconds = data.get("turn_seconds", Config.TURN_SECONDS)
        if type(word_length) is not int or word_length not in Config.WORD_LENGTH_OPTIONS:
            return {"ok": False, "msg": "Choose a word length from 3 to 8."}
        if type(turn_seconds) is not int or turn_seconds not in Config.TURN_SECONDS_OPTIONS:
            return {"ok": False, "msg": "Choose a turn timer from the available options."}
        code = rooms.create(request.sid, name, word_length, turn_seconds)
        join_room(code)
        print(f">>> create_room {code} by {name} ({request.sid})")
        # Returned dict is delivered to the client's emit(...) callback
        return {"ok": True, "code": code, "player": 0}

    @socketio.on("join_room")
    def join_room_evt(data):
        data = data if isinstance(data, dict) else {}
        raw_code = data.get("code")
        if not isinstance(raw_code, str):
            return {"ok": False, "msg": "Enter a valid 6-character room code."}
        code = raw_code.strip().upper()
        if len(code) != 6 or not code.isalnum() or not code.isascii():
            return {"ok": False, "msg": "Enter a valid 6-character room code."}
        raw_name = data.get("name")
        name = raw_name.strip()[:16] if isinstance(raw_name, str) and raw_name.strip() else "Player 2"
        room = rooms.join(code, request.sid, name)
        if not room:
            emit("error_msg", {"msg": "Room full or not found"})
            return {"ok": False, "msg": "Room full or not found"}
        join_room(code)
        print(f">>> join_room {code} by {name} ({request.sid})")
        payload = serialize(room["state"])
        payload["code"] = code
        for player, sid in enumerate(room["sids"]):
            socketio.emit("game_start", {**payload, "player": player}, to=sid)
        schedule_timeout(socketio, code, room["state"])
        return {"ok": True, "code": code, "player": 1}

    @socketio.on("submit_move")
    def submit_move(data):
        data = data if isinstance(data, dict) else {}
        raw_code = data.get("code")
        code = raw_code.strip().upper() if isinstance(raw_code, str) else ""
        word = data.get("word", "")
        room = rooms.rooms.get(code)
        if not room or not room["state"] or request.sid not in room["sids"]:
            emit("move_result", {"ok": False, "msg": "Room not found"})
            return
        player = room["sids"].index(request.sid)
        ok, msg = engine.submit(room["state"], player, word)
        emit("move_result", {"ok": ok, "msg": msg}, to=request.sid)
        if ok:
            payload = serialize(room["state"])
            payload["code"] = code
            socketio.emit("state", payload, to=code)
            schedule_timeout(socketio, code, room["state"])
        elif room["state"].winner is not None:
            payload = serialize(room["state"])
            payload["code"] = code
            socketio.emit("state", payload, to=code)

    @socketio.on("challenge")
    def challenge_evt(data):
        data = data if isinstance(data, dict) else {}
        raw_code = data.get("code")
        code = raw_code.strip().upper() if isinstance(raw_code, str) else ""
        room = rooms.rooms.get(code)
        if not room or not room["state"] or request.sid not in room["sids"]:
            emit("challenge_result", {"ok": False, "msg": "Room not found"})
            return
        player = room["sids"].index(request.sid)
        ok, msg = engine.challenge(room["state"], player)
        socketio.emit("challenge_result", {"ok": ok, "msg": msg}, to=code)
        payload = serialize(room["state"])
        payload["code"] = code
        socketio.emit("state", payload, to=code)

    @socketio.on("surrender")
    def surrender_evt(data):
        data = data if isinstance(data, dict) else {}
        raw_code = data.get("code")
        code = raw_code.strip().upper() if isinstance(raw_code, str) else ""
        room = rooms.rooms.get(code)
        if not room or not room["state"] or request.sid not in room["sids"]:
            return
        player = room["sids"].index(request.sid)
        engine.surrender(room["state"], player)
        payload = serialize(room["state"])
        payload["code"] = code
        socketio.emit("state", payload, to=code)

    @socketio.on("leave_room")
    def leave_room_evt(data):
        data = data if isinstance(data, dict) else {}
        raw_code = data.get("code")
        code = raw_code.strip().upper() if isinstance(raw_code, str) else ""
        room = rooms.rooms.get(code)
        if not room or request.sid not in room["sids"]:
            return {"ok": False, "msg": "Room not found."}
        result = rooms.leave(request.sid)
        if not result:
            return {"ok": False, "msg": "Could not leave the room."}
        code, state = result
        leave_socket_room(code)
        if state is not None:
            payload = serialize(state)
            payload["code"] = code
            socketio.emit("state", payload, to=code)
        return {"ok": True}

    @socketio.on("disconnect")
    def on_disconnect():
        result = rooms.leave(request.sid)
        if result:
            code, state = result
            if state is not None:
                payload = serialize(state)
                payload["code"] = code
                socketio.emit("state", payload, to=code)
        print(f"<<< disconnect {request.sid}")


def serialize(st):
    return {
        "starting_word": st.starting_word,
        "current_word": st.current_word,
        "current_turn": st.current_turn,
        "players": st.players,
        "used": list(st.used),
        "history": st.history,
        "deadline": st.deadline,
        "winner": st.winner,
        "reason": st.reason,
        "turn_seconds": st.turn_seconds,
        "word_length": st.word_length,
    }