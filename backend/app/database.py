import json
from functools import partial

from sqlalchemy import inspect, text
from sqlmodel import SQLModel, Session, create_engine

from .config import get_settings

settings = get_settings()

json_serializer = partial(json.dumps, default=str)
json_deserializer = json.loads

engine = create_engine(
    settings.database_url,
    echo=settings.echo_sql,
    connect_args={"check_same_thread": False}
    if settings.database_url.startswith("sqlite")
    else {},
    json_serializer=json_serializer,
    json_deserializer=json_deserializer,
)


def _sync_sqlite_missing_columns() -> None:
    """Safely add new columns to existing local SQLite dev databases."""
    if not settings.database_url.startswith("sqlite"):
        return
    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())
    additions = {
        "user": [
            ("warning_count", "INTEGER NOT NULL DEFAULT 0"),
            ("ranking_penalty", "INTEGER NOT NULL DEFAULT 0"),
            ("is_suspended", "BOOLEAN NOT NULL DEFAULT 0"),
        ],
        "inspection": [
            ("cancelled_by_role", "VARCHAR"),
            ("cancellation_reason", "VARCHAR NOT NULL DEFAULT ''"),
            ("notice_minutes", "INTEGER"),
            ("is_no_show", "BOOLEAN NOT NULL DEFAULT 0"),
            ("priority_rebook_eligible", "BOOLEAN NOT NULL DEFAULT 0"),
            ("priority_rebook_of_id", "VARCHAR"),
            ("follow_up_prompted", "BOOLEAN NOT NULL DEFAULT 0"),
        ],
        "property": [
            ("gallery", "JSON"),
        ],
    }
    with engine.begin() as conn:
        for table_name, cols in additions.items():
            if table_name not in existing_tables:
                continue
            existing_cols = {c["name"] for c in inspector.get_columns(table_name)}
            for col_name, col_def in cols:
                if col_name not in existing_cols:
                    conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_def}"))


def create_db_and_tables() -> None:
    # Ensure all SQLModel tables are imported before metadata creation
    from . import models  # noqa: F401

    SQLModel.metadata.create_all(engine)
    _sync_sqlite_missing_columns()


def get_session():
    with Session(engine) as session:
        yield session
