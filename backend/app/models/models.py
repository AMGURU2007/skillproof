"""SQLAlchemy ORM models for SkillProof AI.

Covers all 15+ required relational entities:
Users, StudentProfiles, MentorProfiles, Skills, Challenges, ChallengeSkills,
Submissions, Evaluations, EvaluationCriteria, EvaluationCriterionScores,
Evidence, StudentSkills, Opportunities, OpportunitySkills, OpportunityApplications,
Recommendations, TargetRoles, TargetRoleSkills, and ActivityLogs.
"""

from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, utcnow


class User(Base, TimestampMixin):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False, default="student", index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    student_profile: Mapped[Optional["StudentProfile"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    mentor_profile: Mapped[Optional["MentorProfile"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    submissions: Mapped[List["Submission"]] = relationship(
        back_populates="student", foreign_keys="Submission.student_id"
    )
    student_skills: Mapped[List["StudentSkill"]] = relationship(
        back_populates="student", foreign_keys="StudentSkill.student_id", cascade="all, delete-orphan"
    )
    evidence_items: Mapped[List["Evidence"]] = relationship(
        back_populates="student", foreign_keys="Evidence.student_id", cascade="all, delete-orphan"
    )
    recommendations: Mapped[List["Recommendation"]] = relationship(
        back_populates="student", cascade="all, delete-orphan"
    )
    activity_logs: Mapped[List["ActivityLog"]] = relationship(back_populates="user")


class StudentProfile(Base, TimestampMixin):
    __tablename__ = "student_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    headline: Mapped[Optional[str]] = mapped_column(String(200))
    bio: Mapped[Optional[str]] = mapped_column(Text)
    institution: Mapped[Optional[str]] = mapped_column(String(200))
    degree: Mapped[Optional[str]] = mapped_column(String(120))
    graduation_year: Mapped[Optional[int]] = mapped_column(Integer)
    location: Mapped[Optional[str]] = mapped_column(String(120))
    github_url: Mapped[Optional[str]] = mapped_column(String(300))
    portfolio_url: Mapped[Optional[str]] = mapped_column(String(300))
    linkedin_url: Mapped[Optional[str]] = mapped_column(String(300))
    target_role: Mapped[Optional[str]] = mapped_column(String(120), default="Junior Python Developer")
    areas_of_interest: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    profile_completion: Mapped[int] = mapped_column(Integer, default=20, nullable=False)

    user: Mapped["User"] = relationship(back_populates="student_profile")


class MentorProfile(Base, TimestampMixin):
    __tablename__ = "mentor_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    title: Mapped[Optional[str]] = mapped_column(String(150))
    organization: Mapped[Optional[str]] = mapped_column(String(150))
    bio: Mapped[Optional[str]] = mapped_column(Text)
    expertise_areas: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    years_experience: Mapped[Optional[int]] = mapped_column(Integer, default=0)

    user: Mapped["User"] = relationship(back_populates="mentor_profile")


class Skill(Base, TimestampMixin):
    __tablename__ = "skills"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    description: Mapped[Optional[str]] = mapped_column(Text)
    is_core: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    challenge_links: Mapped[List["ChallengeSkill"]] = relationship(
        back_populates="skill", cascade="all, delete-orphan"
    )
    student_skills: Mapped[List["StudentSkill"]] = relationship(
        back_populates="skill", cascade="all, delete-orphan"
    )
    opportunity_links: Mapped[List["OpportunitySkill"]] = relationship(
        back_populates="skill", cascade="all, delete-orphan"
    )


class Challenge(Base, TimestampMixin):
    __tablename__ = "challenges"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(220), unique=True, nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    difficulty: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    estimated_hours: Mapped[float] = mapped_column(Float, default=3.0, nullable=False)
    instructions: Mapped[str] = mapped_column(Text, nullable=False)
    expected_deliverable: Mapped[str] = mapped_column(Text, nullable=False)
    evaluation_rubric: Mapped[str] = mapped_column(Text, nullable=False)
    starter_tips: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    deadline: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_by_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))

    skill_links: Mapped[List["ChallengeSkill"]] = relationship(
        back_populates="challenge", cascade="all, delete-orphan"
    )
    submissions: Mapped[List["Submission"]] = relationship(
        back_populates="challenge", cascade="all, delete-orphan"
    )


class ChallengeSkill(Base):
    __tablename__ = "challenge_skills"
    __table_args__ = (UniqueConstraint("challenge_id", "skill_id", name="uq_challenge_skill"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    challenge_id: Mapped[int] = mapped_column(
        ForeignKey("challenges.id", ondelete="CASCADE"), nullable=False
    )
    skill_id: Mapped[int] = mapped_column(
        ForeignKey("skills.id", ondelete="CASCADE"), nullable=False
    )
    weight: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)

    challenge: Mapped["Challenge"] = relationship(back_populates="skill_links")
    skill: Mapped["Skill"] = relationship(back_populates="challenge_links")


class EvaluationCriterion(Base, TimestampMixin):
    __tablename__ = "evaluation_criteria"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    key: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    weight: Mapped[float] = mapped_column(Float, nullable=False)  # sum = 100
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class Submission(Base, TimestampMixin):
    __tablename__ = "submissions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    student_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    challenge_id: Mapped[int] = mapped_column(
        ForeignKey("challenges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[Optional[str]] = mapped_column(String(200))
    answer_text: Mapped[str] = mapped_column(Text, nullable=False)
    project_description: Mapped[Optional[str]] = mapped_column(Text)
    repo_url: Mapped[Optional[str]] = mapped_column(String(400))
    demo_url: Mapped[Optional[str]] = mapped_column(String(400))
    supporting_links: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    # Status: Draft | Submitted | Under Review | Evaluated | Revision Requested | Verified
    status: Mapped[str] = mapped_column(String(40), nullable=False, default="Submitted", index=True)
    overall_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    feedback_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    submitted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), default=utcnow)
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    verified_by_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))

    student: Mapped["User"] = relationship(
        back_populates="submissions", foreign_keys=[student_id]
    )
    verified_by: Mapped[Optional["User"]] = relationship(foreign_keys=[verified_by_id])
    challenge: Mapped["Challenge"] = relationship(back_populates="submissions")
    evaluations: Mapped[List["Evaluation"]] = relationship(
        back_populates="submission", cascade="all, delete-orphan", order_by="Evaluation.created_at.desc()"
    )
    evidence_items: Mapped[List["Evidence"]] = relationship(
        back_populates="submission", cascade="all, delete-orphan"
    )


class Evaluation(Base, TimestampMixin):
    __tablename__ = "evaluations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    submission_id: Mapped[int] = mapped_column(
        ForeignKey("submissions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    evaluator_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    # rule_based_preliminary | ai_assisted_preliminary | mentor_verified | mentor_review
    evaluation_mode: Mapped[str] = mapped_column(String(60), nullable=False)
    is_mentor_review: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    decision: Mapped[Optional[str]] = mapped_column(String(40))  # Approved | Revision Requested | Rejected | Preliminary
    overall_score: Mapped[float] = mapped_column(Float, nullable=False)
    criterion_scores: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    strengths: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    improvements: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    feedback: Mapped[str] = mapped_column(Text, nullable=False)
    skills_demonstrated: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    confidence_note: Mapped[str] = mapped_column(Text, nullable=False)

    submission: Mapped["Submission"] = relationship(back_populates="evaluations")
    evaluator: Mapped[Optional["User"]] = relationship(foreign_keys=[evaluator_id])
    criterion_entries: Mapped[List["EvaluationCriterionScore"]] = relationship(
        back_populates="evaluation", cascade="all, delete-orphan"
    )


class EvaluationCriterionScore(Base):
    __tablename__ = "evaluation_criterion_scores"
    __table_args__ = (
        UniqueConstraint("evaluation_id", "criterion_id", name="uq_eval_criterion"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    evaluation_id: Mapped[int] = mapped_column(
        ForeignKey("evaluations.id", ondelete="CASCADE"), nullable=False
    )
    criterion_id: Mapped[int] = mapped_column(
        ForeignKey("evaluation_criteria.id", ondelete="CASCADE"), nullable=False
    )
    score: Mapped[float] = mapped_column(Float, nullable=False)  # 0-100
    weighted_score: Mapped[float] = mapped_column(Float, nullable=False)
    rationale: Mapped[Optional[str]] = mapped_column(Text)

    evaluation: Mapped["Evaluation"] = relationship(back_populates="criterion_entries")
    criterion: Mapped["EvaluationCriterion"] = relationship()


class Evidence(Base, TimestampMixin):
    __tablename__ = "evidence"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    student_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    submission_id: Mapped[int] = mapped_column(
        ForeignKey("submissions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    skill_id: Mapped[int] = mapped_column(
        ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True
    )
    evidence_type: Mapped[str] = mapped_column(String(60), default="challenge_submission", nullable=False)
    title: Mapped[str] = mapped_column(String(220), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    artifact_url: Mapped[Optional[str]] = mapped_column(String(400))
    score: Mapped[Optional[float]] = mapped_column(Float)
    # Demonstrated | Under Review | Verified
    status: Mapped[str] = mapped_column(String(40), default="Under Review", nullable=False)
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))

    student: Mapped["User"] = relationship(back_populates="evidence_items", foreign_keys=[student_id])
    submission: Mapped["Submission"] = relationship(back_populates="evidence_items")
    skill: Mapped["Skill"] = relationship()


class StudentSkill(Base, TimestampMixin):
    __tablename__ = "student_skills"
    __table_args__ = (UniqueConstraint("student_id", "skill_id", name="uq_student_skill"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    student_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    skill_id: Mapped[int] = mapped_column(
        ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True
    )
    proficiency_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    proficiency_level: Mapped[str] = mapped_column(String(40), default="Beginner", nullable=False)
    # Demonstrated | Under Review | Verified
    status: Mapped[str] = mapped_column(String(40), default="Under Review", nullable=False, index=True)
    evidence_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_evaluated_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    verified_by_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    mentor_note: Mapped[Optional[str]] = mapped_column(Text)

    student: Mapped["User"] = relationship(
        back_populates="student_skills", foreign_keys=[student_id]
    )
    skill: Mapped["Skill"] = relationship(back_populates="student_skills")
    verified_by: Mapped[Optional["User"]] = relationship(foreign_keys=[verified_by_id])


class Opportunity(Base, TimestampMixin):
    __tablename__ = "opportunities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    organization: Mapped[str] = mapped_column(String(160), nullable=False)
    opportunity_type: Mapped[str] = mapped_column(String(60), nullable=False)  # Internship | Project | Apprenticeship
    location: Mapped[str] = mapped_column(String(120), default="Remote / Hybrid", nullable=False)
    stipend_or_reward: Mapped[Optional[str]] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text, nullable=False)
    eligibility: Mapped[str] = mapped_column(Text, nullable=False)
    application_url: Mapped[Optional[str]] = mapped_column(String(400))
    is_demo_listing: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    deadline: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))

    skill_links: Mapped[List["OpportunitySkill"]] = relationship(
        back_populates="opportunity", cascade="all, delete-orphan"
    )
    applications: Mapped[List["OpportunityApplication"]] = relationship(
        back_populates="opportunity", cascade="all, delete-orphan"
    )


class OpportunitySkill(Base):
    __tablename__ = "opportunity_skills"
    __table_args__ = (UniqueConstraint("opportunity_id", "skill_id", name="uq_opportunity_skill"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    opportunity_id: Mapped[int] = mapped_column(
        ForeignKey("opportunities.id", ondelete="CASCADE"), nullable=False
    )
    skill_id: Mapped[int] = mapped_column(
        ForeignKey("skills.id", ondelete="CASCADE"), nullable=False
    )
    required_level: Mapped[str] = mapped_column(String(40), default="Intermediate", nullable=False)
    is_mandatory: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    opportunity: Mapped["Opportunity"] = relationship(back_populates="skill_links")
    skill: Mapped["Skill"] = relationship(back_populates="opportunity_links")


class OpportunityApplication(Base, TimestampMixin):
    __tablename__ = "opportunity_applications"
    __table_args__ = (
        UniqueConstraint("opportunity_id", "student_id", name="uq_opp_application"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    opportunity_id: Mapped[int] = mapped_column(
        ForeignKey("opportunities.id", ondelete="CASCADE"), nullable=False
    )
    student_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    match_score_at_apply: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    status: Mapped[str] = mapped_column(String(40), default="Demo Interest Saved", nullable=False)
    note: Mapped[Optional[str]] = mapped_column(Text)

    opportunity: Mapped["Opportunity"] = relationship(back_populates="applications")
    student: Mapped["User"] = relationship()


class TargetRole(Base, TimestampMixin):
    __tablename__ = "target_roles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False)

    skill_links: Mapped[List["TargetRoleSkill"]] = relationship(
        back_populates="target_role", cascade="all, delete-orphan"
    )


class TargetRoleSkill(Base):
    __tablename__ = "target_role_skills"
    __table_args__ = (UniqueConstraint("target_role_id", "skill_id", name="uq_target_role_skill"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    target_role_id: Mapped[int] = mapped_column(
        ForeignKey("target_roles.id", ondelete="CASCADE"), nullable=False
    )
    skill_id: Mapped[int] = mapped_column(
        ForeignKey("skills.id", ondelete="CASCADE"), nullable=False
    )
    target_score: Mapped[float] = mapped_column(Float, default=70.0, nullable=False)
    priority: Mapped[str] = mapped_column(String(30), default="Required", nullable=False)

    target_role: Mapped["TargetRole"] = relationship(back_populates="skill_links")
    skill: Mapped["Skill"] = relationship()


class Recommendation(Base, TimestampMixin):
    __tablename__ = "recommendations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    student_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    rec_type: Mapped[str] = mapped_column(String(40), nullable=False)  # challenge | learning | opportunity
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    target_skill: Mapped[Optional[str]] = mapped_column(String(100))
    reference_id: Mapped[Optional[int]] = mapped_column(Integer)
    priority: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    is_dismissed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    student: Mapped["User"] = relationship(back_populates="recommendations")


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    action: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    entity_type: Mapped[str] = mapped_column(String(60), nullable=False)
    entity_id: Mapped[Optional[int]] = mapped_column(Integer)
    details: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False, index=True
    )

    user: Mapped[Optional["User"]] = relationship(back_populates="activity_logs")


class Project(Base, TimestampMixin):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    owner_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    tech_stack: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    repo_url: Mapped[Optional[str]] = mapped_column(String(500))
    demo_url: Mapped[Optional[str]] = mapped_column(String(500))
    documentation_url: Mapped[Optional[str]] = mapped_column(String(500))
    # Never auto-verified on creation: Draft | Submitted | Under Review | Revision Requested | Verified
    status: Mapped[str] = mapped_column(String(40), default="Submitted", nullable=False, index=True)
    is_public: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    mentor_feedback: Mapped[Optional[str]] = mapped_column(Text)
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    verified_by_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL")
    )

    owner: Mapped["User"] = relationship(foreign_keys=[owner_id])
    verified_by: Mapped[Optional["User"]] = relationship(foreign_keys=[verified_by_id])
    skill_links: Mapped[List["ProjectSkill"]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )


class ProjectSkill(Base):
    __tablename__ = "project_skills"
    __table_args__ = (UniqueConstraint("project_id", "skill_id", name="uq_project_skill"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    project_id: Mapped[int] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    skill_id: Mapped[int] = mapped_column(
        ForeignKey("skills.id", ondelete="CASCADE"), nullable=False
    )

    project: Mapped["Project"] = relationship(back_populates="skill_links")
    skill: Mapped["Skill"] = relationship()
