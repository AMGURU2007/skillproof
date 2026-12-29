"""Activity logging helper for audit trails and admin monitoring."""

from __future__ import annotations

from typing import Optional

from sqlalchemy.orm import Session

from app.models.models import ActivityLog


def log_activity(
    db: Session,
    action: str,
    entity_type: str,
    details: str,
    user_id: Optional[int] = None,
    entity_id: Optional[int] = None,
) -> ActivityLog:
    entry = ActivityLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
    )
    db.add(entry)
    return entry
