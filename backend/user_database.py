import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

from config import Config


def save_telegram_user(user: dict) -> None:
    telegram_id = user.get("id")
    if type(telegram_id) is not int or telegram_id <= 0:
        raise ValueError("Telegram user must have a positive integer id.")

    first_name = _optional_text(user.get("first_name"), 256)
    if not first_name:
        raise ValueError("Telegram user must have a first name.")

    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    database_path = Path(Config.USER_DATABASE_PATH)
    database_path.parent.mkdir(parents=True, exist_ok=True)

    with closing(sqlite3.connect(database_path)) as connection:
        with connection:
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS telegram_users (
                    telegram_id INTEGER PRIMARY KEY,
                    is_bot INTEGER,
                    first_name TEXT NOT NULL,
                    last_name TEXT,
                    username TEXT,
                    language_code TEXT,
                    is_premium INTEGER,
                    added_to_attachment_menu INTEGER,
                    allows_write_to_pm INTEGER,
                    photo_url TEXT,
                    created_at TEXT NOT NULL,
                    last_seen_at TEXT NOT NULL
                )
                """
            )
            connection.execute(
                """
                INSERT INTO telegram_users (
                    telegram_id, is_bot, first_name, last_name, username,
                    language_code, is_premium, added_to_attachment_menu,
                    allows_write_to_pm, photo_url, created_at, last_seen_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(telegram_id) DO UPDATE SET
                    is_bot = excluded.is_bot,
                    first_name = excluded.first_name,
                    last_name = excluded.last_name,
                    username = excluded.username,
                    language_code = excluded.language_code,
                    is_premium = excluded.is_premium,
                    added_to_attachment_menu = excluded.added_to_attachment_menu,
                    allows_write_to_pm = excluded.allows_write_to_pm,
                    photo_url = excluded.photo_url,
                    last_seen_at = excluded.last_seen_at
                """,
                (
                    telegram_id,
                    _optional_bool(user.get("is_bot")),
                    first_name,
                    _optional_text(user.get("last_name"), 256),
                    _optional_text(user.get("username"), 256),
                    _optional_text(user.get("language_code"), 64),
                    _optional_bool(user.get("is_premium")),
                    _optional_bool(user.get("added_to_attachment_menu")),
                    _optional_bool(user.get("allows_write_to_pm")),
                    _optional_text(user.get("photo_url"), 2048),
                    now,
                    now,
                ),
            )


def _optional_text(value, max_length):
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("Telegram profile text fields must be strings.")
    value = value.strip()
    if len(value) > max_length:
        raise ValueError("Telegram profile text field is too long.")
    return value or None


def _optional_bool(value):
    if value is None:
        return None
    if type(value) is not bool:
        raise ValueError("Telegram profile flags must be booleans.")
    return int(value)
