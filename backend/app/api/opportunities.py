"""Opportunities & transparent competency matching endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_optional_user, require_roles
from app.database.session import get_db
from app.models.models import Opportunity, OpportunityApplication, OpportunitySkill, Skill, User
from app.schemas.schemas import OpportunityApplyRequest, OpportunityCreate
from app.services.activity_service import log_activity
from app.services.opportunity_service import get_matched_opportunities

router = APIRouter(prefix="/opportunities", tags=["Opportunities"])


@router.get("")
def list_opportunities(
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
):
    if user and user.role == "student":
        items = get_matched_opportunities(db, user.id, include_inactive=False)
        return {"items": items, "total": len(items), "personalized": True}

    include_inactive = bool(user and user.role == "admin")
    query = db.query(Opportunity)
    if not include_inactive:
        query = query.filter(Opportunity.is_active.is_(True))
    opps = query.order_by(Opportunity.created_at.desc()).all()
    items = [
        {
            "id": o.id,
            "title": o.title,
            "organization": o.organization,
            "opportunity_type": o.opportunity_type,
            "location": o.location,
            "stipend_or_reward": o.stipend_or_reward,
            "description": o.description,
            "eligibility": o.eligibility,
            "application_url": o.application_url,
            "is_demo_listing": o.is_demo_listing,
            "is_active": o.is_active,
            "deadline": o.deadline.isoformat() if o.deadline else None,
            "required_skills": [
                {
                    "skill_id": l.skill.id,
                    "name": l.skill.name,
                    "required_level": l.required_level,
                    "is_mandatory": l.is_mandatory,
                }
                for l in o.skill_links
            ],
            "match_score": None,
        }
        for o in opps
    ]
    return {"items": items, "total": len(items), "personalized": False}


@router.get("/recommendations")
def recommend_opportunities(
    student: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    items = get_matched_opportunities(db, student.id, include_inactive=False)
    return {
        "items": items,
        "total": len(items),
        "scoring_explanation": (
            "Match Score is transparently calculated from your skill statuses against required "
            "competencies: Verified = 100%, Demonstrated (preliminary) = 85%, Under Review = 45%, "
            "Missing = 0%. Mandatory skills carry 1.5x weight. Match scores do not guarantee selection."
        ),
    }


@router.post("/{opportunity_id}/apply", status_code=status.HTTP_201_CREATED)
def save_opportunity_interest(
    opportunity_id: int,
    payload: OpportunityApplyRequest,
    student: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    opp = db.query(Opportunity).filter(Opportunity.id == opportunity_id, Opportunity.is_active.is_(True)).first()
    if not opp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found.")

    existing = (
        db.query(OpportunityApplication)
        .filter(
            OpportunityApplication.opportunity_id == opp.id,
            OpportunityApplication.student_id == student.id,
        )
        .first()
    )
    if existing:
        return {
            "id": existing.id,
            "opportunity_id": opp.id,
            "status": existing.status,
            "message": "Your demo interest is already saved for this opportunity.",
        }

    matched = get_matched_opportunities(db, student.id)
    match_score = next((m["match_score"] for m in matched if m["id"] == opp.id), 0.0)

    app = OpportunityApplication(
        opportunity_id=opp.id,
        student_id=student.id,
        match_score_at_apply=match_score,
        status="Demo Interest Saved",
        note=payload.note,
    )
    db.add(app)
    log_activity(
        db=db,
        action="opportunity_interest_saved",
        entity_type="opportunity",
        entity_id=opp.id,
        user_id=student.id,
        details=f"{student.full_name} saved demo interest in '{opp.title}' ({match_score}% match).",
    )
    db.commit()
    db.refresh(app)
    return {
        "id": app.id,
        "opportunity_id": opp.id,
        "match_score_at_apply": match_score,
        "status": app.status,
        "message": "Demo application interest saved! (No external application was sent.)",
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_opportunity(
    payload: OpportunityCreate,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    opp = Opportunity(
        title=payload.title.strip(),
        organization=payload.organization.strip(),
        opportunity_type=payload.opportunity_type,
        location=payload.location.strip(),
        stipend_or_reward=payload.stipend_or_reward,
        description=payload.description.strip(),
        eligibility=payload.eligibility.strip(),
        application_url=payload.application_url,
        is_demo_listing=payload.is_demo_listing,
        is_active=payload.is_active,
        deadline=payload.deadline,
    )
    db.add(opp)
    db.flush()
    if payload.skill_ids:
        skills = db.query(Skill).filter(Skill.id.in_(payload.skill_ids)).all()
        for sk in skills:
            db.add(OpportunitySkill(opportunity_id=opp.id, skill_id=sk.id, required_level="Intermediate", is_mandatory=True))

    log_activity(
        db=db,
        action="opportunity_created",
        entity_type="opportunity",
        entity_id=opp.id,
        user_id=admin.id,
        details=f"Admin created opportunity '{opp.title}' at {opp.organization}.",
    )
    db.commit()
    db.refresh(opp)
    return {"id": opp.id, "title": opp.title, "organization": opp.organization}


@router.delete("/{opportunity_id}")
def delete_opportunity(
    opportunity_id: int,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    opp = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    if not opp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found.")
    title = opp.title
    db.delete(opp)
    log_activity(
        db=db,
        action="opportunity_deleted",
        entity_type="opportunity",
        entity_id=opportunity_id,
        user_id=admin.id,
        details=f"Admin deleted opportunity '{title}'.",
    )
    db.commit()
    return {"message": f"Opportunity '{title}' deleted."}
