from datetime import datetime
from typing import Any, Dict, List, Optional

from sqlalchemy import Column, JSON
from sqlmodel import Field, SQLModel


class Location(SQLModel, table=True):
    id: str = Field(primary_key=True)
    name: str = Field(index=True)
    # state | lga | area
    level: str = Field(default="area", index=True)
    state: str = Field(index=True)
    city: Optional[str] = Field(default=None, index=True)
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    aliases: List[str] = Field(default_factory=list, sa_column=Column(JSON))
    is_popular: bool = Field(default=False, index=True)
    # seed | listing_publish | geocode
    source: str = Field(default="seed")
    created_at: datetime = Field(default_factory=datetime.utcnow)


class GeocodeCache(SQLModel, table=True):
    query_key: str = Field(primary_key=True)
    provider: str = Field(default="photon")
    results_json: List[Dict[str, Any]] = Field(default_factory=list, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=datetime.utcnow)
