import os

from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_socketio import SocketIO
from config import Config
from word_validator import validator
import socket_events

app = Flask(__name__)
app.config.from_object(Config)
CORS(app, resources={r"/*": {"origins": "*"}})

socketio = SocketIO(app, cors_allowed_origins="*", async_mode="threading")
socket_events.register(socketio)

@app.get("/health")
def health():
    return jsonify(status="ok")


@app.post("/api/dictionary/validate")
def validate_word():
    data = request.get_json(silent=True)
    if not isinstance(data, dict) or not isinstance(data.get("word"), str):
        return jsonify(error="word must be a string"), 400
    length = data.get("length", Config.WORD_LENGTH)
    if type(length) is not int or length not in Config.WORD_LENGTH_OPTIONS:
        return jsonify(error="length must be an integer from 3 to 8"), 400
    return jsonify(valid=validator.is_valid(data["word"], length))


@app.post("/api/dictionary/random")
def random_word():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="request body must be an object"), 400
    length = data.get("length")
    if type(length) is not int or length not in Config.WORD_LENGTH_OPTIONS:
        return jsonify(error="length must be an integer from 3 to 8"), 400
    return jsonify(word=validator.random_word(length))


@app.post("/api/dictionary/legal-moves")
def legal_moves():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="request body must be an object"), 400
    current = data.get("current")
    used = data.get("used", [])
    if (
        not isinstance(current, str)
        or len(current) not in Config.WORD_LENGTH_OPTIONS
        or not validator.is_valid(current, len(current))
    ):
        return jsonify(error="current must be a valid 3-to-8-letter word"), 400
    if not isinstance(used, list) or any(not isinstance(word, str) for word in used):
        return jsonify(error="used must be a list of words"), 400
    return jsonify(moves=validator.legal_moves(current, set(used)))


if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    socketio.run(app, host="0.0.0.0", port=port, debug=False)