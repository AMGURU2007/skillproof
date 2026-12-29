"""Student profile and dashboard endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.database.session import get_db
from app.models.models import (
    Challenge,
    Evidence,
    StudentProfile,
    StudentSkill,
    Submission,
    User,
)
from app.schemas.schemas import StudentProfileOut, StudentProfileUpdate
from app.services.opportunity_service import get_matched_opportunities
from app.services.skill_gap_service import analyze_skill_gaps

router = APIRouter(prefix="/students", tags=["Students"])


def _calc_completion(user: User, profile: StudentProfile) -> int:
    fields = [
        bool(user.full_name),
        bool(profile.headline),
        bool(profile.bio),
        bool(profile.institution),
        bool(profile.degree),
        bool(profile.graduation_year),
        bool(profile.location),
        bool(profile.github_url or profile.portfolio_url),
        bool(profile.target_role),
        bool(profile.areas_of_interest and len(profile.areas_of_interest) > 0),
    ]
    return int(round((sum(fields) / len(fields)) * 100))


def _ensure_profile(db: Session, user: User) -> StudentProfile:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if profile is None:
        profile = StudentProfile(user_id=user.id, areas_of_interest=[], profile_completion=20)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


@router.get("/profile", response_model=StudentProfileOut)
def get_student_profile(
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    profile = _ensure_profile(db, current_user)
    return StudentProfileOut(
        user_id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        headline=profile.headline,
        bio=profile.bio,
        institution=profile.institution,
        degree=profile.degree,
        graduation_year=profile.graduation_year,
        location=profile.location,
        github_url=profile.github_url,
        portfolio_url=profile.portfolio_url,
        linkedin_url=profile.linkedin_url,
        target_role=profile.target_role,
        areas_of_interest=profile.areas_of_interest or [],
        profile_completion=profile.profile_completion,
        is_demo=current_user.is_demo,
    )


@router.put("/profile", response_model=StudentProfileOut)
def update_student_profile(
    payload: StudentProfileUpdate,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    profile = _ensure_profile(db, current_user)
    data = payload.model_dump(exclude_unset=True)

    if "full_name" in data and data["full_name"]:
        current_user.full_name = data.pop("full_name").strip()
    else:
        data.pop("full_name", None)

    for key, value in data.items():
        setattr(profile, key, value)

    profile.profile_completion = _calc_completion(current_user, profile)
    db.commit()
    db.refresh(profile)
    db.refresh(current_user)

    return StudentProfileOut(
        user_id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        headline=profile.headline,
        bio=profile.bio,
        institution=profile.institution,
        degree=profile.degree,
        graduation_year=profile.graduation_year,
        location=profile.location,
        github_url=profile.github_url,
        portfolio_url=profile.portfolio_url,
        linkedin_url=profile.linkedin_url,
        target_role=profile.target_role,
        areas_of_interest=profile.areas_of_interest or [],
        profile_completion=profile.profile_completion,
        is_demo=current_user.is_demo,
    )


@router.get("/dashboard")
def get_student_dashboard(
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    profile = _ensure_profile(db, current_user)

    submissions = (
        db.query(Submission)
        .filter(Submission.student_id == current_user.id)
        .order_by(Submission.created_at.desc())
        .all()
    )
    student_skills = (
        db.query(StudentSkill)
        .filter(StudentSkill.student_id == current_user.id)
        .order_by(StudentSkill.proficiency_score.desc())
        .all()
    )
    evidence_items = (
        db.query(Evidence)
        .filter(Evidence.student_id == current_user.id)
        .all()
    )

    completed_statuses = {"Evaluated", "Verified"}
    pending_statuses = {"Draft", "Submitted", "Under Review", "Revision Requested"}

    challenges_completed = len({s.challenge_id for s in submissions if s.status in completed_statuses})
    pending_assessments = sum(1 for s in submissions if s.status in pending_statuses)
    verified_evidence_count = sum(1 for e in evidence_items if e.status == "Verified")
    verified_skills_count = sum(1 for s in student_skills if s.status == "Verified")
    avg_score_values = [s.overall_score for s in submissions if s.overall_score is not None]
    average_score = round(sum(avg_score_values) / len(avg_score_values), 1) if avg_score_values else 0.0

    # Skill chart data
    skills_chart = [
        {
            "skill": ss.skill.name,
            "category": ss.skill.category,
            "score": round(ss.proficiency_score, 1),
            "level": ss.proficiency_level,
            "status": ss.status,
            "evidence_count": ss.evidence_count,
        }
        for ss in student_skills
    ]

    # Recent evaluations / submissions
    recent_evaluations = [
        {
            "submission_id": s.id,
            "challenge_id": s.challenge_id,
            "challenge_title": s.challenge.title if s.challenge else "Challenge",
            "category": s.challenge.category if s.challenge else "",
            "status": s.status,
            "overall_score": s.overall_score,
            "feedback_summary": s.feedback_summary,
            "updated_at": s.updated_at.isoformat() if s.updated_at else None,
        }
        for s in submissions[:5]
    ]

    # Recommended challenges (unattempted first, prioritizing skill-gap areas)
    attempted_ids = {s.challenge_id for s in submissions}
    gap_analysis = analyze_skill_gaps(db, current_user.id, profile.target_role)
    recommended_challenges = []
    seen = set()
    for ch in gap_analysis.get("suggested_challenges", []):
        if ch["id"] not in attempted_ids and ch["id"] not in seen:
            recommended_challenges.append(ch)
            seen.add(ch["id"])
    if len(recommended_challenges) < 3:
        extra = (
            db.query(Challenge)
            .filter(Challenge.is_active.is_(True))
            .order_by(Challenge.id.asc())
            .all()
        )
        for ch in extra:
            if ch.id not in attempted_ids and ch.id not in seen:
                recommended_challenges.append(
                    {
                        "id": ch.id,
                        "title": ch.title,
                        "category": ch.category,
                        "difficulty": ch.difficulty,
                        "estimated_hours": ch.estimated_hours,
                        "closes_skills": [l.skill.name for l in ch.skill_links],
                    }
                )
                seen.add(ch.id)
            if len(recommended_challenges) >= 4:
                break

    opportunities = get_matched_opportunities(db, current_user.id)[:3]

    return {
        "welcome_name": current_user.full_name,
        "is_demo": current_user.is_demo,
        "target_role": profile.target_role or "Junior Python Developer",
        "stats": {
            "profile_completion": profile.profile_completion,
            "total_skills": len(student_skills),
            "verified_skills": verified_skills_count,
            "challenges_completed": challenges_completed,
            "pending_assessments": pending_assessments,
            "verified_evidence": verified_evidence_count,
            "average_score": average_score,
            "readiness_score": gap_analysis.get("readiness_score", 0.0),
        },
        "skills_overview": skills_chart,
        "recent_evaluations": recent_evaluations,
        "recommended_challenges": recommended_challenges[:4],
        "recommended_opportunities": opportunities,
        "workflow_progress": {
            "has_submission": len(submissions) > 0,
            "has_evaluation": any(s.overall_score is not None for s in submissions),
            "has_evidence": len(evidence_items) > 0,
            "has_verified_skill": verified_skills_count > 0,
            "has_matched_opportunity": any(o["match_score"] > 0 for o in opportunities),
        },
    }
