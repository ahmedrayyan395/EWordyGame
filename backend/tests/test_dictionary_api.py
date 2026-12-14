import unittest

from app import app


class DictionaryApiTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_validate_returns_dictionary_result(self):
        response = self.client.post(
            "/api/dictionary/validate", json={"word": "PLAY"}
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"valid": True})

    def test_validate_rejects_malformed_requests(self):
        response = self.client.post("/api/dictionary/validate", json={"word": 123})

        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.get_json())

    def test_validate_accepts_selected_word_length(self):
        response = self.client.post(
            "/api/dictionary/validate", json={"word": "cat", "length": 3}
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"valid": True})

    def test_random_endpoint_returns_requested_length(self):
        response = self.client.post("/api/dictionary/random", json={"length": 6})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.get_json()["word"]), 6)

    def test_legal_moves_returns_backend_dictionary_moves(self):
        response = self.client.post(
            "/api/dictionary/legal-moves",
            json={"current": "play", "used": ["play", "plan"]},
        )

        self.assertEqual(response.status_code, 200)
        moves = response.get_json()["moves"]
        self.assertIn("clay", moves)
        self.assertNotIn("play", moves)
        self.assertNotIn("plan", moves)


if __name__ == "__main__":
    unittest.main()
