"""Practical Challenge Engine API endpoints."""

from __future__ import annotations

import re
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_optional_user, require_roles
from app.database.session import get_db
from app.models.models import Challenge, ChallengeSkill, Skill, Submission, User
from app.schemas.schemas import ChallengeCreate, ChallengeUpdate
from app.services.activity_service import log_activity

router = APIRouter(prefix="/challenges", tags=["Challenges"])


def _slugify(title: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    return base or "challenge"


def _serialize_challenge(ch: Challenge, student_status: Optional[str] = None) -> dict:
    return {
        "id": ch.id,
        "title": ch.title,
        "slug": ch.slug,
        "description": ch.description,
        "category": ch.category,
        "difficulty": ch.difficulty,
        "estimated_hours": ch.estimated_hours,
        "instructions": ch.instructions,
        "expected_deliverable": ch.expected_deliverable,
        "evaluation_rubric": ch.evaluation_rubric,
        "starter_tips": ch.starter_tips or [],
        "deadline": ch.deadline.isoformat() if ch.deadline else None,
        "is_active": ch.is_active,
        "skills": [
            {"id": l.skill.id, "name": l.skill.name, "category": l.skill.category, "weight": l.weight}
            for l in ch.skill_links
            if l.skill
        ],
        "submission_count": len(ch.submissions),
        "student_status": student_status or "Not Started",
        "created_at": ch.created_at.isoformat() if ch.created_at else None,
    }


@router.get("")
def list_challenges(
    category: Optional[str] = Query(default=None),
    difficulty: Optional[str] = Query(default=None),
    student_status: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_optional_user),
):
    query = db.query(Challenge)
    if not user or user.role != "admin":
        query = query.filter(Challenge.is_active.is_(True))
    if category and category.lower() != "all":
        query = query.filter(Challenge.category == category)
    if difficulty and difficulty.lower() != "all":
        query = query.filter(Challenge.difficulty == difficulty)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(Challenge.title.ilike(pattern) | Challenge.description.ilike(pattern))

    challenges = query.order_by(Challenge.id.asc()).all()

    status_map: dict[int, str] = {}
    if user and user.role == "student":
        subs = (
            db.query(Submission)
            .filter(Submission.student_id == user.id)
            .order_by(Submission.updated_at.desc())
            .all()
        )
        for s in subs:
            if s.challenge_id not in status_map:
                status_map[s.challenge_id] = s.status

    results = [_serialize_challenge(ch, status_map.get(ch.id)) for ch in challenges]
    if student_status and student_status.lower() != "all":
        results = [r for r in results if r["student_status"].lower() == student_status.lower()]

    categories = sorted(
        {c[0] for c in db.query(Challenge.category).distinct().all() if c[0]}
    )
    return {"items": results, "categories": categories, "total": len(results)}


@router.get("/{challenge_id}")
def get_challenge(
    challenge_id: int,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_optional_user),
):
    ch = db.query(Challenge).filter(Challenge.id == challenge_id).first()
    if not ch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found.")

    my_submissions = []
    student_status = "Not Started"
    if user and user.role == "student":
        subs = (
            db.query(Submission)
            .filter(Submission.student_id == user.id, Submission.challenge_id == ch.id)
            .order_by(Submission.updated_at.desc())
            .all()
        )
        if subs:
            student_status = subs[0].status
            my_submissions = [
                {
                    "id": s.id,
                    "title": s.title,
                    "status": s.status,
                    "overall_score": s.overall_score,
                    "updated_at": s.updated_at.isoformat() if s.updated_at else None,
                }
                for s in subs
            ]

    data = _serialize_challenge(ch, student_status)
    data["my_submissions"] = my_submissions
    return data


@router.post("", status_code=status.HTTP_201_CREATED)
def create_challenge(
    payload: ChallengeCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles("admin")),
):
    slug_base = _slugify(payload.title)
    slug = slug_base
    idx = 2
    while db.query(Challenge).filter(Challenge.slug == slug).first() is not None:
        slug = f"{slug_base}-{idx}"
        idx += 1

    ch = Challenge(
        title=payload.title.strip(),
        slug=slug,
        description=payload.description.strip(),
        category=payload.category.strip(),
        difficulty=payload.difficulty,
        estimated_hours=payload.estimated_hours,
        instructions=payload.instructions.strip(),
        expected_deliverable=payload.expected_deliverable.strip(),
        evaluation_rubric=payload.evaluation_rubric.strip(),
        starter_tips=payload.starter_tips,
        deadline=payload.deadline,
        is_active=payload.is_active,
        created_by_id=admin.id,
    )
    db.add(ch)
    db.flush()

    if payload.skill_ids:
        skills = db.query(Skill).filter(Skill.id.in_(payload.skill_ids)).all()
        for sk in skills:
            db.add(ChallengeSkill(challenge_id=ch.id, skill_id=sk.id, weight=1.0))

    log_activity(
        db=db,
        action="challenge_created",
        entity_type="challenge",
        entity_id=ch.id,
        user_id=admin.id,
        details=f"Admin created challenge '{ch.title}' ({ch.category} / {ch.difficulty}).",
    )
    db.commit()
    db.refresh(ch)
    return _serialize_challenge(ch)


@router.put("/{challenge_id}")
def update_challenge(
    challenge_id: int,
    payload: ChallengeUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles("admin")),
):
    ch = db.query(Challenge).filter(Challenge.id == challenge_id).first()
    if not ch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found.")

    data = payload.model_dump(exclude_unset=True)
    skill_ids = data.pop("skill_ids", None)

    for key, val in data.items():
        setattr(ch, key, val)

    if skill_ids is not None:
        db.query(ChallengeSkill).filter(ChallengeSkill.challenge_id == ch.id).delete()
        skills = db.query(Skill).filter(Skill.id.in_(skill_ids)).all()
        for sk in skills:
            db.add(ChallengeSkill(challenge_id=ch.id, skill_id=sk.id, weight=1.0))

    log_activity(
        db=db,
        action="challenge_updated",
        entity_type="challenge",
        entity_id=ch.id,
        user_id=admin.id,
        details=f"Admin updated challenge '{ch.title}'.",
    )
    db.commit()
    db.refresh(ch)
    return _serialize_challenge(ch)


@router.delete("/{challenge_id}", status_code=status.HTTP_200_OK)
def delete_challenge(
    challenge_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles("admin")),
):
    ch = db.query(Challenge).filter(Challenge.id == challenge_id).first()
    if not ch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found.")
    title = ch.title
    db.delete(ch)
    log_activity(
        db=db,
        action="challenge_deleted",
        entity_type="challenge",
        entity_id=challenge_id,
        user_id=admin.id,
        details=f"Admin deleted challenge '{title}'.",
    )
    db.commit()
    return {"message": f"Challenge '{title}' deleted."}
