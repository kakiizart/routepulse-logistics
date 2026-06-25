"""Domain enums — mirror the CHECK constraints in supabase/migrations/0001_initial_schema.sql."""

from enum import StrEnum


class UserRole(StrEnum):
    ADMIN = "admin"
    DISPATCHER = "dispatcher"
    DRIVER = "driver"


class DriverStatus(StrEnum):
    OFF_DUTY = "off_duty"
    AVAILABLE = "available"
    ON_ROUTE = "on_route"
    ON_BREAK = "on_break"


class VehicleType(StrEnum):
    CARGO_VAN = "cargo_van"
    BOX_TRUCK = "box_truck"
    SPRINTER_VAN = "sprinter_van"
    PICKUP = "pickup"


class VehicleStatus(StrEnum):
    ACTIVE = "active"
    MAINTENANCE = "maintenance"
    RETIRED = "retired"


class RouteStatus(StrEnum):
    DRAFT = "draft"
    OPTIMIZED = "optimized"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class ShipmentStatus(StrEnum):
    PENDING = "pending"
    ASSIGNED = "assigned"
    IN_TRANSIT = "in_transit"
    DELIVERED = "delivered"
    FAILED = "failed"
    CANCELLED = "cancelled"


class DeliveryPriority(StrEnum):
    STANDARD = "standard"
    PRIORITY = "priority"
    EXPRESS = "express"
    CRITICAL = "critical"


class DeliveryRiskLevel(StrEnum):
    LOW = "low"
    MODERATE = "moderate"
    ELEVATED = "elevated"
    HIGH = "high"


class OptimizationJobStatus(StrEnum):
    QUEUED = "queued"
    RUNNING = "running"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
