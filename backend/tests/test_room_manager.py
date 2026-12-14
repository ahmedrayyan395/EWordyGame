import unittest

from room_manager import RoomManager


class RoomManagerSettingsTests(unittest.TestCase):
    def test_created_room_uses_random_starter_and_selected_rules(self):
        manager = RoomManager()
        code = manager.create("host-sid", "Host", word_length=3, turn_seconds=30)

        room = manager.join(code, "guest-sid", "Guest")

        self.assertIsNotNone(room)
        state = room["state"]
        self.assertEqual(len(state.starting_word), 3)
        self.assertEqual(state.word_length, 3)
        self.assertEqual(state.turn_seconds, 30)
        self.assertIn(state.starting_word, state.used)

    def test_leaving_a_live_room_awards_the_opponent_and_cleans_up(self):
        manager = RoomManager()
        code = manager.create("host-sid", "Host", word_length=3, turn_seconds=30)
        room = manager.join(code, "guest-sid", "Guest")

        result = manager.leave("host-sid")

        self.assertEqual(result[0], code)
        self.assertEqual(result[1].winner, 1)
        self.assertEqual(result[1].reason, "Host left the match.")
        self.assertIsNone(manager.rooms[code]["sids"][0])

        manager.leave("guest-sid")
        self.assertNotIn(code, manager.rooms)

    def test_leaving_a_waiting_room_removes_it(self):
        manager = RoomManager()
        code = manager.create("host-sid", "Host")

        result = manager.leave("host-sid")

        self.assertEqual(result, (code, None))
        self.assertNotIn(code, manager.rooms)


if __name__ == "__main__":
    unittest.main()
