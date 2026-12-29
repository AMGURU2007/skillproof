# SkillProof AI

<p align="center">
  <img src="frontend/src/assets/skillproof-logo.jpg" alt="SkillProof AI — Prove Your Skills. Unlock Your Future. Powered by Quantum Rockers" width="460" />
</p>

> **Prove Your Skills. Unlock Your Future.**

- **Team:** Quantum Rockers
- **Hackathon:** KG HackForge (KGCAS)
- **Problem Statement 09:** *The Skill Nobody Sees — Discovering Hidden Student Potential*
- **GitHub Repository:** https://github.com/AMGURU2007/skillproof.git

---

## 1. Multi-Interface Working Prototype

SkillProof AI ships with **two synchronized interfaces** backed by one unified **FastAPI + PostgreSQL/SQLite** API:

1. **Web Application (`frontend/`)** — React + Vite + Tailwind CSS + Recharts (Student, Mentor & Admin consoles, `ProofDrawer`, Dark/Light/System Color Psychology themes, FOUC-free bootstrap).
2. **Mobile Application (`mobile/`)** — React Native with **Expo (Expo Go compatible)** featuring Bottom Tabs + Native Stack, `AsyncStorage` theme/session persistence, live OS theme sync, Student submission flow, Evidence **ProofModal**, 1-tap **"Prove Missing Skill"** bridge, and live Mentor Review/Verification!

### Live Cross-Device Demo Flow
1. A **student** opens **Expo Go** on their phone, completes a practical challenge, and submits their solution + repo URL.
2. FastAPI runs the **transparent weighted evaluation engine** (preliminary score out of 100 — *never* auto-verified).
3. A **mentor** opens the **Web Dashboard** on a laptop, inspects the submission, adjusts the 6-criterion sliders, and clicks **Approve & Verify Skills**.
4. The student refreshes **Skill Proof Profile** & **Opportunities** on their phone and sees their newly **Verified** badge, Proof Trail, and updated **Internship Match %** live!

---

## 2. Core Innovations

```text
Practical Challenge → Submission → Transparent Evaluation → Mentor Verification → Evidence-Linked Skill Profile → Skill-Gap & Internship Match
```

- **Weighted 6-Criterion Evaluation Engine (`backend/app/services/evaluation_service.py`):**
  Technical Correctness (30%) · Problem-Solving (25%) · Implementation Quality (20%) · Creativity (10%) · Completeness (10%) · Practical Applicability (5%).
- **Honest AI Transparency:** Uses an optional LLM only when `AI_API_KEY` is configured; otherwise transparently uses deterministic rule-based evaluation and labels scores as *Preliminary*.
- **Evidence-Linked Skill Proof Cards:** Slide-over `ProofDrawer` (Web) and `ProofModal` (Mobile) display exact linked challenges, scores, artifact URLs, and mentor verification notes.
- **1-Click "Prove Missing Skill" Bridge:** Every missing competency in Skill-Gap Analysis and Opportunities links straight to the matching practical challenge.
- **Color Psychology & Dual/System Themes:** Intentional **Dark (`#080D18`)**, **Light (`#F5F7FB`)**, and **System** themes across Web & Mobile with Sun/Moon/Monitor switchers and WCAG AA contrast.

---

## 3. Project Structure

```text
skillproof/
├── frontend/              # React + Vite + Tailwind Web App (vercel.json ready)
├── mobile/                # Expo React Native App (Expo Go compatible)
├── backend/               # Unified FastAPI + SQLAlchemy API (Dockerfile ready)
├── database/              # PostgreSQL schema SQL & demo seed notes
├── docs/                  # Architecture diagram & live demo script
├── render.yaml            # Render Blueprint (Backend + Managed PostgreSQL)
├── docker-compose.yml     # Local full-stack orchestration
└── README.md
```

---

## 4. Quick Start

### A. Backend (FastAPI)

```bash
cd backend
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

- Swagger UI: `http://localhost:8000/docs`
- Health & Evaluator Status: `http://localhost:8000/api/health`
- Uses **PostgreSQL** when available via `DATABASE_URL`; automatically falls back to local **SQLite** when `USE_SQLITE_FALLBACK=true`.

### B. Web Frontend (React + Vite)

```bash
cd frontend
npm install               # PowerShell: npm.cmd install
npm run dev               # PowerShell: npm.cmd run dev
```

Open `http://localhost:5173`. Set `VITE_API_URL` (or `VITE_API_BASE_URL`) for production deployments.

### C. Mobile App (Expo Go)

```bash
cd mobile
cp .env.example .env      # Set EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:8000/api
npm install
npx expo start
```

Scan the QR code using **Expo Go** on Android/iOS (phone and laptop on the same Wi-Fi). You can also change the backend URL live inside the app under **Profile → Backend API Server URL**.

### D. Docker Compose

```bash
docker compose up --build
```

---

## 5. Deployment

- **Backend + PostgreSQL (Render):** Connect repo → Blueprint auto-detects [`render.yaml`](render.yaml).
- **Web Frontend (Vercel):** Root directory `frontend`, build command `npm run build`, output `dist`, env var `VITE_API_URL=https://<your-render-api>/api`. SPA routing is handled by [`frontend/vercel.json`](frontend/vercel.json).

---

## 6. Demo Accounts (Local Hackathon Seed Only)

Password for all demo accounts: `DemoPassword123!`

| Role | Email | Purpose |
|------|-------|---------|
| Student | `student@skillproof.demo` | Aarav Sharma — Verified & Pending Skills |
| Student | `priya@skillproof.demo` | Priya Nair — Pending SQL review |
| Mentor | `mentor@skillproof.demo` | Dr. Karthik Menon — Review & Verification |
| Admin | `admin@skillproof.demo` | Stats, Users, Challenges, Opportunities, Skills |

---

## 7. Testing

```bash
# Backend end-to-end API suite
python backend/tests/test_api.py

# Web production build
cd frontend && npm run build
```

---

## 8. AI Tools Declaration

- **Antigravity (AI Coding Assistant):** Assisted with full-stack scaffolding, modular UI/theme design, React Native Expo mobile app authoring, documentation, and automated test generation.
- **Runtime Evaluation Engine:** Optional LLM feedback is controlled strictly via `AI_API_KEY`. Without it, zero external AI calls are made; all preliminary scoring runs via the transparent, deterministic rule-based evaluator in `backend/app/services/ai_service.py`.
