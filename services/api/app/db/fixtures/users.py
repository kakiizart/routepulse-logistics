"""Application accounts — mirror the users block of supabase/seed.sql."""

from app.schemas import User, UserRole

SAMPLE_USERS: list[User] = [
    User(
        id="usr-admin",
        email="admin@routepulse.example",
        full_name="RoutePulse Admin",
        role=UserRole.ADMIN,
    ),
    User(
        id="usr-alex-rivera",
        email="alex.rivera@routepulse.example",
        full_name="Alex Rivera",
        role=UserRole.DISPATCHER,
    ),
    User(
        id="usr-marcus-johnson",
        email="marcus.johnson@routepulse.example",
        full_name="Marcus Johnson",
        role=UserRole.DRIVER,
    ),
    User(
        id="usr-sarah-chen",
        email="sarah.chen@routepulse.example",
        full_name="Sarah Chen",
        role=UserRole.DRIVER,
    ),
    User(
        id="usr-david-kim",
        email="david.kim@routepulse.example",
        full_name="David Kim",
        role=UserRole.DRIVER,
    ),
    User(
        id="usr-elena-rodriguez",
        email="elena.rodriguez@routepulse.example",
        full_name="Elena Rodriguez",
        role=UserRole.DRIVER,
    ),
    User(
        id="usr-james-carter",
        email="james.carter@routepulse.example",
        full_name="James Carter",
        role=UserRole.DRIVER,
    ),
]
