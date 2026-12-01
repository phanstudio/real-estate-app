import json
from functools import partial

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


def create_db_and_tables() -> None:
    # Ensure all SQLModel tables are imported before metadata creation
    from . import models  # noqa: F401

    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
