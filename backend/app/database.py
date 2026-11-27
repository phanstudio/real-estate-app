import json
from functools import partial

from sqlmodel import SQLModel, Session, create_engine

from .config import get_settings

settings = get_settings()

# Explicit JSON (de)serializer for the engine. This is what actually
# controls how SQLAlchemy's JSON type (used by our list columns such as
# Employee.stack, CommunityProject.tags/contributors) reads and writes
# to the database, rather than relying on SQLAlchemy/SQLite's implicit
# defaults. `default=str` lets any stray non-JSON-native value (e.g. a
# date/datetime/UUID/Decimal that ends up inside a JSON column) fall
# back to its string form instead of raising at commit time.
json_serializer = partial(json.dumps, default=str)
json_deserializer = json.loads

# check_same_thread=False is required for SQLite when used with FastAPI's
# threaded request handling.
engine = create_engine(
    settings.database_url,
    echo=settings.echo_sql,
    connect_args={"check_same_thread": False} if settings.database_url.startswith("sqlite") else {},
    json_serializer=json_serializer,
    json_deserializer=json_deserializer,
)


def create_db_and_tables() -> None:
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
