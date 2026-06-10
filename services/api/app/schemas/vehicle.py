"""Vehicle schema — mirrors `Vehicle` in packages/shared/src/types.ts."""

from pydantic import computed_field

from app.schemas.base import ApiModel
from app.schemas.enums import VehicleStatus, VehicleType


class Vehicle(ApiModel):
    id: str
    label: str
    type: VehicleType
    make: str
    model: str
    year: int
    capacity_parcels: int
    capacity_weight_lb: int
    fuel_economy_mpg: float
    status: VehicleStatus = VehicleStatus.ACTIVE

    @computed_field  # type: ignore[prop-decorator]
    @property
    def active(self) -> bool:
        """Convenience flag the shared TS `Vehicle` type exposes."""
        return self.status == VehicleStatus.ACTIVE
