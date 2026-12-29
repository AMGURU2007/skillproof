"""Evaluation engine, evidence creation, and skill profile synchronization."""

from __future__ import annotations

from typing import Dict, List, Optional

from sqlalchemy.orm import Session

from app.database.base import utcnow
from app.models.models import (
    Challenge,
    Evaluation,
    EvaluationCriterion,
    EvaluationCriterionScore,
    Evidence,
    StudentSkill,
    Submission,
    User,
)
from app.services.activity_service import log_activity
from app.services.ai_service import analyze_submission


def score_to_level(score: float) -> str:
    if score >= 85:
        return "Advanced"
    if score >= 70:
        return "Proficient"
    if score >= 50:
        return "Intermediate"
    return "Beginner"


def get_criteria(db: Session) -> List[EvaluationCriterion]:
    return db.query(EvaluationCriterion).order_by(EvaluationCriterion.display_order.asc()).all()


def _sync_evidence_and_skills(
    db: Session,
    submission: Submission,
    challenge: Challenge,
    overall_score: float,
    feedback: str,
    target_status: str,  # "Under Review" | "Demonstrated" | "Verified"
    evaluator_id: Optional[int] = None,
) -> None:
    """Create/update Evidence rows and StudentSkill records linked to this submission."""
    now = utcnow()
    artifact_url = submission.repo_url or submission.demo_url or None

    for link in challenge.skill_links:
        skill = link.skill
        if not skill:
            continue

        evidence = (
            db.query(Evidence)
            .filter(Evidence.submission_id == submission.id, Evidence.skill_id == skill.id)
            .first()
        )
        if evidence is None:
            evidence = Evidence(
                student_id=submission.student_id,
                submission_id=submission.id,
                skill_id=skill.id,
                evidence_type="challenge_submission",
                title=f"{challenge.title}",
                summary=feedback[:400],
                artifact_url=artifact_url,
                score=overall_score,
                status=target_status,
                verified_at=now if target_status == "Verified" else None,
            )
            db.add(evidence)
        else:
            evidence.summary = feedback[:400]
            evidence.artifact_url = artifact_url
            evidence.score = overall_score
            # Do not downgrade a previously verified evidence unless revision requested
            if target_status == "Verified":
                evidence.status = "Verified"
                evidence.verified_at = now
            elif evidence.status != "Verified":
                evidence.status = target_status

        db.flush()

        # Recompute aggregate StudentSkill from ALL evidence for this student+skill
        all_evidence = (
            db.query(Evidence)
            .filter(
                Evidence.student_id == submission.student_id,
                Evidence.skill_id == skill.id,
            )
            .all()
        )
        scored = [e.score for e in all_evidence if e.score is not None]
        avg_score = round(sum(scored) / len(scored), 1) if scored else overall_score
        has_verified = any(e.status == "Verified" for e in all_evidence)
        has_demonstrated = any(e.status == "Demonstrated" for e in all_evidence)

        if has_verified:
            skill_status = "Verified"
        elif has_demonstrated:
            skill_status = "Demonstrated"
        else:
            skill_status = "Under Review"

        student_skill = (
            db.query(StudentSkill)
            .filter(
                StudentSkill.student_id == submission.student_id,
                StudentSkill.skill_id == skill.id,
            )
            .first()
        )
        if student_skill is None:
            student_skill = StudentSkill(
                student_id=submission.student_id,
                skill_id=skill.id,
                proficiency_score=avg_score,
                proficiency_level=score_to_level(avg_score),
                status=skill_status,
                evidence_count=len(all_evidence),
                last_evaluated_at=now,
                verified_at=now if skill_status == "Verified" else None,
                verified_by_id=evaluator_id if skill_status == "Verified" else None,
                mentor_note=feedback[:300] if evaluator_id else None,
            )
            db.add(student_skill)
        else:
            student_skill.proficiency_score = avg_score
            student_skill.proficiency_level = score_to_level(avg_score)
            student_skill.evidence_count = len(all_evidence)
            student_skill.last_evaluated_at = now
            student_skill.status = skill_status
            if skill_status == "Verified":
                student_skill.verified_at = now
                if evaluator_id:
                    student_skill.verified_by_id = evaluator_id
                student_skill.mentor_note = feedback[:300]


def run_preliminary_evaluation(db: Session, submission: Submission, actor_id: Optional[int] = None) -> Evaluation:
    """Execute weighted preliminary evaluation (AI if configured, else transparent rule engine)."""
    challenge = submission.challenge or db.query(Challenge).filter(Challenge.id == submission.challenge_id).first()
    criteria = get_criteria(db)
    result = analyze_submission(submission, challenge, criteria)

    evaluation = Evaluation(
        submission_id=submission.id,
        evaluator_id=None,
        evaluation_mode=result["evaluation_mode"],
        is_mentor_review=False,
        decision="Preliminary",
        overall_score=result["overall_score"],
        criterion_scores=result["criterion_scores"],
        strengths=result["strengths"],
        improvements=result["improvements"],
        feedback=result["feedback"],
        skills_demonstrated=result["skills_demonstrated"],
        confidence_note=result["confidence_note"],
    )
    db.add(evaluation)
    db.flush()

    for cs in result["criterion_scores"]:
        db.add(
            EvaluationCriterionScore(
                evaluation_id=evaluation.id,
                criterion_id=cs["criterion_id"],
                score=cs["score"],
                weighted_score=cs["weighted_score"],
                rationale=cs["rationale"],
            )
        )

    # IMPORTANT: Preliminary evaluation NEVER marks a submission Verified!
    submission.overall_score = result["overall_score"]
    submission.feedback_summary = result["feedback"]
    if submission.status != "Verified":
        submission.status = "Evaluated"

    skill_status = "Demonstrated" if result["overall_score"] >= 50 else "Under Review"
    _sync_evidence_and_skills(
        db=db,
        submission=submission,
        challenge=challenge,
        overall_score=result["overall_score"],
        feedback=result["feedback"],
        target_status=skill_status,
        evaluator_id=None,
    )

    log_activity(
        db=db,
        action="preliminary_evaluation_completed",
        entity_type="submission",
        entity_id=submission.id,
        user_id=actor_id or submission.student_id,
        details=(
            f"Preliminary ({result['evaluation_mode']}) evaluation scored "
            f"{result['overall_score']}/100 for '{challenge.title}'."
        ),
    )
    db.commit()
    db.refresh(evaluation)
    return evaluation


def apply_mentor_review(
    db: Session,
    submission: Submission,
    mentor: User,
    decision: str,
    criterion_inputs: List[Dict],
    feedback: str,
    strengths: List[str],
    improvements: List[str],
    verify_skills: bool = True,
) -> Evaluation:
    """Save a mentor's criterion-based evaluation and optionally verify linked skills."""
    challenge = submission.challenge or db.query(Challenge).filter(Challenge.id == submission.challenge_id).first()
    criteria = get_criteria(db)
    criteria_by_key = {c.key: c for c in criteria}
    input_by_key = {item["key"]: item for item in criterion_inputs}

    criterion_results = []
    overall_weighted = 0.0
    for c in sorted(criteria, key=lambda x: x.display_order):
        inp = input_by_key.get(c.key)
        score = float(inp["score"]) if inp is not None else 70.0
        score = round(max(0.0, min(100.0, score)), 1)
        rationale = (inp.get("rationale") if inp else None) or f"Mentor evaluated {c.name}."
        weighted = round(score * (c.weight / 100.0), 2)
        overall_weighted += weighted
        criterion_results.append(
            {
                "criterion_id": c.id,
                "key": c.key,
                "name": c.name,
                "weight": c.weight,
                "score": score,
                "weighted_score": weighted,
                "rationale": rationale,
            }
        )

    overall_score = round(overall_weighted, 1)
    is_verified = decision == "Approved" and verify_skills

    evaluation = Evaluation(
        submission_id=submission.id,
        evaluator_id=mentor.id,
        evaluation_mode="mentor_verified" if is_verified else "mentor_review",
        is_mentor_review=True,
        decision=decision,
        overall_score=overall_score,
        criterion_scores=criterion_results,
        strengths=strengths or ["Reviewed directly by a SkillProof AI mentor."],
        improvements=improvements,
        feedback=feedback,
        skills_demonstrated=[link.skill.name for link in challenge.skill_links if link.skill],
        confidence_note=(
            f"Mentor Review by {mentor.full_name}: Scores reflect human evaluation of submitted "
            f"artifacts and written reasoning. Decision: {decision}."
        ),
    )
    db.add(evaluation)
    db.flush()

    for cs in criterion_results:
        if cs["key"] in criteria_by_key:
            db.add(
                EvaluationCriterionScore(
                    evaluation_id=evaluation.id,
                    criterion_id=cs["criterion_id"],
                    score=cs["score"],
                    weighted_score=cs["weighted_score"],
                    rationale=cs["rationale"],
                )
            )

    submission.overall_score = overall_score
    submission.feedback_summary = feedback

    if decision == "Approved":
        submission.status = "Verified" if is_verified else "Evaluated"
        if is_verified:
            submission.verified_at = utcnow()
            submission.verified_by_id = mentor.id
        target_skill_status = "Verified" if is_verified else "Demonstrated"
    elif decision == "Revision Requested":
        submission.status = "Revision Requested"
        target_skill_status = "Under Review"
    elif decision == "Rejected":
        submission.status = "Evaluated"
        target_skill_status = "Under Review"
    else:
        submission.status = "Under Review"
        target_skill_status = "Under Review"

    _sync_evidence_and_skills(
        db=db,
        submission=submission,
        challenge=challenge,
        overall_score=overall_score,
        feedback=feedback,
        target_status=target_skill_status,
        evaluator_id=mentor.id if is_verified else None,
    )

    log_activity(
        db=db,
        action="mentor_review_completed",
        entity_type="submission",
        entity_id=submission.id,
        user_id=mentor.id,
        details=(
            f"Mentor {mentor.full_name} reviewed '{challenge.title}' "
            f"with decision '{decision}' ({overall_score}/100)."
        ),
    )
    db.commit()
    db.refresh(evaluation)
    return evaluation
