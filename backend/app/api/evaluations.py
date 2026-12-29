"""Evaluation Engine API endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.models import Evaluation, EvaluationCriterion, Submission, User
from app.schemas.schemas import TriggerEvaluationRequest
from app.services.ai_service import get_ai_status
from app.services.evaluation_service import run_preliminary_evaluation

router = APIRouter(prefix="/evaluations", tags=["Evaluations"])


@router.get("/criteria")
def list_evaluation_criteria(db: Session = Depends(get_db)):
    criteria = db.query(EvaluationCriterion).order_by(EvaluationCriterion.display_order.asc()).all()
    return {
        "items": [
            {
                "id": c.id,
                "key": c.key,
                "name": c.name,
                "description": c.description,
                "weight": c.weight,
            }
            for c in criteria
        ],
        "ai_status": get_ai_status(),
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def trigger_evaluation(
    payload: TriggerEvaluationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    submission = db.query(Submission).filter(Submission.id == payload.submission_id).first()
    if not submission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found.")
    if current_user.role == "student" and submission.student_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to evaluate this submission.")
    if submission.status == "Draft":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Draft submissions must be submitted before evaluation.",
        )

    evaluation = run_preliminary_evaluation(db, submission, actor_id=current_user.id)
    return {
        "id": evaluation.id,
        "submission_id": evaluation.submission_id,
        "evaluation_mode": evaluation.evaluation_mode,
        "is_mentor_review": evaluation.is_mentor_review,
        "decision": evaluation.decision,
        "overall_score": evaluation.overall_score,
        "criterion_scores": evaluation.criterion_scores,
        "strengths": evaluation.strengths,
        "improvements": evaluation.improvements,
        "feedback": evaluation.feedback,
        "skills_demonstrated": evaluation.skills_demonstrated,
        "confidence_note": evaluation.confidence_note,
        "created_at": evaluation.created_at.isoformat() if evaluation.created_at else None,
    }


@router.get("/{submission_id}")
def get_evaluations_for_submission(
    submission_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found.")
    if current_user.role == "student" and submission.student_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    evals = (
        db.query(Evaluation)
        .filter(Evaluation.submission_id == submission_id)
        .order_by(Evaluation.created_at.desc())
        .all()
    )
    return {
        "submission_id": submission_id,
        "submission_status": submission.status,
        "ai_status": get_ai_status(),
        "items": [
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
            for e in evals
        ],
    }
