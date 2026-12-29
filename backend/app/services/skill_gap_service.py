"""Explainable Skill-Gap Analyzer service."""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.models.models import (
    Challenge,
    StudentProfile,
    StudentSkill,
    TargetRole,
)

# Curated, explainable learning actions per skill category
LEARNING_ACTIVITIES: Dict[str, str] = {
    "Python": "Build a small CLI or FastAPI mini-project using type hints, error handling, and unit tests.",
    "Object-Oriented Programming": "Refactor a procedural script into cohesive classes with clear responsibilities and docstrings.",
    "SQL": "Practice JOINs, aggregations, indexing, and foreign-key schema design on a normalized relational dataset.",
    "API Development": "Design a REST API with Pydantic validation, proper HTTP status codes, and OpenAPI docs.",
    "Problem-Solving": "Write a short problem breakdown noting constraints, trade-offs, and edge cases before coding.",
    "HTML": "Structure a semantic, accessible multi-section page using proper landmarks, labels, and forms.",
    "CSS": "Implement responsive Grid/Flexbox layouts with mobile breakpoints and accessible color contrast.",
    "JavaScript": "Build interactive DOM state management with async fetch calls, validation, and error states.",
    "React": "Create reusable components with clean props, state lifting, hooks, and loading/error states.",
    "Data Structures": "Compare time/space complexity of hash maps, stacks, queues, trees, and sorting strategies.",
    "Machine Learning": "Train a baseline model, perform train/validation splits, and report precision/recall/F1 clearly.",
    "Data Analysis": "Clean missing values, compute grouped aggregations, and summarize 3 actionable insights with charts.",
    "UI/UX Design": "Sketch user flows, design empty/error states, and audit keyboard & screen-reader usability.",
}


def analyze_skill_gaps(
    db: Session,
    student_id: int,
    target_role_name: Optional[str] = None,
) -> Dict[str, Any]:
    """Compare student's demonstrated/verified skills against a target role."""
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == student_id).first()
    role_name = target_role_name or (profile.target_role if profile else None) or "Junior Python Developer"

    role = db.query(TargetRole).filter(TargetRole.name == role_name).first()
    if role is None:
        role = db.query(TargetRole).order_by(TargetRole.id.asc()).first()

    if role is None:
        return {
            "target_role": role_name,
            "description": "No target role benchmark configured yet.",
            "readiness_score": 0.0,
            "demonstrated_skills": [],
            "needs_evidence": [],
            "suggested_challenges": [],
            "learning_recommendations": [],
            "disclaimer": (
                "Skill-gap analysis is an explainable readiness indicator based on current platform "
                "evidence — it is not a hiring guarantee."
            ),
        }

    student_skills = (
        db.query(StudentSkill).filter(StudentSkill.student_id == student_id).all()
    )
    by_skill_id = {ss.skill_id: ss for ss in student_skills}
    all_challenges = db.query(Challenge).filter(Challenge.is_active.is_(True)).all()

    demonstrated: List[Dict[str, Any]] = []
    needs_evidence: List[Dict[str, Any]] = []
    missing_skill_ids = set()
    readiness_parts = []

    for link in role.skill_links:
        skill = link.skill
        ss = by_skill_id.get(skill.id)
        current_score = round(ss.proficiency_score, 1) if ss else 0.0
        status = ss.status if ss else "Missing"
        evidence_count = ss.evidence_count if ss else 0
        met = ss is not None and current_score >= (link.target_score * 0.75) and status in ("Demonstrated", "Verified")

        ratio = min(1.0, current_score / max(1.0, link.target_score))
        # Give full readiness weight if verified, slight discount if preliminary demonstrated
        if status == "Verified":
            readiness_parts.append(ratio)
        elif status == "Demonstrated":
            readiness_parts.append(ratio * 0.9)
        elif status == "Under Review":
            readiness_parts.append(ratio * 0.5)
        else:
            readiness_parts.append(0.0)

        # Find best matching challenge for this specific skill (1-click "Prove Missing Skill")
        direct_challenge = next(
            (ch for ch in all_challenges if any(l.skill_id == skill.id for l in ch.skill_links)),
            None,
        )

        item = {
            "skill_id": skill.id,
            "skill_name": skill.name,
            "category": skill.category,
            "priority": link.priority,
            "target_score": link.target_score,
            "current_score": current_score,
            "gap": round(max(0.0, link.target_score - current_score), 1),
            "status": status,
            "evidence_count": evidence_count,
            "suggested_challenge_id": direct_challenge.id if direct_challenge else None,
            "suggested_challenge_title": direct_challenge.title if direct_challenge else None,
            "learning_tip": LEARNING_ACTIVITIES.get(
                skill.name,
                f"Complete a practical {skill.category} challenge and document your implementation decisions.",
            ),
        }

        if met:
            demonstrated.append(item)
        else:
            needs_evidence.append(item)
            missing_skill_ids.add(skill.id)

    readiness_score = round((sum(readiness_parts) / len(readiness_parts)) * 100.0, 1) if readiness_parts else 0.0

    # Suggest practical challenges that directly close missing skills
    suggested_challenges = []
    for ch in all_challenges:
        ch_skill_ids = {l.skill_id for l in ch.skill_links}
        covered = ch_skill_ids & missing_skill_ids
        if covered:
            covered_names = [l.skill.name for l in ch.skill_links if l.skill_id in covered]
            suggested_challenges.append(
                {
                    "id": ch.id,
                    "title": ch.title,
                    "category": ch.category,
                    "difficulty": ch.difficulty,
                    "estimated_hours": ch.estimated_hours,
                    "closes_skills": covered_names,
                    "match_count": len(covered),
                }
            )
    suggested_challenges.sort(key=lambda x: (-x["match_count"], x["difficulty"]))

    learning_recommendations = [
        {
            "skill_name": item["skill_name"],
            "priority": item["priority"],
            "status": item["status"],
            "action": item["learning_tip"],
            "reason": (
                f"No verified/demonstrated evidence yet for {item['skill_name']}."
                if item["evidence_count"] == 0
                else f"Current score {item['current_score']}/{item['target_score']} ({item['status']})."
            ),
        }
        for item in needs_evidence
    ]

    return {
        "target_role_id": role.id,
        "target_role": role.name,
        "description": role.description,
        "category": role.category,
        "readiness_score": readiness_score,
        "total_required": len(role.skill_links),
        "demonstrated_count": len(demonstrated),
        "verified_count": sum(1 for d in demonstrated if d["status"] == "Verified"),
        "demonstrated_skills": demonstrated,
        "needs_evidence": needs_evidence,
        "suggested_challenges": suggested_challenges[:5],
        "learning_recommendations": learning_recommendations,
        "disclaimer": (
            "This explainable skill-gap breakdown compares your recorded challenge evidence "
            "against curated target-role benchmarks. It guides next learning steps and does not "
            "guarantee career or hiring outcomes."
        ),
    }
