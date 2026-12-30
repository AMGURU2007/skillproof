-- SkillProof AI — Production PostgreSQL Schema Reference
-- Team Quantum Rockers | KG HackForge | Problem Statement 09
--
-- Note: SQLAlchemy automatically creates all tables on startup when running against
-- an empty PostgreSQL database. This SQL file documents the exact relational schema
-- for manual provisioning, review, and migration tooling.

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'mentor', 'admin')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    headline VARCHAR(200),
    bio TEXT,
    institution VARCHAR(200),
    degree VARCHAR(120),
    graduation_year INTEGER,
    location VARCHAR(120),
    github_url VARCHAR(300),
    portfolio_url VARCHAR(300),
    linkedin_url VARCHAR(300),
    target_role VARCHAR(120) DEFAULT 'Junior Python Developer',
    areas_of_interest JSONB NOT NULL DEFAULT '[]'::jsonb,
    profile_completion INTEGER NOT NULL DEFAULT 20,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mentor_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(150),
    organization VARCHAR(150),
    bio TEXT,
    expertise_areas JSONB NOT NULL DEFAULT '[]'::jsonb,
    years_experience INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS skills (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    slug VARCHAR(120) UNIQUE NOT NULL,
    category VARCHAR(80) NOT NULL,
    description TEXT,
    is_core BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS challenges (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(220) UNIQUE NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(80) NOT NULL,
    difficulty VARCHAR(40) NOT NULL CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
    estimated_hours DOUBLE PRECISION NOT NULL DEFAULT 3.0,
    instructions TEXT NOT NULL,
    expected_deliverable TEXT NOT NULL,
    evaluation_rubric TEXT NOT NULL,
    starter_tips JSONB NOT NULL DEFAULT '[]'::jsonb,
    deadline TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS challenge_skills (
    id SERIAL PRIMARY KEY,
    challenge_id INTEGER NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    weight DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    UNIQUE (challenge_id, skill_id)
);

CREATE TABLE IF NOT EXISTS evaluation_criteria (
    id SERIAL PRIMARY KEY,
    key VARCHAR(80) UNIQUE NOT NULL,
    name VARCHAR(120) NOT NULL,
    description TEXT NOT NULL,
    weight DOUBLE PRECISION NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS submissions (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    challenge_id INTEGER NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    title VARCHAR(200),
    answer_text TEXT NOT NULL,
    project_description TEXT,
    repo_url VARCHAR(400),
    demo_url VARCHAR(400),
    supporting_links JSONB NOT NULL DEFAULT '[]'::jsonb,
    status VARCHAR(40) NOT NULL DEFAULT 'Submitted'
        CHECK (status IN ('Draft', 'Submitted', 'Under Review', 'Evaluated', 'Revision Requested', 'Verified')),
    overall_score DOUBLE PRECISION,
    feedback_summary TEXT,
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    verified_at TIMESTAMPTZ,
    verified_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS evaluations (
    id SERIAL PRIMARY KEY,
    submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    evaluator_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    evaluation_mode VARCHAR(60) NOT NULL,
    is_mentor_review BOOLEAN NOT NULL DEFAULT FALSE,
    decision VARCHAR(40),
    overall_score DOUBLE PRECISION NOT NULL,
    criterion_scores JSONB NOT NULL DEFAULT '[]'::jsonb,
    strengths JSONB NOT NULL DEFAULT '[]'::jsonb,
    improvements JSONB NOT NULL DEFAULT '[]'::jsonb,
    feedback TEXT NOT NULL,
    skills_demonstrated JSONB NOT NULL DEFAULT '[]'::jsonb,
    confidence_note TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS evaluation_criterion_scores (
    id SERIAL PRIMARY KEY,
    evaluation_id INTEGER NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    criterion_id INTEGER NOT NULL REFERENCES evaluation_criteria(id) ON DELETE CASCADE,
    score DOUBLE PRECISION NOT NULL CHECK (score >= 0 AND score <= 100),
    weighted_score DOUBLE PRECISION NOT NULL,
    rationale TEXT,
    UNIQUE (evaluation_id, criterion_id)
);

CREATE TABLE IF NOT EXISTS evidence (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    evidence_type VARCHAR(60) NOT NULL DEFAULT 'challenge_submission',
    title VARCHAR(220) NOT NULL,
    summary TEXT NOT NULL,
    artifact_url VARCHAR(400),
    score DOUBLE PRECISION,
    status VARCHAR(40) NOT NULL DEFAULT 'Under Review'
        CHECK (status IN ('Demonstrated', 'Under Review', 'Verified')),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_skills (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    proficiency_score DOUBLE PRECISION NOT NULL DEFAULT 0,
    proficiency_level VARCHAR(40) NOT NULL DEFAULT 'Beginner',
    status VARCHAR(40) NOT NULL DEFAULT 'Under Review'
        CHECK (status IN ('Demonstrated', 'Under Review', 'Verified')),
    evidence_count INTEGER NOT NULL DEFAULT 0,
    last_evaluated_at TIMESTAMPTZ,
    verified_at TIMESTAMPTZ,
    verified_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    mentor_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (student_id, skill_id)
);

CREATE TABLE IF NOT EXISTS opportunities (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    organization VARCHAR(160) NOT NULL,
    opportunity_type VARCHAR(60) NOT NULL,
    location VARCHAR(120) NOT NULL DEFAULT 'Remote / Hybrid',
    stipend_or_reward VARCHAR(120),
    description TEXT NOT NULL,
    eligibility TEXT NOT NULL,
    application_url VARCHAR(400),
    is_demo_listing BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    deadline TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS opportunity_skills (
    id SERIAL PRIMARY KEY,
    opportunity_id INTEGER NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
    skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    required_level VARCHAR(40) NOT NULL DEFAULT 'Intermediate',
    is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (opportunity_id, skill_id)
);

CREATE TABLE IF NOT EXISTS opportunity_applications (
    id SERIAL PRIMARY KEY,
    opportunity_id INTEGER NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    match_score_at_apply DOUBLE PRECISION NOT NULL DEFAULT 0,
    status VARCHAR(40) NOT NULL DEFAULT 'Demo Interest Saved',
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (opportunity_id, student_id)
);

CREATE TABLE IF NOT EXISTS target_roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) UNIQUE NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(80) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS target_role_skills (
    id SERIAL PRIMARY KEY,
    target_role_id INTEGER NOT NULL REFERENCES target_roles(id) ON DELETE CASCADE,
    skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    target_score DOUBLE PRECISION NOT NULL DEFAULT 70.0,
    priority VARCHAR(30) NOT NULL DEFAULT 'Required',
    UNIQUE (target_role_id, skill_id)
);

CREATE TABLE IF NOT EXISTS recommendations (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rec_type VARCHAR(40) NOT NULL,
    title VARCHAR(200) NOT NULL,
    reason TEXT NOT NULL,
    target_skill VARCHAR(100),
    reference_id INTEGER,
    priority INTEGER NOT NULL DEFAULT 1,
    is_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id INTEGER,
    details TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS projects (
    id SERIAL PRIMARY KEY,
    owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(80) NOT NULL,
    tech_stack JSONB NOT NULL DEFAULT '[]'::jsonb,
    repo_url VARCHAR(500),
    demo_url VARCHAR(500),
    documentation_url VARCHAR(500),
    status VARCHAR(40) NOT NULL DEFAULT 'Submitted'
        CHECK (status IN ('Draft', 'Submitted', 'Under Review', 'Revision Requested', 'Verified')),
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    mentor_feedback TEXT,
    verified_at TIMESTAMPTZ,
    verified_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS project_skills (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    UNIQUE (project_id, skill_id)
);

CREATE INDEX IF NOT EXISTS idx_submissions_student ON submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_submissions_challenge ON submissions(challenge_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);
CREATE INDEX IF NOT EXISTS idx_student_skills_student ON student_skills(student_id);
CREATE INDEX IF NOT EXISTS idx_evidence_student ON evidence(student_id);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_owner ON projects(owner_id);
CREATE INDEX IF NOT EXISTS idx_projects_category ON projects(category);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
