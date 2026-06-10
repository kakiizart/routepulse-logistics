"""Customer schema — mirrors `Customer` in packages/shared/src/types.ts."""

from app.schemas.base import ApiModel
from app.schemas.common import Address, LatLng


class Customer(ApiModel):
    id: str
    name: str
    address: Address
    location: LatLng
    contact_name: str | None = None
    contact_phone: str
    contact_email: str | None = None
    delivery_instructions: str | None = None
