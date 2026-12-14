import sqlite3
import sys
from contextlib import closing
from pathlib import Path

from config import Config


def main() -> int:
    database_path = Path(Config.USER_DATABASE_PATH)
    if not database_path.is_file():
        print(f"User database not found: {database_path}")
        return 1

    database_uri = f"{database_path.resolve().as_uri()}?mode=ro"
    with closing(sqlite3.connect(database_uri, uri=True)) as connection:
        connection.row_factory = sqlite3.Row
        table_exists = connection.execute(
            "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?",
            ("telegram_users",),
        ).fetchone()
        if not table_exists:
            print("No Telegram users table yet. Open the Mini App in Telegram first.")
            return 0

        users = connection.execute(
            """
            SELECT telegram_id, first_name, last_name, username, language_code,
                   is_bot, is_premium, added_to_attachment_menu,
                   allows_write_to_pm, photo_url, created_at, last_seen_at
            FROM telegram_users
            ORDER BY last_seen_at DESC
            """
        ).fetchall()

    if not users:
        print("No Telegram users have been saved yet.")
        return 0

    print(f"Telegram users ({len(users)}):\n")
    for index, user in enumerate(users, start=1):
        print(f"User {index}")
        for field in user.keys():
            value = user[field]
            text = "-" if value is None else "".join(
                character if character.isprintable() else " " for character in str(value)
            )
            print(f"  {field}: {text}")
        print()
    return 0


if __name__ == "__main__":
    sys.exit(main())
