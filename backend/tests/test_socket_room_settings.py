import unittest

from app import app, socketio


class SocketRoomSettingsTests(unittest.TestCase):
    def test_created_room_broadcasts_random_starter_and_selected_rules(self):
        host = socketio.test_client(app)
        guest = socketio.test_client(app)
        try:
            created = host.emit(
                "create_room",
                {"name": "Host", "word_length": 5, "turn_seconds": 30},
                callback=True,
            )
            self.assertTrue(created["ok"])

            guest.emit(
                "join_room",
                {"code": created["code"], "name": "Guest"},
                callback=True,
            )
            game_start = next(
                event["args"][0]
                for event in guest.get_received()
                if event["name"] == "game_start"
            )

            self.assertEqual(len(game_start["starting_word"]), 5)
            self.assertEqual(game_start["word_length"], 5)
            self.assertEqual(game_start["turn_seconds"], 30)
        finally:
            host.disconnect()
            guest.disconnect()


if __name__ == "__main__":
    unittest.main()
