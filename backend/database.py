import os
import sqlite3
import psycopg

from pathlib import Path
from psycopg.rows import dict_row
from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")


DATABASE_ENGINE = os.getenv(
    "PHISHGUARD_DB_ENGINE",
    "sqlite"
).strip().lower()


if DATABASE_ENGINE not in ("sqlite", "postgresql"):
    raise RuntimeError("Unsupported database engine")


IS_POSTGRES = DATABASE_ENGINE == "postgresql"


DATABASE = os.getenv(
    "PHISHGUARD_DB_PATH",
    str(BASE_DIR / "phishguard.db")
)


def get_connection():

    if IS_POSTGRES:

        return psycopg.connect(
            connect_timeout=15,
            row_factory=dict_row
        )

    database_path = Path(DATABASE).expanduser().resolve()

    database_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    connection = sqlite3.connect(
        str(database_path)
    )

    connection.row_factory = sqlite3.Row

    return connection


def execute_query(connection, query, params=()):

    if IS_POSTGRES:
        query = query.replace("?", "%s")

    return connection.execute(query, params)


INTEGRITY_ERRORS = (
    sqlite3.IntegrityError,
    psycopg.IntegrityError
)
