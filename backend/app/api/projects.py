"""Projects showcase & creation API endpoints.

Allows authenticated users to create, manage, and publish practical projects
linked to skills. Projects are never auto-verified on creation — explicit
mentor or admin review is required to set status to 'Verified'.
"""

from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.database.base import utcnow
from app.database.session import get_db
from app.models.models import Project, ProjectSkill, Skill, User
from app.schemas.schemas import ProjectCreate, ProjectReviewRequest, ProjectUpdate
from app.services.activity_service import log_activity

router = APIRouter(prefix="/projects", tags=["Projects"])


def _serialize_project(project: Project, current_user: User) -> dict:
    return {
        "id": project.id,
        "owner_id": project.owner_id,
        "owner_name": project.owner.full_name if project.owner else "Unknown",
        "owner_role": project.owner.role if project.owner else "student",
        "title": project.title,
        "description": project.description,
        "category": project.category,
        "tech_stack": project.tech_stack or [],
        "repo_url": project.repo_url,
        "demo_url": project.demo_url,
        "documentation_url": project.documentation_url,
        "status": project.status,
        "is_public": project.is_public,
        "mentor_feedback": project.mentor_feedback,
        "verified_at": project.verified_at.isoformat() if project.verified_at else None,
        "verified_by_name": project.verified_by.full_name if project.verified_by else None,
        "skills": [
            {
                "id": link.skill.id,
                "name": link.skill.name,
                "category": link.skill.category,
            }
            for link in project.skill_links
            if link.skill
        ],
        "can_edit": project.owner_id == current_user.id or current_user.role == "admin",
        "can_review": current_user.role in ("mentor", "admin") and project.status != "Draft",
        "created_at": project.created_at.isoformat() if project.created_at else None,
        "updated_at": project.updated_at.isoformat() if project.updated_at else None,
    }


def _sync_project_skills(db: Session, project: Project, skill_ids: List[int]) -> None:
    db.query(ProjectSkill).filter(ProjectSkill.project_id == project.id).delete()
    if not skill_ids:
        return
    unique_ids = list(dict.fromkeys(skill_ids))
    valid_skills = db.query(Skill).filter(Skill.id.in_(unique_ids)).all()
    for sk in valid_skills:
        db.add(ProjectSkill(project_id=project.id, skill_id=sk.id))


@router.get("")
def list_projects(
    scope: str = Query(default="all", pattern="^(mine|all)$"),
    category: Optional[str] = Query(default=None),
    project_status: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Project)

    if scope == "mine":
        query = query.filter(Project.owner_id == current_user.id)
    else:
        if current_user.role == "admin":
            pass
        elif current_user.role == "mentor":
            query = query.filter(
                or_(Project.owner_id == current_user.id, Project.status != "Draft")
            )
        else:
            query = query.filter(
                or_(
                    Project.owner_id == current_user.id,
                    (Project.is_public.is_(True)) & (Project.status != "Draft"),
                )
            )

    if category and category.lower() != "all":
        query = query.filter(Project.category == category)
    if project_status and project_status.lower() != "all":
        query = query.filter(Project.status == project_status)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            Project.title.ilike(pattern)
            | Project.description.ilike(pattern)
            | Project.category.ilike(pattern)
        )

    items = query.order_by(Project.updated_at.desc(), Project.id.desc()).all()
    categories = sorted(
        {c[0] for c in db.query(Project.category).distinct().all() if c[0]}
    )
    return {
        "items": [_serialize_project(p, current_user) for p in items],
        "categories": categories,
        "total": len(items),
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    initial_status = "Draft" if payload.save_as_draft else "Submitted"
    project = Project(
        owner_id=current_user.id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        category=payload.category.strip(),
        tech_stack=payload.tech_stack,
        repo_url=payload.repo_url,
        demo_url=payload.demo_url,
        documentation_url=payload.documentation_url,
        status=initial_status,
        is_public=payload.is_public,
    )
    db.add(project)
    db.flush()

    _sync_project_skills(db, project, payload.skill_ids)

    log_activity(
        db=db,
        user_id=current_user.id,
        action="project_created",
        entity_type="project",
        entity_id=project.id,
        details=f"Created project '{project.title}' ({initial_status}).",
    )
    db.commit()
    db.refresh(project)
    return _serialize_project(project, current_user)


@router.get("/{project_id}")
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    is_owner = project.owner_id == current_user.id
    if not is_owner and current_user.role != "admin":
        if project.status == "Draft":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
        if current_user.role == "student" and not project.is_public:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    return _serialize_project(project, current_user)


@router.put("/{project_id}")
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    if project.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the project owner or an admin can edit this project.",
        )

    if project.status == "Verified" and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verified projects are locked. Contact an admin to make changes.",
        )

    if payload.title is not None:
        project.title = payload.title.strip()
    if payload.description is not None:
        project.description = payload.description.strip()
    if payload.category is not None:
        project.category = payload.category.strip()
    if payload.tech_stack is not None:
        project.tech_stack = payload.tech_stack
    if "repo_url" in payload.model_fields_set:
        project.repo_url = payload.repo_url
    if "demo_url" in payload.model_fields_set:
        project.demo_url = payload.demo_url
    if "documentation_url" in payload.model_fields_set:
        project.documentation_url = payload.documentation_url
    if payload.is_public is not None:
        project.is_public = payload.is_public
    if payload.save_as_draft is not None:
        if payload.save_as_draft and project.status != "Verified":
            project.status = "Draft"
        elif not payload.save_as_draft and project.status in ("Draft", "Revision Requested"):
            project.status = "Submitted"
    if payload.skill_ids is not None:
        _sync_project_skills(db, project, payload.skill_ids)

    log_activity(
        db=db,
        user_id=current_user.id,
        action="project_updated",
        entity_type="project",
        entity_id=project.id,
        details=f"Updated project '{project.title}'.",
    )
    db.commit()
    db.refresh(project)
    return _serialize_project(project, current_user)


@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    if project.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the project owner or an admin can delete this project.",
        )

    title = project.title
    db.delete(project)
    log_activity(
        db=db,
        user_id=current_user.id,
        action="project_deleted",
        entity_type="project",
        entity_id=project_id,
        details=f"Deleted project '{title}'.",
    )
    db.commit()
    return {"message": "Project deleted.", "id": project_id}


@router.put("/{project_id}/review")
def review_project(
    project_id: int,
    payload: ProjectReviewRequest,
    db: Session = Depends(get_db),
    reviewer: User = Depends(require_roles("mentor", "admin")),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    if project.status == "Draft":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Draft projects cannot be reviewed until published.",
        )

    project.status = payload.status
    project.mentor_feedback = payload.mentor_feedback.strip()
    if payload.status == "Verified":
        project.verified_at = utcnow()
        project.verified_by_id = reviewer.id
    else:
        project.verified_at = None
        project.verified_by_id = None

    log_activity(
        db=db,
        user_id=reviewer.id,
        action="project_reviewed",
        entity_type="project",
        entity_id=project.id,
        details=f"Marked project '{project.title}' as {payload.status}.",
    )
    db.commit()
    db.refresh(project)
    return _serialize_project(project, reviewer)
