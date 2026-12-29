"""Mentor / Evaluator dashboard, submission review, and verification endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.api.submissions import serialize_submission
from app.database.session import get_db
from app.models.models import Evaluation, Evidence, StudentSkill, Submission, User
from app.schemas.schemas import MentorReviewRequest
from app.services.evaluation_service import apply_mentor_review

router = APIRouter(prefix="/mentor", tags=["Mentor"])


@router.get("/dashboard")
def mentor_dashboard(
    mentor: User = Depends(require_roles("mentor", "admin")),
    db: Session = Depends(get_db),
):
    all_subs = db.query(Submission).order_by(Submission.updated_at.desc()).all()
    pending = [s for s in all_subs if s.status in ("Submitted", "Under Review", "Evaluated")]
    verified = [s for s in all_subs if s.status == "Verified"]
    revision = [s for s in all_subs if s.status == "Revision Requested"]
    students = db.query(User).filter(User.role == "student").all()
    mentor_reviews = db.query(Evaluation).filter(Evaluation.evaluator_id == mentor.id).count()

    return {
        "mentor_name": mentor.full_name,
        "stats": {
            "total_students": len(students),
            "pending_reviews": len(pending),
            "verified_submissions": len(verified),
            "revision_requested": len(revision),
            "reviews_completed_by_you": mentor_reviews,
        },
        "pending_queue": [serialize_submission(s) for s in pending[:8]],
        "recent_verified": [serialize_submission(s) for s in verified[:5]],
    }


@router.get("/submissions")
def mentor_list_submissions(
    status_filter: str | None = Query(default=None, alias="status"),
    mentor: User = Depends(require_roles("mentor", "admin")),
    db: Session = Depends(get_db),
):
    query = db.query(Submission).filter(Submission.status != "Draft")
    if status_filter and status_filter.lower() != "all":
        query = query.filter(Submission.status == status_filter)
    subs = query.order_by(Submission.updated_at.desc()).all()
    return {"items": [serialize_submission(s, include_evaluations=True) for s in subs], "total": len(subs)}


@router.get("/students")
def mentor_list_students(
    mentor: User = Depends(require_roles("mentor", "admin")),
    db: Session = Depends(get_db),
):
    students = db.query(User).filter(User.role == "student").order_by(User.full_name.asc()).all()
    items = []
    for st in students:
        subs = db.query(Submission).filter(Submission.student_id == st.id).all()
        sks = db.query(StudentSkill).filter(StudentSkill.student_id == st.id).all()
        scores = [s.overall_score for s in subs if s.overall_score is not None]
        items.append(
            {
                "id": st.id,
                "full_name": st.full_name,
                "email": st.email,
                "is_demo": st.is_demo,
                "institution": st.student_profile.institution if st.student_profile else None,
                "target_role": st.student_profile.target_role if st.student_profile else None,
                "submissions_count": len(subs),
                "verified_skills_count": sum(1 for sk in sks if sk.status == "Verified"),
                "demonstrated_skills_count": sum(1 for sk in sks if sk.status == "Demonstrated"),
                "average_score": round(sum(scores) / len(scores), 1) if scores else 0.0,
                "skills": [
                    {
                        "skill_name": sk.skill.name,
                        "score": sk.proficiency_score,
                        "level": sk.proficiency_level,
                        "status": sk.status,
                    }
                    for sk in sks
                ],
            }
        )
    return {"items": items, "total": len(items)}


@router.put("/submissions/{submission_id}/review")
def mentor_review_submission(
    submission_id: int,
    payload: MentorReviewRequest,
    mentor: User = Depends(require_roles("mentor", "admin")),
    db: Session = Depends(get_db),
):
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found.")
    if submission.status == "Draft":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot review a draft submission.",
        )

    evaluation = apply_mentor_review(
        db=db,
        submission=submission,
        mentor=mentor,
        decision=payload.decision,
        criterion_inputs=[c.model_dump() for c in payload.criterion_scores],
        feedback=payload.feedback.strip(),
        strengths=[s.strip() for s in payload.strengths if s.strip()],
        improvements=[i.strip() for i in payload.improvements if i.strip()],
        verify_skills=payload.verify_skills,
    )
    db.refresh(submission)

    return {
        "message": f"Review saved with decision '{payload.decision}'.",
        "submission": serialize_submission(submission, include_evaluations=True),
        "evaluation_id": evaluation.id,
        "overall_score": evaluation.overall_score,
    }
