"""Skills, Evidence-Based Skill Profile, and Skill-Gap Analyzer endpoints."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.database.session import get_db
from app.models.models import Evidence, Skill, StudentSkill, TargetRole, User
from app.services.skill_gap_service import analyze_skill_gaps

router = APIRouter(tags=["Skills & Gap Analysis"])


@router.get("/skills")
def list_all_skills(db: Session = Depends(get_db)):
    skills = db.query(Skill).order_by(Skill.category.asc(), Skill.name.asc()).all()
    categories = sorted({s.category for s in skills})
    return {
        "items": [
            {
                "id": s.id,
                "name": s.name,
                "slug": s.slug,
                "category": s.category,
                "description": s.description,
                "is_core": s.is_core,
            }
            for s in skills
        ],
        "categories": categories,
    }


@router.get("/target-roles")
def list_target_roles(db: Session = Depends(get_db)):
    roles = db.query(TargetRole).order_by(TargetRole.id.asc()).all()
    return {
        "items": [
            {
                "id": r.id,
                "name": r.name,
                "category": r.category,
                "description": r.description,
                "required_skills": [
                    {
                        "skill_id": l.skill.id,
                        "name": l.skill.name,
                        "target_score": l.target_score,
                        "priority": l.priority,
                    }
                    for l in r.skill_links
                ],
            }
            for r in roles
        ]
    }


@router.get("/students/skills")
def get_student_skills(
    student: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student_skills = (
        db.query(StudentSkill)
        .filter(StudentSkill.student_id == student.id)
        .order_by(StudentSkill.proficiency_score.desc())
        .all()
    )
    all_evidence = (
        db.query(Evidence)
        .filter(Evidence.student_id == student.id)
        .order_by(Evidence.created_at.desc())
        .all()
    )
    evidence_by_skill: dict[int, list] = {}
    for ev in all_evidence:
        evidence_by_skill.setdefault(ev.skill_id, []).append(
            {
                "id": ev.id,
                "submission_id": ev.submission_id,
                "title": ev.title,
                "summary": ev.summary,
                "artifact_url": ev.artifact_url,
                "score": ev.score,
                "status": ev.status,
                "verified_at": ev.verified_at.isoformat() if ev.verified_at else None,
                "created_at": ev.created_at.isoformat() if ev.created_at else None,
            }
        )

    skills_out = []
    for ss in student_skills:
        skills_out.append(
            {
                "id": ss.id,
                "skill_id": ss.skill_id,
                "skill_name": ss.skill.name,
                "category": ss.skill.category,
                "proficiency_score": round(ss.proficiency_score, 1),
                "proficiency_level": ss.proficiency_level,
                "status": ss.status,
                "evidence_count": ss.evidence_count,
                "verified_at": ss.verified_at.isoformat() if ss.verified_at else None,
                "verified_by_name": ss.verified_by.full_name if ss.verified_by else None,
                "mentor_note": ss.mentor_note,
                "evidence": evidence_by_skill.get(ss.skill_id, []),
            }
        )

    verified = sum(1 for s in skills_out if s["status"] == "Verified")
    demonstrated = sum(1 for s in skills_out if s["status"] == "Demonstrated")
    under_review = sum(1 for s in skills_out if s["status"] == "Under Review")

    return {
        "student_name": student.full_name,
        "student_email": student.email,
        "is_demo": student.is_demo,
        "summary": {
            "total": len(skills_out),
            "verified": verified,
            "demonstrated": demonstrated,
            "under_review": under_review,
        },
        "items": skills_out,
    }


@router.get("/students/skill-gaps")
def get_student_skill_gaps(
    target_role: Optional[str] = Query(default=None),
    student: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    return analyze_skill_gaps(db, student.id, target_role_name=target_role)
