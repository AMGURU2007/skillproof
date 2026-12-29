# Demo Sample Data Guide

All initial demo data is seeded idempotently via Python in [`backend/app/database/seed.py`](../../backend/app/database/seed.py) on backend startup when `SEED_DEMO_DATA=true` and the database is empty.

## Demo Accounts (Local Development Only)

| Role | Email | Demo Password | Purpose |
|------|-------|---------------|---------|
| Student | `student@skillproof.demo` | `DemoPassword123!` | Aarav Sharma — has Verified, Demonstrated, and Pending submissions |
| Student | `priya@skillproof.demo` | `DemoPassword123!` | Priya Nair — has a SQL submission awaiting mentor review |
| Mentor | `mentor@skillproof.demo` | `DemoPassword123!` | Dr. Karthik Menon — review queue & verification controls |
| Admin | `admin@skillproof.demo` | `DemoPassword123!` | Platform statistics, challenge/user/opportunity/skill management |

> **Security Note:** Never reuse demo passwords in production. Set `SEED_DEMO_DATA=false` and create real administrator accounts securely before public deployment.
