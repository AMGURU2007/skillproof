# SkillProof AI — Architecture & Data Flow

```mermaid
flowchart LR
    subgraph Client["Frontend (React + Vite + Tailwind)"]
        UI["Student / Mentor / Admin Dashboards"]
        Charts["Recharts Skill Radar & Rubric Charts"]
    end

    subgraph API["Backend (FastAPI + Pydantic v2)"]
        Auth["Auth & RBAC (JWT + bcrypt)"]
        Routers["REST API Routers (/api/*)"]
        Limiter["Sliding-Window Rate Limiter"]
    end

    subgraph Services["Modular Business & AI Services"]
        EvalSvc["Weighted Evaluation Engine"]
        AISvc["AI Service (Optional LLM / Transparent Rule Fallback)"]
        GapSvc["Explainable Skill-Gap Analyzer"]
        OppSvc["Opportunity Matching Engine"]
        LogSvc["Activity Audit Logger"]
    end

    subgraph DB["Database (SQLAlchemy 2.0 ORM)"]
        PG[("PostgreSQL (Primary)")]
        SQ[("SQLite (Local Fallback)")]
    end

    UI --> Routers
    Charts --> UI
    Routers --> Limiter
    Routers --> Auth
    Routers --> EvalSvc
    Routers --> GapSvc
    Routers --> OppSvc
    EvalSvc --> AISvc
    EvalSvc --> LogSvc
    Services --> PG
    Services -. "Local fallback if PG unavailable" .-> SQ
```

## Core Evidence Lifecycle

```mermaid
flowchart LR
    C["Practical Challenge"] --> S["Student Submission"]
    S --> E["Preliminary Rubric Check (rule-based or optional LLM)"]
    E --> D["Skill Status: Demonstrated / Under Review"]
    D --> M["Human Mentor Review & Artifact Inspection"]
    M -->|Approved| V["Skill Status: Verified"]
    M -->|Revision Requested| S
    V --> G["Skill-Gap Analyzer"]
    V --> O["Opportunity Matching"]
```
