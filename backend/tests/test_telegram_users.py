import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from app import app, socketio


class TelegramUserTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.database_path = Path(self.temp_dir.name) / "users.sqlite3"

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_profile_is_saved_when_authenticated_socket_connects(self):
        profile = {
            "id": 123456,
            "first_name": "Ari",
            "last_name": "Player",
            "username": "ari_player",
            "language_code": "en",
            "is_premium": True,
            "photo_url": "https://example.test/avatar.jpg",
        }

        with patch("config.Config.USER_DATABASE_PATH", str(self.database_path)), patch(
            "socket_events.validate_init_data", return_value=profile
        ):
            client = socketio.test_client(app, auth={"initData": "signed-data"})
            self.assertTrue(client.is_connected())
            client.disconnect()
            profile["first_name"] = "Ari Updated"
            client = socketio.test_client(app, auth={"initData": "signed-data"})
            self.assertTrue(client.is_connected())
            client.disconnect()

        with closing(sqlite3.connect(self.database_path)) as connection:
            saved = connection.execute(
                """
                SELECT telegram_id, first_name, last_name, username,
                       language_code, is_premium, photo_url
                FROM telegram_users
                """
            ).fetchone()

        self.assertEqual(
            saved,
            (
                123456,
                "Ari Updated",
                "Player",
                "ari_player",
                "en",
                1,
                "https://example.test/avatar.jpg",
            ),
        )

    def test_invalid_telegram_profile_is_not_saved(self):
        with patch("config.Config.USER_DATABASE_PATH", str(self.database_path)), patch(
            "socket_events.validate_init_data", return_value=None
        ):
            client = socketio.test_client(app, auth={"initData": "invalid-data"})
            self.assertFalse(client.is_connected())

        self.assertFalse(self.database_path.exists())


if __name__ == "__main__":
    unittest.main()
