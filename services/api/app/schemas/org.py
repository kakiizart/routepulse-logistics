"""Organization schema."""

from datetime import datetime

from app.schemas.base import ApiModel


class OrgOut(ApiModel):
    id: str
    name: str
    timezone: str
    created_at: datetime
