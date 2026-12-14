import unittest

from game_engine import GameEngine, GameState


class GameEngineDictionaryTests(unittest.TestCase):
    def setUp(self):
        self.engine = GameEngine()
        self.state = GameState(
            starting_word="play",
            current_word="play",
            current_turn=0,
            players=["Player 1", "Player 2"],
        )
        self.state.start()

    def test_accepts_dictionary_word_that_changes_one_letter(self):
        ok, message = self.engine.submit(self.state, 0, "CLAY")

        self.assertTrue(ok)
        self.assertEqual(message, "ok")
        self.assertEqual(self.state.current_word, "clay")

    def test_rejects_non_word_without_changing_game_state(self):
        ok, message = self.engine.submit(self.state, 0, "qqqq")

        self.assertFalse(ok)
        self.assertEqual(message, "Not in dictionary.")
        self.assertEqual(self.state.current_word, "play")

    def test_rejects_non_string_submission(self):
        ok, message = self.engine.submit(self.state, 0, 123)

        self.assertFalse(ok)
        self.assertEqual(message, "Must be 4 letters.")
        self.assertEqual(self.state.current_word, "play")

    def test_supports_selected_word_length_and_turn_timer(self):
        state = GameState(
            starting_word="cat",
            current_word="cat",
            current_turn=0,
            players=["Player 1", "Player 2"],
            word_length=3,
            turn_seconds=30,
        )
        state.start()
        before_submit = state.deadline

        ok, message = self.engine.submit(state, 0, "bat")

        self.assertTrue(ok)
        self.assertEqual(message, "ok")
        self.assertEqual(state.word_length, 3)
        self.assertGreater(state.deadline, before_submit)
        self.assertLessEqual(state.deadline - before_submit, 30)

    def test_challenge_cannot_change_a_finished_game(self):
        self.state.winner = 0
        self.state.reason = "Player 1 gave up."

        ok, message = self.engine.challenge(self.state, 0)

        self.assertFalse(ok)
        self.assertEqual(message, "Game already over.")
        self.assertEqual(self.state.winner, 0)
        self.assertEqual(self.state.reason, "Player 1 gave up.")

    def test_surrender_requires_a_live_game_and_valid_player(self):
        ok, message = self.engine.surrender(self.state, 2)

        self.assertFalse(ok)
        self.assertEqual(message, "Invalid player.")
        self.assertIsNone(self.state.winner)

        ok, message = self.engine.surrender(self.state, 0)

        self.assertTrue(ok)
        self.assertEqual(message, "Player 1 gave up.")
        self.assertEqual(self.state.winner, 1)


if __name__ == "__main__":
    unittest.main()
