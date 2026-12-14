import unittest

from word_validator import WordValidator


class WordValidatorTests(unittest.TestCase):
    def setUp(self):
        self.validator = WordValidator()

    def test_accepts_common_words_case_insensitively(self):
        self.assertTrue(self.validator.is_valid("PLAY"))

    def test_validates_words_using_selected_length(self):
        self.assertTrue(self.validator.is_valid("cat", 3))
        self.assertFalse(self.validator.is_valid("cat", 4))

    def test_random_starter_matches_selected_length(self):
        word = self.validator.random_word(8)

        self.assertEqual(len(word), 8)
        self.assertTrue(self.validator.is_valid(word, 8))

    def test_random_starters_use_common_words_for_every_supported_length(self):
        for length in range(3, 9):
            starters = self.validator.starters_by_length[length]
            self.assertTrue(starters)
            self.assertTrue(all(self.validator.is_valid(word, length) for word in starters))
            self.assertIn(self.validator.random_word(length), starters)

    def test_rejects_non_words_and_invalid_characters(self):
        for word in ("qqqq", "pl@y", "écho", "abc", 123):
            with self.subTest(word=word):
                self.assertFalse(self.validator.is_valid(word))

    def test_legal_moves_are_valid_unused_and_sorted(self):
        moves = self.validator.legal_moves("play", {"play", "plan"})

        self.assertIn("clay", moves)
        self.assertNotIn("play", moves)
        self.assertNotIn("plan", moves)
        self.assertEqual(moves, sorted(moves))

    def test_one_letter_apart_requires_a_single_change(self):
        self.assertTrue(self.validator.one_letter_apart("play", "clay"))
        self.assertFalse(self.validator.one_letter_apart("play", "play"))
        self.assertFalse(self.validator.one_letter_apart("play", "plod"))


if __name__ == "__main__":
    unittest.main()
