"""Administrator dashboard, user management, challenges, categories, and audit logs."""

from __future__ import annotations

import re

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.api.submissions import serialize_submission
from app.database.session import ACTIVE_DB_ENGINE, get_db
from app.models.models import (
    ActivityLog,
    Challenge,
    Evaluation,
    Opportunity,
    Skill,
    StudentSkill,
    Submission,
    User,
)
from app.schemas.schemas import AdminUserUpdate, SkillCreate
from app.services.activity_service import log_activity
from app.services.ai_service import get_ai_status

router = APIRouter(prefix="/admin", tags=["Admin"])


def _slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "skill"


@router.get("/dashboard")
def admin_dashboard(
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    total_students = db.query(User).filter(User.role == "student").count()
    total_mentors = db.query(User).filter(User.role == "mentor").count()
    total_challenges = db.query(Challenge).count()
    total_submissions = db.query(Submission).count()
    total_opportunities = db.query(Opportunity).count()
    verified_skills = db.query(StudentSkill).filter(StudentSkill.status == "Verified").count()
    pending_reviews = (
        db.query(Submission)
        .filter(Submission.status.in_(["Submitted", "Under Review", "Evaluated"]))
        .count()
    )
    total_evaluations = db.query(Evaluation).count()

    # Submission status breakdown for real DB chart
    status_rows = (
        db.query(Submission.status, func.count(Submission.id))
        .group_by(Submission.status)
        .all()
    )
    submissions_by_status = [{"status": s, "count": c} for s, c in status_rows]

    # Challenges by category
    cat_rows = (
        db.query(Challenge.category, func.count(Challenge.id))
        .group_by(Challenge.category)
        .all()
    )
    challenges_by_category = [{"category": cat, "count": c} for cat, c in cat_rows]

    recent_logs = (
        db.query(ActivityLog)
        .order_by(ActivityLog.created_at.desc())
        .limit(12)
        .all()
    )

    return {
        "stats": {
            "total_students": total_students,
            "total_mentors": total_mentors,
            "total_challenges": total_challenges,
            "total_submissions": total_submissions,
            "total_opportunities": total_opportunities,
            "verified_skills": verified_skills,
            "pending_reviews": pending_reviews,
            "total_evaluations": total_evaluations,
        },
        "system_status": {
            "database_engine": ACTIVE_DB_ENGINE,
            "ai_service": get_ai_status(),
        },
        "submissions_by_status": submissions_by_status,
        "challenges_by_category": challenges_by_category,
        "recent_activity": [
            {
                "id": log.id,
                "action": log.action,
                "entity_type": log.entity_type,
                "entity_id": log.entity_id,
                "details": log.details,
                "actor_name": log.user.full_name if log.user else "System",
                "created_at": log.created_at.isoformat() if log.created_at else None,
            }
            for log in recent_logs
        ],
    }


@router.get("/users")
def admin_list_users(
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return {
        "items": [
            {
                "id": u.id,
                "full_name": u.full_name,
                "email": u.email,
                "role": u.role,
                "is_active": u.is_active,
                "is_demo": u.is_demo,
                "submissions_count": len(u.submissions),
                "verified_skills_count": sum(1 for sk in u.student_skills if sk.status == "Verified"),
                "created_at": u.created_at.isoformat() if u.created_at else None,
            }
            for u in users
        ],
        "total": len(users),
    }


@router.put("/users/{user_id}")
def admin_update_user(
    user_id: int,
    payload: AdminUserUpdate,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if target.id == admin.id and payload.is_active is False:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot deactivate your own admin account.")

    if payload.is_active is not None:
        target.is_active = payload.is_active
    if payload.role is not None:
        target.role = payload.role

    log_activity(
        db=db,
        action="user_updated_by_admin",
        entity_type="user",
        entity_id=target.id,
        user_id=admin.id,
        details=f"Admin updated user {target.email} (active={target.is_active}, role={target.role}).",
    )
    db.commit()
    db.refresh(target)
    return {
        "id": target.id,
        "email": target.email,
        "role": target.role,
        "is_active": target.is_active,
    }


@router.get("/challenges")
def admin_list_challenges(
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    challenges = db.query(Challenge).order_by(Challenge.id.asc()).all()
    return {
        "items": [
            {
                "id": ch.id,
                "title": ch.title,
                "category": ch.category,
                "difficulty": ch.difficulty,
                "estimated_hours": ch.estimated_hours,
                "is_active": ch.is_active,
                "submission_count": len(ch.submissions),
                "skills": [{"id": l.skill.id, "name": l.skill.name} for l in ch.skill_links],
                "deadline": ch.deadline.isoformat() if ch.deadline else None,
            }
            for ch in challenges
        ],
        "total": len(challenges),
    }


@router.get("/submissions")
def admin_list_submissions(
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    subs = db.query(Submission).order_by(Submission.updated_at.desc()).all()
    return {"items": [serialize_submission(s) for s in subs], "total": len(subs)}


@router.post("/skills", status_code=status.HTTP_201_CREATED)
def admin_create_skill(
    payload: SkillCreate,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    slug = _slugify(payload.name)
    existing = db.query(Skill).filter((Skill.name == payload.name.strip()) | (Skill.slug == slug)).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Skill already exists.")

    sk = Skill(
        name=payload.name.strip(),
        slug=slug,
        category=payload.category.strip(),
        description=payload.description,
        is_core=payload.is_core,
    )
    db.add(sk)
    db.flush()
    log_activity(
        db=db,
        action="skill_created",
        entity_type="skill",
        entity_id=sk.id,
        user_id=admin.id,
        details=f"Admin added skill '{sk.name}' in category '{sk.category}'.",
    )
    db.commit()
    db.refresh(sk)
    return {"id": sk.id, "name": sk.name, "slug": sk.slug, "category": sk.category, "description": sk.description}


@router.delete("/skills/{skill_id}")
def admin_delete_skill(
    skill_id: int,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    sk = db.query(Skill).filter(Skill.id == skill_id).first()
    if not sk:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill not found.")
    name = sk.name
    db.delete(sk)
    log_activity(
        db=db,
        action="skill_deleted",
        entity_type="skill",
        entity_id=skill_id,
        user_id=admin.id,
        details=f"Admin deleted skill '{name}'.",
    )
    db.commit()
    return {"message": f"Skill '{name}' deleted."}
