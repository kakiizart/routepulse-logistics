"""Primitive value objects shared across entities."""

from app.schemas.base import ApiModel


class LatLng(ApiModel):
    latitude: float
    longitude: float


class Address(ApiModel):
    line1: str
    line2: str | None = None
    city: str
    state: str
    postal_code: str
    country: str = "US"
