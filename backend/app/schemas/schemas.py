"""Pydantic v2 request and response schemas for SkillProof AI."""

from __future__ import annotations

from datetime import datetime
from typing import Any, List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.security import validate_safe_url


# ── Auth & Users ──────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    role: str = Field(default="student", description="student or mentor (admin cannot self-register)")
    institution: Optional[str] = Field(default=None, max_length=200)
    target_role: Optional[str] = Field(default="Junior Python Developer", max_length=120)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Please provide a valid email address.")
        return cleaned

    @field_validator("role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        role = v.strip().lower()
        if role not in ("student", "mentor"):
            raise ValueError("Self-registration is limited to 'student' or 'mentor' accounts.")
        return role


class LoginRequest(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    role: str
    is_active: bool
    is_demo: bool
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserSummary


class StudentProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    headline: Optional[str] = Field(default=None, max_length=200)
    bio: Optional[str] = Field(default=None, max_length=2000)
    institution: Optional[str] = Field(default=None, max_length=200)
    degree: Optional[str] = Field(default=None, max_length=120)
    graduation_year: Optional[int] = Field(default=None, ge=2000, le=2040)
    location: Optional[str] = Field(default=None, max_length=120)
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    target_role: Optional[str] = Field(default=None, max_length=120)
    areas_of_interest: Optional[List[str]] = None

    @field_validator("github_url", "portfolio_url", "linkedin_url")
    @classmethod
    def check_urls(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_url(v)


class StudentProfileOut(BaseModel):
    user_id: int
    full_name: str
    email: str
    headline: Optional[str] = None
    bio: Optional[str] = None
    institution: Optional[str] = None
    degree: Optional[str] = None
    graduation_year: Optional[int] = None
    location: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    target_role: Optional[str] = None
    areas_of_interest: List[str] = []
    profile_completion: int = 0
    is_demo: bool = False


# ── Skills ────────────────────────────────────────────────────────────────────

class SkillOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    category: str
    description: Optional[str] = None
    is_core: bool = True


class SkillCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    category: str = Field(..., min_length=2, max_length=80)
    description: Optional[str] = Field(default=None, max_length=500)
    is_core: bool = True


# ── Challenges ────────────────────────────────────────────────────────────────

class ChallengeCreate(BaseModel):
    title: str = Field(..., min_length=4, max_length=200)
    description: str = Field(..., min_length=15)
    category: str = Field(..., min_length=2, max_length=80)
    difficulty: str = Field(..., pattern="^(Beginner|Intermediate|Advanced)$")
    estimated_hours: float = Field(default=3.0, ge=0.5, le=100.0)
    instructions: str = Field(..., min_length=20)
    expected_deliverable: str = Field(..., min_length=10)
    evaluation_rubric: str = Field(..., min_length=10)
    starter_tips: List[str] = Field(default_factory=list)
    skill_ids: List[int] = Field(default_factory=list)
    deadline: Optional[datetime] = None
    is_active: bool = True


class ChallengeUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=4, max_length=200)
    description: Optional[str] = None
    category: Optional[str] = None
    difficulty: Optional[str] = Field(default=None, pattern="^(Beginner|Intermediate|Advanced)$")
    estimated_hours: Optional[float] = Field(default=None, ge=0.5, le=100.0)
    instructions: Optional[str] = None
    expected_deliverable: Optional[str] = None
    evaluation_rubric: Optional[str] = None
    starter_tips: Optional[List[str]] = None
    skill_ids: Optional[List[int]] = None
    deadline: Optional[datetime] = None
    is_active: Optional[bool] = None


# ── Submissions ───────────────────────────────────────────────────────────────

class SubmissionCreate(BaseModel):
    challenge_id: int
    title: Optional[str] = Field(default=None, max_length=200)
    answer_text: str = Field(..., min_length=20, max_length=20000)
    project_description: Optional[str] = Field(default=None, max_length=5000)
    repo_url: Optional[str] = None
    demo_url: Optional[str] = None
    supporting_links: List[str] = Field(default_factory=list)
    save_as_draft: bool = False
    run_preliminary_evaluation: bool = True

    @field_validator("repo_url", "demo_url")
    @classmethod
    def check_url(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_url(v)

    @field_validator("supporting_links")
    @classmethod
    def check_links(cls, links: List[str]) -> List[str]:
        cleaned = []
        for link in links:
            safe = validate_safe_url(link)
            if safe:
                cleaned.append(safe)
        return cleaned[:10]


class SubmissionUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    answer_text: Optional[str] = Field(default=None, min_length=20, max_length=20000)
    project_description: Optional[str] = Field(default=None, max_length=5000)
    repo_url: Optional[str] = None
    demo_url: Optional[str] = None
    supporting_links: Optional[List[str]] = None
    submit_now: bool = True

    @field_validator("repo_url", "demo_url")
    @classmethod
    def check_url(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_url(v)

    @field_validator("supporting_links")
    @classmethod
    def check_links(cls, links: Optional[List[str]]) -> Optional[List[str]]:
        if links is None:
            return None
        cleaned = []
        for link in links:
            safe = validate_safe_url(link)
            if safe:
                cleaned.append(safe)
        return cleaned[:10]


# ── Evaluations ───────────────────────────────────────────────────────────────

class TriggerEvaluationRequest(BaseModel):
    submission_id: int


class CriterionScoreInput(BaseModel):
    key: str
    score: float = Field(..., ge=0.0, le=100.0)
    rationale: Optional[str] = Field(default=None, max_length=1000)


class MentorReviewRequest(BaseModel):
    decision: str = Field(..., pattern="^(Approved|Revision Requested|Rejected|Under Review)$")
    criterion_scores: List[CriterionScoreInput]
    feedback: str = Field(..., min_length=10, max_length=5000)
    strengths: List[str] = Field(default_factory=list)
    improvements: List[str] = Field(default_factory=list)
    verify_skills: bool = True


# ── Opportunities ─────────────────────────────────────────────────────────────

class OpportunityCreate(BaseModel):
    title: str = Field(..., min_length=4, max_length=200)
    organization: str = Field(..., min_length=2, max_length=160)
    opportunity_type: str = Field(..., pattern="^(Internship|Project|Apprenticeship)$")
    location: str = Field(default="Remote / Hybrid", max_length=120)
    stipend_or_reward: Optional[str] = Field(default=None, max_length=120)
    description: str = Field(..., min_length=15)
    eligibility: str = Field(..., min_length=5)
    application_url: Optional[str] = None
    is_demo_listing: bool = True
    is_active: bool = True
    skill_ids: List[int] = Field(default_factory=list)
    deadline: Optional[datetime] = None

    @field_validator("application_url")
    @classmethod
    def check_url(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_url(v)


class OpportunityApplyRequest(BaseModel):
    note: Optional[str] = Field(default=None, max_length=1000)


class AdminUserUpdate(BaseModel):
    is_active: Optional[bool] = None
    role: Optional[str] = Field(default=None, pattern="^(student|mentor|admin)$")


# ── Projects ──────────────────────────────────────────────────────────────────

class ProjectCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=15, max_length=5000)
    category: str = Field(..., min_length=2, max_length=80)
    tech_stack: List[str] = Field(default_factory=list)
    repo_url: Optional[str] = None
    demo_url: Optional[str] = None
    documentation_url: Optional[str] = None
    skill_ids: List[int] = Field(default_factory=list)
    is_public: bool = True
    save_as_draft: bool = False

    @field_validator("repo_url", "demo_url", "documentation_url")
    @classmethod
    def check_urls(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_url(v)

    @field_validator("tech_stack")
    @classmethod
    def normalize_tech_stack(cls, items: List[str]) -> List[str]:
        cleaned: List[str] = []
        seen: set[str] = set()
        for item in items:
            tag = item.strip()
            if tag and tag.lower() not in seen:
                seen.add(tag.lower())
                cleaned.append(tag[:40])
        return cleaned[:20]


class ProjectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    description: Optional[str] = Field(default=None, min_length=15, max_length=5000)
    category: Optional[str] = Field(default=None, min_length=2, max_length=80)
    tech_stack: Optional[List[str]] = None
    repo_url: Optional[str] = None
    demo_url: Optional[str] = None
    documentation_url: Optional[str] = None
    skill_ids: Optional[List[int]] = None
    is_public: Optional[bool] = None
    save_as_draft: Optional[bool] = None

    @field_validator("repo_url", "demo_url", "documentation_url")
    @classmethod
    def check_urls(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_url(v)

    @field_validator("tech_stack")
    @classmethod
    def normalize_tech_stack(cls, items: Optional[List[str]]) -> Optional[List[str]]:
        if items is None:
            return None
        cleaned: List[str] = []
        seen: set[str] = set()
        for item in items:
            tag = item.strip()
            if tag and tag.lower() not in seen:
                seen.add(tag.lower())
                cleaned.append(tag[:40])
        return cleaned[:20]


class ProjectReviewRequest(BaseModel):
    status: str = Field(..., pattern="^(Under Review|Revision Requested|Verified)$")
    mentor_feedback: str = Field(..., min_length=5, max_length=3000)
