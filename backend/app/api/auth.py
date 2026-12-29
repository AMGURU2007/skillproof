"""Authentication API endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.rate_limit import rate_limit_auth
from app.core.security import create_access_token, hash_password, verify_password
from app.database.session import get_db
from app.models.models import MentorProfile, StudentProfile, User
from app.schemas.schemas import LoginRequest, RegisterRequest, TokenResponse, UserSummary
from app.services.activity_service import log_activity

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit_auth),
):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    user = User(
        email=payload.email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role=payload.role,
        is_active=True,
        is_demo=False,
    )
    db.add(user)
    db.flush()

    if user.role == "student":
        db.add(
            StudentProfile(
                user_id=user.id,
                institution=payload.institution,
                target_role=payload.target_role or "Junior Python Developer",
                areas_of_interest=[],
                profile_completion=35 if payload.institution else 25,
            )
        )
    elif user.role == "mentor":
        db.add(
            MentorProfile(
                user_id=user.id,
                organization=payload.institution or "Independent Mentor",
                title="Skill Evaluator",
                expertise_areas=[],
            )
        )

    log_activity(
        db=db,
        action="user_registered",
        entity_type="user",
        entity_id=user.id,
        user_id=user.id,
        details=f"New {user.role} registered: {user.full_name} ({user.email}).",
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=token, user=UserSummary.model_validate(user))


@router.post("/login", response_model=TokenResponse)
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit_auth),
):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Contact an administrator.",
        )

    token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=token, user=UserSummary.model_validate(user))


@router.get("/me", response_model=UserSummary)
def get_me(current_user: User = Depends(get_current_user)):
    return UserSummary.model_validate(current_user)
