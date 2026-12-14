import os
from dotenv import load_dotenv
load_dotenv()

class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret")
    BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
    IN_TELEGRAM = os.getenv("IN_TELEGRAM", "false").strip().lower() == "true"
    REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///wordbattle.db")
    USER_DATABASE_PATH = os.getenv(
        "USER_DATABASE_PATH",
        os.path.join(os.path.dirname(__file__), "telegram_users.sqlite3"),
    )
    TURN_SECONDS = 15
    WORD_LENGTH = 4
    TURN_SECONDS_OPTIONS = (10, 15, 30, 60)
    WORD_LENGTH_OPTIONS = tuple(range(3, 9))