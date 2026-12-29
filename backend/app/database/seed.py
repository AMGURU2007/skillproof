"""Idempotent demo seed script for SkillProof AI.

Seeds clearly labelled demo accounts, evaluation criteria (weights sum to 100),
skills, practical challenges, target roles, opportunities, sample submissions,
evaluations, and evidence so the full end-to-end workflow is immediately demonstrable.
"""

from __future__ import annotations

from datetime import timedelta

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.database.base import utcnow
from app.models.models import (
    Challenge,
    ChallengeSkill,
    Evaluation,
    EvaluationCriterion,
    EvaluationCriterionScore,
    Evidence,
    MentorProfile,
    Opportunity,
    OpportunitySkill,
    Skill,
    StudentProfile,
    StudentSkill,
    Submission,
    TargetRole,
    TargetRoleSkill,
    User,
)
from app.services.activity_service import log_activity
from app.services.evaluation_service import score_to_level

DEMO_PASSWORD = "DemoPassword123!"


def _slugify(text: str) -> str:
    return (
        text.lower()
        .replace("/", "-")
        .replace("&", "and")
        .replace(" ", "-")
        .replace("--", "-")
        .strip("-")
    )


def seed_database(db: Session) -> None:
    """Populate database with demo records if not already seeded."""
    # Always ensure evaluation criteria exist
    if db.query(EvaluationCriterion).count() == 0:
        criteria_data = [
            ("technical_correctness", "Technical Correctness", "Accuracy of logic, architecture, syntax, and domain concepts.", 30.0, 1),
            ("problem_solving", "Problem-Solving Ability", "Structured breakdown, handling edge cases, and trade-off reasoning.", 25.0, 2),
            ("implementation_quality", "Implementation Quality", "Code organization, readability, documentation, and inspectable artifacts.", 20.0, 3),
            ("creativity_innovation", "Creativity & Innovation", "Thoughtful extensions, clean UX touches, or novel approaches.", 10.0, 4),
            ("completeness", "Completeness", "Coverage of stated instructions, deliverables, and testing notes.", 10.0, 5),
            ("practical_applicability", "Practical Applicability", "Real-world usefulness, usability, and readiness for deployment.", 5.0, 6),
        ]
        for key, name, desc, weight, order in criteria_data:
            db.add(EvaluationCriterion(key=key, name=name, description=desc, weight=weight, display_order=order))
        db.commit()

    # Check if demo users already exist
    if db.query(User).count() > 0:
        return

    pw_hash = hash_password(DEMO_PASSWORD)
    now = utcnow()

    # ── 1. Users ──────────────────────────────────────────────────────────────
    admin = User(
        email="admin@skillproof.demo",
        full_name="SkillProof Admin",
        password_hash=pw_hash,
        role="admin",
        is_demo=True,
    )
    mentor = User(
        email="mentor@skillproof.demo",
        full_name="Dr. Karthik Menon",
        password_hash=pw_hash,
        role="mentor",
        is_demo=True,
    )
    student1 = User(
        email="student@skillproof.demo",
        full_name="Aarav Sharma",
        password_hash=pw_hash,
        role="student",
        is_demo=True,
    )
    student2 = User(
        email="priya@skillproof.demo",
        full_name="Priya Nair",
        password_hash=pw_hash,
        role="student",
        is_demo=True,
    )
    db.add_all([admin, mentor, student1, student2])
    db.flush()

    db.add(
        MentorProfile(
            user_id=mentor.id,
            title="Senior Software Architect & Faculty Mentor",
            organization="SkillProof Verification Panel",
            bio="Reviews student project submissions across Python, Full-Stack Web, API design, and SQL with rubric-based feedback.",
            expertise_areas=["Python", "API Development", "Web Development", "SQL", "System Design"],
            years_experience=11,
        )
    )
    db.add(
        StudentProfile(
            user_id=student1.id,
            headline="3rd-Year CS Student | Building Practical Python & Web Apps",
            bio="Passionate about turning classroom fundamentals into working tools. Built task managers, REST APIs, and student productivity utilities.",
            institution="KG College of Arts and Science (Demo Profile)",
            degree="B.Sc. Computer Science",
            graduation_year=2027,
            location="Coimbatore, India",
            github_url="https://github.com/aarav-demo-quantum",
            portfolio_url="https://aarav-demo.example.com",
            linkedin_url="https://linkedin.com/in/aarav-demo",
            target_role="Junior Python Developer",
            areas_of_interest=["Python", "Web Development", "API Development", "Artificial Intelligence"],
            profile_completion=92,
        )
    )
    db.add(
        StudentProfile(
            user_id=student2.id,
            headline="Aspiring Full-Stack Developer & Data Enthusiast",
            bio="Focused on responsive web interfaces, SQL analytics, and solving practical campus problems through clean software.",
            institution="KG College of Arts and Science (Demo Profile)",
            degree="BCA",
            graduation_year=2027,
            location="Coimbatore, India",
            github_url="https://github.com/priya-demo-quantum",
            target_role="Full-Stack Web Developer",
            areas_of_interest=["Web Development", "React", "Database Management", "Data Analysis"],
            profile_completion=76,
        )
    )

    # ── 2. Skills ─────────────────────────────────────────────────────────────
    skill_specs = [
        ("Python", "Python", "Core Python syntax, functions, scripting, and clean modular code."),
        ("Object-Oriented Programming", "Programming", "Designing maintainable classes, encapsulation, and composition."),
        ("HTML", "Web Development", "Semantic HTML5 landmarks, forms, and accessible markup."),
        ("CSS", "Web Development", "Responsive layouts with Flexbox, Grid, and modern styling."),
        ("JavaScript", "Web Development", "ES6+ logic, DOM manipulation, events, and async fetch calls."),
        ("React", "Web Development", "Component architecture, hooks, state management, and routing."),
        ("API Development", "Backend", "Designing validated REST APIs, HTTP status codes, and OpenAPI docs."),
        ("SQL", "Database Management", "Schema normalization, JOINs, indexing, constraints, and queries."),
        ("Data Structures", "Data Structures", "Arrays, hash maps, stacks, queues, trees, and complexity analysis."),
        ("Problem-Solving", "Problem-Solving", "Breaking complex tasks into structured steps and handling edge cases."),
        ("Machine Learning", "Artificial Intelligence", "Model training pipelines, validation splits, and evaluation metrics."),
        ("Data Analysis", "Data Analysis", "Data cleaning, exploratory analysis, aggregation, and insight storytelling."),
        ("UI/UX Design", "UI/UX Design", "User flows, visual hierarchy, contrast, and responsive usability."),
        ("Application Design", "Programming", "Translating requirements into clean, modular app architecture."),
    ]
    skills: dict[str, Skill] = {}
    for name, cat, desc in skill_specs:
        sk = Skill(name=name, slug=_slugify(name), category=cat, description=desc, is_core=True)
        db.add(sk)
        skills[name] = sk
    db.flush()

    # ── 3. Practical Challenges ───────────────────────────────────────────────
    challenge_specs = [
        {
            "title": "Build a Student Task Manager",
            "category": "Web Development",
            "difficulty": "Beginner",
            "estimated_hours": 4.0,
            "description": "Create a clean, interactive web application that helps students add, edit, complete, filter, and delete academic tasks with persistent local storage.",
            "instructions": (
                "1. Build a responsive task manager with add, edit, mark complete, filter (All/Active/Done), and delete actions.\n"
                "2. Validate empty inputs and display clear user feedback.\n"
                "3. Persist tasks in browser localStorage or a backend API.\n"
                "4. Document your state management approach, edge cases, and accessibility choices."
            ),
            "expected_deliverable": "Written walkthrough explaining architecture and edge cases, plus a public GitHub repository URL and optional live demo link.",
            "evaluation_rubric": "Functional correctness (CRUD + persistence), code modularity, problem-solving approach, responsive UI/UX, and completeness of testing notes.",
            "starter_tips": [
                "Use semantic HTML form elements so keyboard submission works naturally.",
                "Handle empty task lists with a helpful empty state.",
                "Keep task IDs unique (e.g., crypto.randomUUID()).",
            ],
            "skills": ["HTML", "CSS", "JavaScript", "Problem-Solving", "Application Design"],
            "deadline": now + timedelta(days=30),
        },
        {
            "title": "Design a Validated Campus Notes REST API",
            "category": "Python",
            "difficulty": "Intermediate",
            "estimated_hours": 5.0,
            "description": "Architect and document a Python FastAPI service for creating, searching, tagging, and deleting student study notes with strict input validation and error handling.",
            "instructions": (
                "1. Define Pydantic schemas for creating, updating, and returning notes.\n"
                "2. Implement CRUD endpoints with proper HTTP status codes (201, 200, 404, 422).\n"
                "3. Add tag filtering and keyword search.\n"
                "4. Explain error handling, modular folder structure, and automated tests."
            ),
            "expected_deliverable": "API design walkthrough with key code snippets, sample request/response payloads, and GitHub repository URL.",
            "evaluation_rubric": "Correct HTTP semantics, schema validation, modular Python code, edge-case handling, and clear OpenAPI documentation.",
            "starter_tips": [
                "Separate routes, schemas, and service logic.",
                "Never leak raw stack traces in API error responses.",
            ],
            "skills": ["Python", "API Development", "Object-Oriented Programming", "Problem-Solving"],
            "deadline": now + timedelta(days=25),
        },
        {
            "title": "Normalize a College Placement Database Schema",
            "category": "Database Management",
            "difficulty": "Intermediate",
            "estimated_hours": 4.0,
            "description": "Transform a messy flat spreadsheet of students, companies, drives, and applications into a normalized 3NF PostgreSQL schema with key analytical queries.",
            "instructions": (
                "1. Identify anomalies in the denormalized placement sheet.\n"
                "2. Design normalized tables with primary keys, foreign keys, unique constraints, and indexes.\n"
                "3. Write 3 SQL queries (JOIN + GROUP BY + filtering) answering placement-cell questions.\n"
                "4. Justify your indexing and referential integrity choices."
            ),
            "expected_deliverable": "SQL DDL statements, analytical queries, explanation of normalization steps, and optional ER diagram link.",
            "evaluation_rubric": "Referential integrity, 3NF normalization correctness, query accuracy, index rationale, and clarity.",
            "starter_tips": [
                "Avoid repeating company metadata in every application row.",
                "Use composite unique constraints to prevent duplicate applications.",
            ],
            "skills": ["SQL", "Problem-Solving", "Application Design"],
            "deadline": now + timedelta(days=40),
        },
        {
            "title": "Smart Study-Group Matcher Algorithm",
            "category": "Data Structures",
            "difficulty": "Intermediate",
            "estimated_hours": 3.5,
            "description": "Design an efficient matching algorithm that pairs students into balanced study groups based on shared subjects, complementary strengths, and availability.",
            "instructions": (
                "1. Model student profiles and availability slots using suitable data structures.\n"
                "2. Explain your matching scoring function and grouping algorithm step by step.\n"
                "3. Analyze time and space complexity using Big-O notation.\n"
                "4. Discuss edge cases such as odd numbers of students or zero overlap."
            ),
            "expected_deliverable": "Pseudocode or Python snippet, complexity analysis, test cases, and trade-off discussion.",
            "evaluation_rubric": "Choice of data structures, complexity accuracy, edge-case coverage, and clarity of reasoning.",
            "starter_tips": [
                "Hash maps and bitmasks make availability overlap checks fast.",
                "Compare greedy matching against a higher-quality swap pass.",
            ],
            "skills": ["Data Structures", "Python", "Problem-Solving"],
            "deadline": now + timedelta(days=20),
        },
        {
            "title": "Student Attendance & Risk Analytics Notebook",
            "category": "Data Analysis",
            "difficulty": "Intermediate",
            "estimated_hours": 4.5,
            "description": "Clean an anonymized academic engagement dataset and uncover actionable patterns that help mentors support students early without penalizing them.",
            "instructions": (
                "1. Document how you handle missing values, duplicates, and outliers.\n"
                "2. Compute summary metrics by department and engagement cohort.\n"
                "3. Propose 3 visual charts and clearly state 3 evidence-backed insights.\n"
                "4. Address fairness and privacy considerations."
            ),
            "expected_deliverable": "Written analysis report with code snippets (pandas/SQL) and links to notebook or dashboard screenshots.",
            "evaluation_rubric": "Data hygiene, analytical rigor, actionable storytelling, visualization choices, and ethical awareness.",
            "starter_tips": [
                "Separate correlation from causation in your write-up.",
                "Use median alongside mean when distributions are skewed.",
            ],
            "skills": ["Data Analysis", "Python", "SQL"],
            "deadline": now + timedelta(days=35),
        },
        {
            "title": "Explainable Rubric Classifier Prototype",
            "category": "Artificial Intelligence",
            "difficulty": "Advanced",
            "estimated_hours": 6.0,
            "description": "Design a baseline ML or hybrid NLP pipeline that suggests preliminary tags for student project descriptions while keeping predictions transparent and human-reviewable.",
            "instructions": (
                "1. Describe dataset preparation, train/validation split, and baseline model choice.\n"
                "2. Define evaluation metrics (Precision, Recall, F1) and explain why accuracy alone can mislead.\n"
                "3. Show how uncertainty or low-confidence cases are routed to human mentors.\n"
                "4. Document known biases and fallback behavior."
            ),
            "expected_deliverable": "Architecture write-up, evaluation metric plan, sample code snippet, and repository link.",
            "evaluation_rubric": "Evaluation rigor, explainability, human-in-the-loop safety, and realistic scoping.",
            "starter_tips": [
                "Start with TF-IDF + Logistic Regression as an interpretable baseline.",
                "Never present automated confidence scores as absolute truth.",
            ],
            "skills": ["Machine Learning", "Python", "Data Analysis", "Problem-Solving"],
            "deadline": now + timedelta(days=45),
        },
        {
            "title": "Accessible Campus Event Discovery UI",
            "category": "UI/UX Design",
            "difficulty": "Beginner",
            "estimated_hours": 3.0,
            "description": "Design a responsive, accessible UI flow for students to discover hackathons, workshops, and project clubs with clear filters and zero visual clutter.",
            "instructions": (
                "1. Map out the primary user flow from landing page to saving an event.\n"
                "2. Detail layout hierarchy, typography, spacing, and WCAG contrast considerations.\n"
                "3. Describe loading, empty, and error states.\n"
                "4. Optionally implement a React/HTML prototype or link a wireframe."
            ),
            "expected_deliverable": "UX rationale, accessibility checklist, and prototype/wireframe URL.",
            "evaluation_rubric": "Usability, visual clarity, accessibility, mobile responsiveness, and state coverage.",
            "starter_tips": [
                "Include visible keyboard focus outlines.",
                "Keep filter controls scannable on narrow mobile screens.",
            ],
            "skills": ["UI/UX Design", "HTML", "CSS", "React"],
            "deadline": now + timedelta(days=28),
        },
        {
            "title": "Modular Python Expense Tracker (OOP)",
            "category": "Programming",
            "difficulty": "Beginner",
            "estimated_hours": 3.5,
            "description": "Build an object-oriented Python application that records student expenses, categorizes spending, validates amounts, and exports monthly summaries.",
            "instructions": (
                "1. Design clean classes (e.g., Expense, BudgetTracker, SummaryExporter).\n"
                "2. Validate negative/invalid inputs gracefully.\n"
                "3. Support category totals and JSON/CSV export.\n"
                "4. Write at least 3 unit test scenarios explaining expected behavior."
            ),
            "expected_deliverable": "Class design explanation, key Python snippets, test cases, and repository URL.",
            "evaluation_rubric": "OOP design, input validation, modularity, testing mindset, and practical utility.",
            "starter_tips": [
                "Use Python dataclasses and Decimal/rounded floats carefully for currency.",
                "Separate I/O logic from calculation methods.",
            ],
            "skills": ["Python", "Object-Oriented Programming", "Problem-Solving", "Application Design"],
            "deadline": now + timedelta(days=22),
        },
    ]

    challenges: dict[str, Challenge] = {}
    for spec in challenge_specs:
        ch = Challenge(
            title=spec["title"],
            slug=_slugify(spec["title"]),
            description=spec["description"],
            category=spec["category"],
            difficulty=spec["difficulty"],
            estimated_hours=spec["estimated_hours"],
            instructions=spec["instructions"],
            expected_deliverable=spec["expected_deliverable"],
            evaluation_rubric=spec["evaluation_rubric"],
            starter_tips=spec["starter_tips"],
            deadline=spec["deadline"],
            is_active=True,
            created_by_id=admin.id,
        )
        db.add(ch)
        db.flush()
        for sk_name in spec["skills"]:
            db.add(ChallengeSkill(challenge_id=ch.id, skill_id=skills[sk_name].id, weight=1.0))
        challenges[spec["title"]] = ch
    db.flush()

    # ── 4. Target Roles for Skill Gap Analyzer ────────────────────────────────
    role_specs = [
        (
            "Junior Python Developer",
            "Entry-level backend and automation developer building maintainable Python services, APIs, and relational queries.",
            "Backend / Python",
            [
                ("Python", 75, "Required"),
                ("Object-Oriented Programming", 70, "Required"),
                ("SQL", 70, "Required"),
                ("API Development", 70, "Required"),
                ("Problem-Solving", 75, "Required"),
            ],
        ),
        (
            "Full-Stack Web Developer",
            "Builds end-to-end interactive web applications combining accessible frontends, REST APIs, and databases.",
            "Web Development",
            [
                ("HTML", 75, "Required"),
                ("CSS", 75, "Required"),
                ("JavaScript", 75, "Required"),
                ("React", 70, "Required"),
                ("API Development", 65, "Recommended"),
                ("SQL", 65, "Recommended"),
            ],
        ),
        (
            "Junior Data & AI Engineer",
            "Prepares datasets, evaluates baseline ML workflows, and communicates evidence-backed insights clearly.",
            "Data & AI",
            [
                ("Python", 75, "Required"),
                ("SQL", 70, "Required"),
                ("Data Analysis", 75, "Required"),
                ("Machine Learning", 70, "Required"),
                ("Problem-Solving", 70, "Required"),
            ],
        ),
    ]
    for name, desc, cat, req_skills in role_specs:
        tr = TargetRole(name=name, description=desc, category=cat)
        db.add(tr)
        db.flush()
        for sk_name, target_score, prio in req_skills:
            db.add(
                TargetRoleSkill(
                    target_role_id=tr.id,
                    skill_id=skills[sk_name].id,
                    target_score=target_score,
                    priority=prio,
                )
            )
    db.flush()

    # ── 5. Opportunities ──────────────────────────────────────────────────────
    opp_specs = [
        {
            "title": "Python Developer Internship",
            "organization": "CloudNova Labs (Demo Listing)",
            "opportunity_type": "Internship",
            "location": "Coimbatore / Hybrid",
            "stipend_or_reward": "₹15,000 / month",
            "description": "Collaborate with backend engineers to build internal automation scripts, REST endpoints, and SQL-backed reporting utilities.",
            "eligibility": "Students with at least 2 demonstrated practical challenges in Python or API development.",
            "skills": [("Python", "Intermediate", True), ("SQL", "Intermediate", True), ("Problem-Solving", "Intermediate", True), ("API Development", "Beginner", False)],
        },
        {
            "title": "Web Development Internship",
            "organization": "PixelCraft Studios (Demo Listing)",
            "opportunity_type": "Internship",
            "location": "Remote",
            "stipend_or_reward": "₹12,000 / month",
            "description": "Build responsive campus portal interfaces, reusable React components, and accessible form workflows with senior mentorship.",
            "eligibility": "Open to undergraduates with inspectable web project evidence (GitHub/demo).",
            "skills": [("HTML", "Intermediate", True), ("CSS", "Intermediate", True), ("JavaScript", "Intermediate", True), ("React", "Beginner", False)],
        },
        {
            "title": "AI Application Development Project",
            "organization": "Quantum Rockers Innovation Cell (Demo)",
            "opportunity_type": "Project",
            "location": "Campus Lab / Hybrid",
            "stipend_or_reward": "Verified Project Credit + Certificate",
            "description": "Build an explainable AI-assisted study companion that routes uncertain answers to peer mentors and tracks citation quality.",
            "eligibility": "Teams or individuals who have completed a Python or AI challenge.",
            "skills": [("Python", "Intermediate", True), ("Machine Learning", "Intermediate", True), ("API Development", "Beginner", False), ("Problem-Solving", "Intermediate", True)],
        },
        {
            "title": "Data Analysis Internship",
            "organization": "InsightPulse Analytics (Demo Listing)",
            "opportunity_type": "Internship",
            "location": "Bengaluru / Remote",
            "stipend_or_reward": "₹18,000 / month",
            "description": "Support data cleaning, SQL KPI aggregation, and executive dashboard prototyping for education and SaaS datasets.",
            "eligibility": "Students demonstrating SQL and analytical storytelling through submitted projects.",
            "skills": ["SQL", "Data Analysis", "Python"],
        },
        {
            "title": "Full-Stack Development Project",
            "organization": "CivicTech Student Fellowship (Demo)",
            "opportunity_type": "Project",
            "location": "Remote",
            "stipend_or_reward": "Mentorship + Open-Source Portfolio",
            "description": "Co-build a community resource directory using React, FastAPI, and PostgreSQL with automated testing and accessibility checks.",
            "eligibility": "Demonstrated frontend + backend fundamentals with willingness to collaborate.",
            "skills": [("React", "Intermediate", True), ("JavaScript", "Intermediate", True), ("API Development", "Intermediate", True), ("SQL", "Beginner", True)],
        },
    ]

    for spec in opp_specs:
        opp = Opportunity(
            title=spec["title"],
            organization=spec["organization"],
            opportunity_type=spec["opportunity_type"],
            location=spec["location"],
            stipend_or_reward=spec["stipend_or_reward"],
            description=spec["description"],
            eligibility=spec["eligibility"],
            application_url="https://example.com/skillproof-demo-opportunity",
            is_demo_listing=True,
            is_active=True,
            deadline=now + timedelta(days=45),
        )
        db.add(opp)
        db.flush()
        for entry in spec["skills"]:
            if isinstance(entry, tuple):
                sk_name, level, mandatory = entry
            else:
                sk_name, level, mandatory = entry, "Intermediate", True
            db.add(
                OpportunitySkill(
                    opportunity_id=opp.id,
                    skill_id=skills[sk_name].id,
                    required_level=level,
                    is_mandatory=mandatory,
                )
            )
    db.flush()

    # ── 6. Demo Submissions, Evaluations, Evidence & StudentSkills ────────────
    criteria = db.query(EvaluationCriterion).order_by(EvaluationCriterion.display_order.asc()).all()

    def _create_eval(
        submission: Submission,
        scores_dict: dict[str, float],
        mode: str,
        is_mentor: bool,
        decision: str,
        feedback: str,
        strengths: list[str],
        improvements: list[str],
        evaluator_id: int | None,
        note: str,
    ) -> float:
        cs_list = []
        total = 0.0
        for c in criteria:
            s = scores_dict[c.key]
            w = round(s * (c.weight / 100.0), 2)
            total += w
            cs_list.append(
                {
                    "criterion_id": c.id,
                    "key": c.key,
                    "name": c.name,
                    "weight": c.weight,
                    "score": s,
                    "weighted_score": w,
                    "rationale": f"Rubric evaluation for {c.name}.",
                }
            )
        overall = round(total, 1)
        ev = Evaluation(
            submission_id=submission.id,
            evaluator_id=evaluator_id,
            evaluation_mode=mode,
            is_mentor_review=is_mentor,
            decision=decision,
            overall_score=overall,
            criterion_scores=cs_list,
            strengths=strengths,
            improvements=improvements,
            feedback=feedback,
            skills_demonstrated=[l.skill.name for l in submission.challenge.skill_links],
            confidence_note=note,
        )
        db.add(ev)
        db.flush()
        for cs in cs_list:
            db.add(
                EvaluationCriterionScore(
                    evaluation_id=ev.id,
                    criterion_id=cs["criterion_id"],
                    score=cs["score"],
                    weighted_score=cs["weighted_score"],
                    rationale=cs["rationale"],
                )
            )
        return overall

    def _link_evidence_and_skills(
        submission: Submission,
        score: float,
        status: str,
        feedback: str,
        verifier_id: int | None,
    ) -> None:
        artifact = submission.repo_url or submission.demo_url
        for l in submission.challenge.skill_links:
            db.add(
                Evidence(
                    student_id=submission.student_id,
                    submission_id=submission.id,
                    skill_id=l.skill_id,
                    evidence_type="challenge_submission",
                    title=submission.challenge.title,
                    summary=feedback[:300],
                    artifact_url=artifact,
                    score=score,
                    status=status,
                    verified_at=now if status == "Verified" else None,
                )
            )
            ss = (
                db.query(StudentSkill)
                .filter(StudentSkill.student_id == submission.student_id, StudentSkill.skill_id == l.skill_id)
                .first()
            )
            if ss is None:
                db.add(
                    StudentSkill(
                        student_id=submission.student_id,
                        skill_id=l.skill_id,
                        proficiency_score=score,
                        proficiency_level=score_to_level(score),
                        status=status,
                        evidence_count=1,
                        last_evaluated_at=now,
                        verified_at=now if status == "Verified" else None,
                        verified_by_id=verifier_id if status == "Verified" else None,
                        mentor_note=feedback[:250] if verifier_id else None,
                    )
                )
            else:
                new_count = ss.evidence_count + 1
                new_avg = round(((ss.proficiency_score * ss.evidence_count) + score) / new_count, 1)
                ss.proficiency_score = new_avg
                ss.proficiency_level = score_to_level(new_avg)
                ss.evidence_count = new_count
                ss.last_evaluated_at = now
                if status == "Verified":
                    ss.status = "Verified"
                    ss.verified_at = now
                    ss.verified_by_id = verifier_id
                    ss.mentor_note = feedback[:250]
                elif ss.status != "Verified" and status == "Demonstrated":
                    ss.status = "Demonstrated"

    # Submission A: Aarav — Build a Student Task Manager (Verified by Mentor!)
    ch_task = challenges["Build a Student Task Manager"]
    sub_a = Submission(
        student_id=student1.id,
        challenge_id=ch_task.id,
        title="CampusFlow Task Manager — LocalStorage CRUD App",
        answer_text=(
            "## Approach & Architecture\n"
            "I built a responsive Student Task Manager using semantic HTML5, modern CSS Grid/Flexbox, "
            "and modular ES6+ JavaScript. Tasks are stored in localStorage with unique IDs and schema "
            "guarding in case stored JSON is corrupted.\n\n"
            "## Features Implemented\n"
            "- Add, edit inline, mark complete, filter (All / Active / Completed), and delete tasks.\n"
            "- Keyboard-accessible forms with clear validation and empty-state guidance.\n"
            "- Summary counts showing active vs completed tasks.\n\n"
            "## Edge Cases & Testing\n"
            "Tested blank/whitespace submissions, rapid double-clicking, 50+ tasks mobile overflow, "
            "and refreshing after updates to verify persistence."
        ),
        project_description="Lightweight, zero-dependency student task tracker built for fast daily planning.",
        repo_url="https://github.com/aarav-demo-quantum/student-task-manager",
        demo_url="https://aarav-demo.example.com/task-manager",
        supporting_links=[],
        status="Verified",
        submitted_at=now - timedelta(days=9),
        verified_at=now - timedelta(days=6),
        verified_by_id=mentor.id,
    )
    db.add(sub_a)
    db.flush()
    score_a = _create_eval(
        sub_a,
        {
            "technical_correctness": 88,
            "problem_solving": 84,
            "implementation_quality": 86,
            "creativity_innovation": 80,
            "completeness": 90,
            "practical_applicability": 88,
        },
        mode="mentor_verified",
        is_mentor=True,
        decision="Approved",
        feedback=(
            "Clean, well-structured CRUD implementation with thoughtful edge-case handling "
            "(corrupted localStorage guard and keyboard accessibility). Strong practical evidence."
        ),
        strengths=[
            "Complete CRUD flow with filter states and clean empty state.",
            "Thoughtful validation and accessibility considerations.",
            "Inspectable repository and live preview evidence.",
        ],
        improvements=[
            "Consider adding due-date sorting and unit tests for state reducers.",
        ],
        evaluator_id=mentor.id,
        note="Mentor Review by Dr. Karthik Menon (Demo Seed): Verified after inspecting implementation details.",
    )
    sub_a.overall_score = score_a
    sub_a.feedback_summary = "Clean CRUD implementation with thoughtful edge-case handling. Verified by mentor."
    _link_evidence_and_skills(sub_a, score_a, "Verified", sub_a.feedback_summary, mentor.id)

    # Submission B: Aarav — Modular Python Expense Tracker (Verified by Mentor!)
    ch_py = challenges["Modular Python Expense Tracker (OOP)"]
    sub_b = Submission(
        student_id=student1.id,
        challenge_id=ch_py.id,
        title="PocketWise OOP Expense Tracker",
        answer_text=(
            "## Class Design\n"
            "Structured the Python package into three focused modules: models.py (Expense dataclass), "
            "tracker.py (BudgetTracker service class), and exporter.py (CSV/JSON output).\n\n"
            "```python\n"
            "class BudgetTracker:\n"
            "    def add_expense(self, amount: float, category: str) -> Expense:\n"
            "        if amount <= 0:\n"
            "            raise ValueError('Amount must be positive')\n"
            "        ...\n"
            "```\n\n"
            "## Validation & Testing\n"
            "Added unittest cases covering negative amounts, empty category fallback, and monthly totals aggregation."
        ),
        project_description="Modular command-line student expense manager with strict validation and CSV export.",
        repo_url="https://github.com/aarav-demo-quantum/pocketwise-oop",
        demo_url=None,
        supporting_links=[],
        status="Verified",
        submitted_at=now - timedelta(days=5),
        verified_at=now - timedelta(days=3),
        verified_by_id=mentor.id,
    )
    db.add(sub_b)
    db.flush()
    score_b = _create_eval(
        sub_b,
        {
            "technical_correctness": 84,
            "problem_solving": 80,
            "implementation_quality": 85,
            "creativity_innovation": 76,
            "completeness": 82,
            "practical_applicability": 80,
        },
        mode="mentor_verified",
        is_mentor=True,
        decision="Approved",
        feedback=(
            "Good separation of concerns between domain model, tracker logic, and export utility. "
            "Validation checks and unit tests demonstrate strong OOP fundamentals."
        ),
        strengths=[
            "Clean modular OOP architecture with dataclasses.",
            "Explicit validation for invalid expense values.",
        ],
        improvements=[
            "Use Decimal instead of float for exact monetary precision.",
        ],
        evaluator_id=mentor.id,
        note="Mentor Review by Dr. Karthik Menon (Demo Seed): Verified Python & OOP evidence.",
    )
    sub_b.overall_score = score_b
    sub_b.feedback_summary = "Solid modular OOP architecture and clear validation. Verified by mentor."
    _link_evidence_and_skills(sub_b, score_b, "Verified", sub_b.feedback_summary, mentor.id)

    # Submission C: Aarav — Campus Notes REST API (Evaluated — awaiting Mentor Verification!)
    ch_api = challenges["Design a Validated Campus Notes REST API"]
    sub_c = Submission(
        student_id=student1.id,
        challenge_id=ch_api.id,
        title="StudyVault FastAPI Notes Service",
        answer_text=(
            "## API Design\n"
            "Implemented a FastAPI REST API with Pydantic v2 schemas for NoteCreate, NoteUpdate, and NoteResponse. "
            "Endpoints follow REST conventions with status codes 201 on create, 404 when missing, and 422 on invalid input.\n\n"
            "## Search & Filtering\n"
            "Supports query parameters ?tag=python&q=fastapi with case-insensitive filtering and pagination.\n\n"
            "## Error Handling & Testing\n"
            "Handled missing IDs cleanly without stack traces and verified all CRUD endpoints using FastAPI TestClient."
        ),
        project_description="Validated Python REST API for organizing and searching lecture notes.",
        repo_url="https://github.com/aarav-demo-quantum/studyvault-api",
        demo_url="https://aarav-demo.example.com/studyvault/docs",
        supporting_links=[],
        status="Evaluated",
        submitted_at=now - timedelta(days=1),
    )
    db.add(sub_c)
    db.flush()
    score_c = _create_eval(
        sub_c,
        {
            "technical_correctness": 79,
            "problem_solving": 76,
            "implementation_quality": 82,
            "creativity_innovation": 72,
            "completeness": 78,
            "practical_applicability": 84,
        },
        mode="rule_based_preliminary",
        is_mentor=False,
        decision="Preliminary",
        feedback=(
            "Preliminary rule-based rubric evaluation scored 78.7/100. Strong repository/docs evidence "
            "and clear REST validation notes. Awaiting mentor review for Verified status."
        ),
        strengths=[
            "Provided both repository and Swagger docs preview links.",
            "Referenced FastAPI, Pydantic validation, HTTP status codes, and TestClient.",
        ],
        improvements=[
            "Include rate limiting and authentication considerations for multi-user deployment.",
        ],
        evaluator_id=None,
        note="Rule-Based Preliminary Check (Demo Seed): Automated heuristic score — awaiting mentor verification.",
    )
    sub_c.overall_score = score_c
    sub_c.feedback_summary = "Preliminary rule-based score: 78.7/100. Pending mentor review for verification."
    _link_evidence_and_skills(sub_c, score_c, "Demonstrated", sub_c.feedback_summary, None)

    # Submission D: Priya — Normalize College Placement DB (Submitted / pending mentor review)
    ch_sql = challenges["Normalize a College Placement Database Schema"]
    sub_d = Submission(
        student_id=student2.id,
        challenge_id=ch_sql.id,
        title="PlacementTrack 3NF PostgreSQL Schema",
        answer_text=(
            "## Normalization Approach\n"
            "Split the flat CSV into students, companies, placement_drives, and applications tables to reach 3NF "
            "and eliminate update/delete anomalies.\n\n"
            "## SQL Constraints & Queries\n"
            "```sql\n"
            "CREATE TABLE applications (\n"
            "  id SERIAL PRIMARY KEY,\n"
            "  student_id INT REFERENCES students(id),\n"
            "  drive_id INT REFERENCES placement_drives(id),\n"
            "  UNIQUE (student_id, drive_id)\n"
            ");\n"
            "```\n"
            "Wrote JOIN + GROUP BY queries to calculate applications per company and shortlist conversion rates."
        ),
        project_description="Normalized PostgreSQL placement schema with indexing rationale and sample analytics queries.",
        repo_url="https://github.com/priya-demo-quantum/placement-schema-sql",
        demo_url=None,
        supporting_links=[],
        status="Under Review",
        submitted_at=now - timedelta(hours=14),
    )
    db.add(sub_d)
    db.flush()
    score_d = _create_eval(
        sub_d,
        {
            "technical_correctness": 74,
            "problem_solving": 72,
            "implementation_quality": 70,
            "creativity_innovation": 66,
            "completeness": 72,
            "practical_applicability": 78,
        },
        mode="rule_based_preliminary",
        is_mentor=False,
        decision="Preliminary",
        feedback="Preliminary rule-based evaluation completed. Queued for mentor review.",
        strengths=[
            "Included SQL DDL with primary/foreign keys and composite unique constraint.",
            "Attached GitHub repository evidence.",
        ],
        improvements=[
            "Include EXPLAIN query plan notes showing index impact.",
        ],
        evaluator_id=None,
        note="Rule-Based Preliminary Check (Demo Seed): Awaiting mentor review.",
    )
    sub_d.overall_score = score_d
    sub_d.feedback_summary = "Under mentor review — preliminary score 72.1/100."
    _link_evidence_and_skills(sub_d, score_d, "Under Review", sub_d.feedback_summary, None)

    # Activity logs
    log_activity(db, "database_seeded", "system", "Initialized SkillProof AI demo dataset.", admin.id)
    log_activity(db, "mentor_review_completed", "submission", "Dr. Karthik Menon verified Aarav Sharma's Student Task Manager submission.", mentor.id, sub_a.id)
    log_activity(db, "mentor_review_completed", "submission", "Dr. Karthik Menon verified Aarav Sharma's Modular Python Expense Tracker submission.", mentor.id, sub_b.id)
    log_activity(db, "preliminary_evaluation_completed", "submission", "Preliminary rule-based evaluation completed for Aarav's Campus Notes REST API.", student1.id, sub_c.id)
    log_activity(db, "submission_created", "submission", "Priya Nair submitted PlacementTrack 3NF PostgreSQL Schema for review.", student2.id, sub_d.id)

    db.commit()
