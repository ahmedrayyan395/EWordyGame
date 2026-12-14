import time
import unittest
from unittest.mock import patch

from app import app, socketio
from room_manager import rooms
from socket_events import schedule_timeout
from word_validator import validator


class SocketGameplayTests(unittest.TestCase):
    def create_started_room(self):
        host = socketio.test_client(app)
        guest = socketio.test_client(app)
        created = host.emit(
            "create_room",
            {"name": "Host", "word_length": 4, "turn_seconds": 10},
            callback=True,
        )
        with patch("socket_events.schedule_timeout"):
            guest.emit(
                "join_room",
                {"code": created["code"], "name": "Guest"},
                callback=True,
            )
        rooms.rooms[created["code"]]["state"].starting_word = "play"
        rooms.rooms[created["code"]]["state"].current_word = "play"
        rooms.rooms[created["code"]]["state"].used = {"play"}
        rooms.rooms[created["code"]]["state"].history[0]["word"] = "play"
        return host, guest, created["code"]

    def test_socket_player_identity_comes_from_room_membership(self):
        host, guest, code = self.create_started_room()
        try:
            state = rooms.rooms[code]["state"]
            original_word = state.current_word
            legal_move = validator.legal_moves(original_word, state.used)[0]

            guest.emit(
                "submit_move",
                {"code": code, "word": legal_move, "player": 0},
            )
            result = next(
                event["args"][0]
                for event in guest.get_received()
                if event["name"] == "move_result"
            )
            self.assertFalse(result["ok"])
            self.assertEqual(result["msg"], "Not your turn.")
            self.assertEqual(state.current_word, original_word)

            with patch("socket_events.schedule_timeout"):
                host.emit(
                    "submit_move",
                    {"code": code, "word": legal_move, "player": 1},
                )
            self.assertEqual(state.current_word, legal_move)
            self.assertEqual(state.current_turn, 1)

            guest.emit("surrender", {"code": code, "player": 0})
            self.assertEqual(state.winner, 0)
            self.assertEqual(state.reason, "Guest gave up.")
        finally:
            host.disconnect()
            guest.disconnect()

    def test_malformed_join_and_waiting_room_cancel_are_handled(self):
        client = socketio.test_client(app)
        try:
            malformed = client.emit("join_room", [], callback=True)
            self.assertFalse(malformed["ok"])

            created = client.emit(
                "create_room",
                {"name": "Host", "word_length": 4, "turn_seconds": 15},
                callback=True,
            )
            cancelled = client.emit(
                "leave_room",
                {"code": created["code"]},
                callback=True,
            )
            self.assertTrue(cancelled["ok"])
            self.assertNotIn(created["code"], rooms.rooms)
        finally:
            client.disconnect()

    def test_disconnect_awards_the_connected_opponent(self):
        host, guest, code = self.create_started_room()
        try:
            host.disconnect()
            state_update = next(
                event["args"][0]
                for event in guest.get_received()
                if event["name"] == "state"
            )
            self.assertEqual(state_update["winner"], 1)
            self.assertEqual(state_update["reason"], "Host left the match.")
            self.assertIsNone(rooms.rooms[code]["sids"][0])
        finally:
            guest.disconnect()

    def test_expired_turn_is_broadcast_by_timeout_task(self):
        host, guest, code = self.create_started_room()
        try:
            host.get_received()
            guest.get_received()
            state = rooms.rooms[code]["state"]
            state.deadline = time.time() - 1
            with patch.object(socketio, "sleep", return_value=None), patch.object(
                socketio,
                "start_background_task",
                side_effect=lambda callback: callback(),
            ):
                schedule_timeout(socketio, code, state)

            self.assertEqual(state.winner, 1)
            self.assertIn("ran out of time", state.reason)
            state_update = next(
                event["args"][0]
                for event in guest.get_received()
                if event["name"] == "state"
            )
            self.assertEqual(state_update["winner"], 1)
        finally:
            host.disconnect()
            guest.disconnect()


if __name__ == "__main__":
    unittest.main()
