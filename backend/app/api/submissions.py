"""Assessment & Submission API endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.core.rate_limit import rate_limit_submissions
from app.database.base import utcnow
from app.database.session import get_db
from app.models.models import Challenge, Submission, User
from app.schemas.schemas import SubmissionCreate, SubmissionUpdate
from app.services.activity_service import log_activity
from app.services.evaluation_service import run_preliminary_evaluation

router = APIRouter(prefix="/submissions", tags=["Submissions"])


def serialize_submission(s: Submission, include_evaluations: bool = False) -> dict:
    data = {
        "id": s.id,
        "student_id": s.student_id,
        "student_name": s.student.full_name if s.student else None,
        "student_email": s.student.email if s.student else None,
        "challenge_id": s.challenge_id,
        "challenge_title": s.challenge.title if s.challenge else None,
        "challenge_category": s.challenge.category if s.challenge else None,
        "challenge_difficulty": s.challenge.difficulty if s.challenge else None,
        "challenge_skills": [
            {"id": l.skill.id, "name": l.skill.name}
            for l in (s.challenge.skill_links if s.challenge else [])
            if l.skill
        ],
        "title": s.title,
        "answer_text": s.answer_text,
        "project_description": s.project_description,
        "repo_url": s.repo_url,
        "demo_url": s.demo_url,
        "supporting_links": s.supporting_links or [],
        "status": s.status,
        "overall_score": s.overall_score,
        "feedback_summary": s.feedback_summary,
        "submitted_at": s.submitted_at.isoformat() if s.submitted_at else None,
        "verified_at": s.verified_at.isoformat() if s.verified_at else None,
        "verified_by_name": s.verified_by.full_name if s.verified_by else None,
        "created_at": s.created_at.isoformat() if s.created_at else None,
        "updated_at": s.updated_at.isoformat() if s.updated_at else None,
    }
    if include_evaluations:
        data["evaluations"] = [
            {
                "id": e.id,
                "evaluation_mode": e.evaluation_mode,
                "is_mentor_review": e.is_mentor_review,
                "evaluator_name": e.evaluator.full_name if e.evaluator else "SkillProof Automated Evaluator",
                "decision": e.decision,
                "overall_score": e.overall_score,
                "criterion_scores": e.criterion_scores or [],
                "strengths": e.strengths or [],
                "improvements": e.improvements or [],
                "feedback": e.feedback,
                "skills_demonstrated": e.skills_demonstrated or [],
                "confidence_note": e.confidence_note,
                "created_at": e.created_at.isoformat() if e.created_at else None,
            }
            for e in s.evaluations
        ]
        data["evidence_items"] = [
            {
                "id": ev.id,
                "skill_id": ev.skill_id,
                "skill_name": ev.skill.name if ev.skill else None,
                "title": ev.title,
                "summary": ev.summary,
                "artifact_url": ev.artifact_url,
                "score": ev.score,
                "status": ev.status,
                "verified_at": ev.verified_at.isoformat() if ev.verified_at else None,
            }
            for ev in s.evidence_items
        ]
    return data


@router.post("", status_code=status.HTTP_201_CREATED)
def create_submission(
    payload: SubmissionCreate,
    student: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit_submissions),
):
    challenge = db.query(Challenge).filter(Challenge.id == payload.challenge_id, Challenge.is_active.is_(True)).first()
    if not challenge:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found or inactive.")

    initial_status = "Draft" if payload.save_as_draft else "Submitted"
    submission = Submission(
        student_id=student.id,
        challenge_id=challenge.id,
        title=(payload.title or f"{challenge.title} Submission").strip(),
        answer_text=payload.answer_text.strip(),
        project_description=payload.project_description.strip() if payload.project_description else None,
        repo_url=payload.repo_url,
        demo_url=payload.demo_url,
        supporting_links=payload.supporting_links,
        status=initial_status,
        submitted_at=None if payload.save_as_draft else utcnow(),
    )
    db.add(submission)
    db.flush()

    log_activity(
        db=db,
        action="submission_created" if not payload.save_as_draft else "submission_draft_saved",
        entity_type="submission",
        entity_id=submission.id,
        user_id=student.id,
        details=f"{student.full_name} {'saved a draft for' if payload.save_as_draft else 'submitted'} '{challenge.title}'.",
    )
    db.commit()
    db.refresh(submission)

    if not payload.save_as_draft and payload.run_preliminary_evaluation:
        run_preliminary_evaluation(db, submission, actor_id=student.id)
        db.refresh(submission)

    return serialize_submission(submission, include_evaluations=True)


@router.get("")
def list_submissions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Submission)
    if current_user.role == "student":
        query = query.filter(Submission.student_id == current_user.id)
    subs = query.order_by(Submission.updated_at.desc()).all()
    return {"items": [serialize_submission(s) for s in subs], "total": len(subs)}


@router.get("/{submission_id}")
def get_submission(
    submission_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found.")
    if current_user.role == "student" and submission.student_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only view your own submissions.")
    return serialize_submission(submission, include_evaluations=True)


@router.put("/{submission_id}")
def update_submission(
    submission_id: int,
    payload: SubmissionUpdate,
    student: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found.")
    if submission.student_id != student.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only edit your own submissions.")
    if submission.status == "Verified":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verified submissions are locked to preserve evidence integrity.",
        )

    data = payload.model_dump(exclude_unset=True)
    submit_now = data.pop("submit_now", True)
    for k, v in data.items():
        setattr(submission, k, v)

    if submit_now:
        submission.status = "Submitted"
        submission.submitted_at = utcnow()

    db.commit()
    db.refresh(submission)

    if submit_now:
        run_preliminary_evaluation(db, submission, actor_id=student.id)
        db.refresh(submission)

    return serialize_submission(submission, include_evaluations=True)
