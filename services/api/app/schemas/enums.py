"""Domain enums — mirror the CHECK constraints in supabase/migrations/0001_initial_schema.sql."""

from enum import Enum


class UserRole(str, Enum):
    ADMIN = "admin"
    DISPATCHER = "dispatcher"
    DRIVER = "driver"


class DriverStatus(str, Enum):
    OFF_DUTY = "off_duty"
    AVAILABLE = "available"
    ON_ROUTE = "on_route"
    ON_BREAK = "on_break"


class VehicleType(str, Enum):
    CARGO_VAN = "cargo_van"
    BOX_TRUCK = "box_truck"
    SPRINTER_VAN = "sprinter_van"
    PICKUP = "pickup"


class VehicleStatus(str, Enum):
    ACTIVE = "active"
    MAINTENANCE = "maintenance"
    RETIRED = "retired"


class RouteStatus(str, Enum):
    DRAFT = "draft"
    OPTIMIZED = "optimized"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class ShipmentStatus(str, Enum):
    PENDING = "pending"
    ASSIGNED = "assigned"
    IN_TRANSIT = "in_transit"
    DELIVERED = "delivered"
    FAILED = "failed"
    CANCELLED = "cancelled"


class DeliveryPriority(str, Enum):
    STANDARD = "standard"
    PRIORITY = "priority"
    EXPRESS = "express"
    CRITICAL = "critical"


class DeliveryRiskLevel(str, Enum):
    LOW = "low"
    MODERATE = "moderate"
    ELEVATED = "elevated"
    HIGH = "high"


class OptimizationJobStatus(str, Enum):
    QUEUED = "queued"
    RUNNING = "running"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
