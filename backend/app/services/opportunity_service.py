"""Transparent Opportunity Matching service."""

from __future__ import annotations

from typing import Any, Dict, List

from sqlalchemy.orm import Session

from app.models.models import Challenge, Opportunity, OpportunityApplication, StudentSkill


def serialize_opportunity_with_match(
    opp: Opportunity,
    student_skills_map: Dict[int, StudentSkill],
    applied_ids: Dict[int, OpportunityApplication],
    challenge_by_skill: Dict[int, Challenge] | None = None,
) -> Dict[str, Any]:
    challenge_by_skill = challenge_by_skill or {}
    matched_skills: List[Dict[str, Any]] = []
    partial_skills: List[Dict[str, Any]] = []
    missing_skills: List[Dict[str, Any]] = []

    total_weight = 0.0
    earned_weight = 0.0

    for link in opp.skill_links:
        skill = link.skill
        weight = 1.5 if link.is_mandatory else 1.0
        total_weight += weight
        ss = student_skills_map.get(skill.id)
        bridge_ch = challenge_by_skill.get(skill.id)

        if ss and ss.status == "Verified":
            earned_weight += weight * 1.0
            matched_skills.append(
                {
                    "skill_id": skill.id,
                    "name": skill.name,
                    "status": ss.status,
                    "score": ss.proficiency_score,
                    "required_level": link.required_level,
                    "mandatory": link.is_mandatory,
                }
            )
        elif ss and ss.status == "Demonstrated":
            earned_weight += weight * 0.85
            matched_skills.append(
                {
                    "skill_id": skill.id,
                    "name": skill.name,
                    "status": ss.status,
                    "score": ss.proficiency_score,
                    "required_level": link.required_level,
                    "mandatory": link.is_mandatory,
                }
            )
        elif ss and ss.status == "Under Review":
            earned_weight += weight * 0.45
            partial_skills.append(
                {
                    "skill_id": skill.id,
                    "name": skill.name,
                    "status": ss.status,
                    "score": ss.proficiency_score,
                    "required_level": link.required_level,
                    "mandatory": link.is_mandatory,
                    "suggested_challenge_id": bridge_ch.id if bridge_ch else None,
                    "suggested_challenge_title": bridge_ch.title if bridge_ch else None,
                }
            )
        else:
            missing_skills.append(
                {
                    "skill_id": skill.id,
                    "name": skill.name,
                    "status": "Missing",
                    "score": 0.0,
                    "required_level": link.required_level,
                    "mandatory": link.is_mandatory,
                    "suggested_challenge_id": bridge_ch.id if bridge_ch else None,
                    "suggested_challenge_title": bridge_ch.title if bridge_ch else None,
                }
            )

    match_score = round((earned_weight / total_weight) * 100.0, 1) if total_weight > 0 else 0.0
    app = applied_ids.get(opp.id)

    return {
        "id": opp.id,
        "title": opp.title,
        "organization": opp.organization,
        "opportunity_type": opp.opportunity_type,
        "location": opp.location,
        "stipend_or_reward": opp.stipend_or_reward,
        "description": opp.description,
        "eligibility": opp.eligibility,
        "application_url": opp.application_url,
        "is_demo_listing": opp.is_demo_listing,
        "is_active": opp.is_active,
        "deadline": opp.deadline.isoformat() if opp.deadline else None,
        "match_score": match_score,
        "match_explanation": (
            f"Matched {len(matched_skills)} of {len(opp.skill_links)} required competencies "
            f"(Verified weight: 100%, Demonstrated: 85%, Under Review: 45%, Missing: 0%)."
        ),
        "matched_skills": matched_skills,
        "partial_skills": partial_skills,
        "missing_skills": missing_skills,
        "required_skills": [
            {
                "skill_id": l.skill.id,
                "name": l.skill.name,
                "required_level": l.required_level,
                "is_mandatory": l.is_mandatory,
            }
            for l in opp.skill_links
        ],
        "has_applied": app is not None,
        "application_status": app.status if app else None,
    }


def get_matched_opportunities(
    db: Session,
    student_id: int,
    include_inactive: bool = False,
) -> List[Dict[str, Any]]:
    query = db.query(Opportunity)
    if not include_inactive:
        query = query.filter(Opportunity.is_active.is_(True))
    opps = query.order_by(Opportunity.created_at.desc()).all()

    student_skills = (
        db.query(StudentSkill).filter(StudentSkill.student_id == student_id).all()
    )
    ss_map = {ss.skill_id: ss for ss in student_skills}

    apps = (
        db.query(OpportunityApplication)
        .filter(OpportunityApplication.student_id == student_id)
        .all()
    )
    app_map = {a.opportunity_id: a for a in apps}

    active_challenges = db.query(Challenge).filter(Challenge.is_active.is_(True)).all()
    challenge_by_skill: Dict[int, Challenge] = {}
    for ch in active_challenges:
        for l in ch.skill_links:
            challenge_by_skill.setdefault(l.skill_id, ch)

    results = [serialize_opportunity_with_match(o, ss_map, app_map, challenge_by_skill) for o in opps]
    results.sort(key=lambda x: (-x["match_score"], x["title"]))
    return results
