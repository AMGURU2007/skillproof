"""Comprehensive automated tests for SkillProof AI FastAPI backend.

Compatible with both `python -m unittest backend/tests/test_api.py` and `pytest`.
Uses an isolated temporary SQLite database so local dev data is untouched.
"""

from __future__ import annotations

import os
import sys
import tempfile
import unittest
from pathlib import Path

# Ensure backend directory is importable
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

# Configure isolated test environment BEFORE importing app modules
_TMP_DIR = tempfile.TemporaryDirectory()
_TEST_DB_PATH = str(Path(_TMP_DIR.name) / "test_skillproof.db")
os.environ["ENVIRONMENT"] = "test"
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB_PATH.replace(os.sep, '/')}"
os.environ["USE_SQLITE_FALLBACK"] = "true"
os.environ["SQLITE_PATH"] = _TEST_DB_PATH
os.environ["AI_API_KEY"] = ""
os.environ["SEED_DEMO_DATA"] = "true"
os.environ["SECRET_KEY"] = "test-secret-key-for-automated-tests-only-123456"

from fastapi.testclient import TestClient

from app.main import app


class SkillProofAPITestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.client_ctx = TestClient(app)
        cls.client = cls.client_ctx.__enter__()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.client_ctx.__exit__(None, None, None)
        try:
            _TMP_DIR.cleanup()
        except Exception:
            pass

    def _login(self, email: str, password: str = "DemoPassword123!") -> str:
        res = self.client.post("/api/auth/login", json={"email": email, "password": password})
        self.assertEqual(res.status_code, 200, res.text)
        return res.json()["access_token"]

    def _headers(self, token: str) -> dict:
        return {"Authorization": f"Bearer {token}"}

    def test_01_health_check_and_transparency(self) -> None:
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "ok")
        self.assertFalse(body["ai_service"]["ai_configured"])
        self.assertEqual(body["ai_service"]["mode"], "rule_based_preliminary")

    def test_02_register_login_and_validation(self) -> None:
        # Admin self-registration must be blocked
        bad = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Fake Admin",
                "email": "badadmin@example.com",
                "password": "StrongPassword123!",
                "role": "admin",
            },
        )
        self.assertEqual(bad.status_code, 422)

        # Valid student registration
        reg = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Meera Test Student",
                "email": "meera.test@example.com",
                "password": "StrongPassword123!",
                "role": "student",
                "institution": "Test Institute",
                "target_role": "Junior Python Developer",
            },
        )
        self.assertEqual(reg.status_code, 201, reg.text)
        token = reg.json()["access_token"]

        # Duplicate email rejected
        dup = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Meera Duplicate",
                "email": "meera.test@example.com",
                "password": "StrongPassword123!",
                "role": "student",
            },
        )
        self.assertEqual(dup.status_code, 409)

        # /auth/me works
        me = self.client.get("/api/auth/me", headers=self._headers(token))
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["role"], "student")

        # Bad password rejected
        wrong = self.client.post(
            "/api/auth/login",
            json={"email": "meera.test@example.com", "password": "WrongPassword!"},
        )
        self.assertEqual(wrong.status_code, 401)

    def test_03_rbac_enforcement(self) -> None:
        # Unauthenticated blocked
        self.assertEqual(self.client.get("/api/students/dashboard").status_code, 401)

        student_token = self._login("student@skillproof.demo")
        self.assertEqual(
            self.client.get("/api/admin/dashboard", headers=self._headers(student_token)).status_code,
            403,
        )
        self.assertEqual(
            self.client.get("/api/mentor/dashboard", headers=self._headers(student_token)).status_code,
            403,
        )

        mentor_token = self._login("mentor@skillproof.demo")
        self.assertEqual(
            self.client.get("/api/admin/dashboard", headers=self._headers(mentor_token)).status_code,
            403,
        )
        self.assertEqual(
            self.client.get("/api/mentor/dashboard", headers=self._headers(mentor_token)).status_code,
            200,
        )

    def test_04_end_to_end_challenge_eval_verify_gap_match(self) -> None:
        # Use fresh registered student
        student_token = self._login("meera.test@example.com", "StrongPassword123!")
        mentor_token = self._login("mentor@skillproof.demo")

        # 1. Check initial challenges
        ch_res = self.client.get("/api/challenges", headers=self._headers(student_token))
        self.assertEqual(ch_res.status_code, 200)
        challenges = ch_res.json()["items"]
        self.assertGreaterEqual(len(challenges), 5)

        # Pick a Python challenge
        py_challenge = next(c for c in challenges if c["category"] == "Python")

        # Initial skill gap before submission
        gap_before = self.client.get(
            "/api/students/skill-gaps?target_role=Junior%20Python%20Developer",
            headers=self._headers(student_token),
        )
        self.assertEqual(gap_before.status_code, 200)
        readiness_before = gap_before.json()["readiness_score"]

        # 2. Submit practical solution (reject javascript: URL first!)
        bad_url_res = self.client.post(
            "/api/submissions",
            headers=self._headers(student_token),
            json={
                "challenge_id": py_challenge["id"],
                "title": "Unsafe URL test",
                "answer_text": "Detailed architecture explanation with enough characters for validation.",
                "repo_url": "javascript:alert(1)",
            },
        )
        self.assertEqual(bad_url_res.status_code, 422)

        sub_res = self.client.post(
            "/api/submissions",
            headers=self._headers(student_token),
            json={
                "challenge_id": py_challenge["id"],
                "title": "Meera FastAPI Notes Service",
                "answer_text": (
                    "## Architecture & Approach\n"
                    "Built a modular FastAPI REST API using Python type hints, Pydantic validation, "
                    "and clean error handling for edge cases like missing note IDs.\n\n"
                    "```python\n"
                    "def create_note(payload: NoteCreate):\n"
                    "    return {'status': 'created', 'title': payload.title}\n"
                    "```\n\n"
                    "## Testing\n"
                    "Verified endpoints with unittest and TestClient covering 201, 404, and 422 cases. "
                    "Considered trade-offs between SQLite and PostgreSQL for real-world student deployment."
                ),
                "project_description": "RESTful campus notes API with validation and tag search.",
                "repo_url": "https://github.com/meera-test/notes-api",
                "demo_url": "https://meera-notes-demo.example.com",
                "save_as_draft": False,
                "run_preliminary_evaluation": True,
            },
        )
        self.assertEqual(sub_res.status_code, 201, sub_res.text)
        sub = sub_res.json()

        # CRITICAL: Submission MUST NOT be Verified just from submitting!
        self.assertEqual(sub["status"], "Evaluated")
        self.assertIsNotNone(sub["overall_score"])
        self.assertEqual(sub["evaluations"][0]["evaluation_mode"], "rule_based_preliminary")
        self.assertFalse(sub["evaluations"][0]["is_mentor_review"])

        # Skills should be Demonstrated / Under Review — NOT Verified yet
        sk_before = self.client.get("/api/students/skills", headers=self._headers(student_token)).json()
        self.assertEqual(sk_before["summary"]["verified"], 0)
        self.assertGreater(sk_before["summary"]["total"], 0)

        # 3. Mentor reviews and approves the submission -> Verified!
        review_res = self.client.put(
            f"/api/mentor/submissions/{sub['id']}/review",
            headers=self._headers(mentor_token),
            json={
                "decision": "Approved",
                "criterion_scores": [
                    {"key": "technical_correctness", "score": 90, "rationale": "Strong REST semantics."},
                    {"key": "problem_solving", "score": 85, "rationale": "Clear edge-case thinking."},
                    {"key": "implementation_quality", "score": 88, "rationale": "Clean modular layout."},
                    {"key": "creativity_innovation", "score": 80, "rationale": "Good search filtering."},
                    {"key": "completeness", "score": 86, "rationale": "Repo and demo attached."},
                    {"key": "practical_applicability", "score": 92, "rationale": "Immediately useful."},
                ],
                "feedback": "Verified excellent FastAPI REST design with clear validation and tests.",
                "strengths": ["Clear Pydantic schemas", "Good HTTP status usage"],
                "improvements": ["Add authentication middleware next"],
                "verify_skills": True,
            },
        )
        self.assertEqual(review_res.status_code, 200, review_res.text)
        reviewed_sub = review_res.json()["submission"]
        self.assertEqual(reviewed_sub["status"], "Verified")
        self.assertAlmostEqual(reviewed_sub["overall_score"], 87.2, delta=0.5)

        # 4. Student skills are now Verified!
        sk_after = self.client.get("/api/students/skills", headers=self._headers(student_token)).json()
        self.assertGreater(sk_after["summary"]["verified"], 0)

        # 5. Skill gap readiness score improved!
        gap_after = self.client.get(
            "/api/students/skill-gaps?target_role=Junior%20Python%20Developer",
            headers=self._headers(student_token),
        ).json()
        self.assertGreater(gap_after["readiness_score"], readiness_before)

        # 6. Opportunity matching reflects demonstrated competencies!
        opp_res = self.client.get(
            "/api/opportunities/recommendations",
            headers=self._headers(student_token),
        )
        self.assertEqual(opp_res.status_code, 200)
        opps = opp_res.json()["items"]
        self.assertGreater(opps[0]["match_score"], 0)

    def test_05_admin_dashboard_and_crud(self) -> None:
        admin_token = self._login("admin@skillproof.demo")
        dash = self.client.get("/api/admin/dashboard", headers=self._headers(admin_token))
        self.assertEqual(dash.status_code, 200)
        self.assertGreaterEqual(dash.json()["stats"]["total_challenges"], 5)

        # Create & delete a skill
        sk = self.client.post(
            "/api/admin/skills",
            headers=self._headers(admin_token),
            json={"name": "Docker Basics", "category": "DevOps", "description": "Containerizing services."},
        )
        self.assertEqual(sk.status_code, 201)
        sk_id = sk.json()["id"]
        del_sk = self.client.delete(f"/api/admin/skills/{sk_id}", headers=self._headers(admin_token))
        self.assertEqual(del_sk.status_code, 200)

        # Save demo interest in an opportunity
        student_token = self._login("student@skillproof.demo")
        opps = self.client.get("/api/opportunities", headers=self._headers(student_token)).json()["items"]
        apply_res = self.client.post(
            f"/api/opportunities/{opps[0]['id']}/apply",
            headers=self._headers(student_token),
            json={"note": "Interested in learning with the team!"},
        )
        self.assertEqual(apply_res.status_code, 201)

    def test_06_projects_crud_and_verify(self) -> None:
        student_token = self._login("student@skillproof.demo")
        other_token = self._login("meera.test@example.com", "StrongPassword123!")
        mentor_token = self._login("mentor@skillproof.demo")

        skills_res = self.client.get("/api/skills", headers=self._headers(student_token))
        self.assertEqual(skills_res.status_code, 200)
        skill_items = skills_res.json().get("items") or skills_res.json()
        linked_skill_ids = [skill_items[0]["id"]] if skill_items else []

        # Unsafe javascript: URL must be rejected
        bad_res = self.client.post(
            "/api/projects",
            headers=self._headers(student_token),
            json={
                "title": "Unsafe Project",
                "category": "Web Development",
                "description": "Attempting to attach an unsafe javascript URL scheme.",
                "repo_url": "javascript:alert(1)",
            },
        )
        self.assertEqual(bad_res.status_code, 422)

        # Create project (must NOT be auto-verified)
        create_res = self.client.post(
            "/api/projects",
            headers=self._headers(student_token),
            json={
                "title": "Campus Study Planner",
                "category": "Web Development",
                "description": "Full-stack React and FastAPI planner for organizing lab tasks and study streaks.",
                "tech_stack": ["React", "FastAPI", "SQLAlchemy", "react"],
                "repo_url": "https://github.com/student/study-planner",
                "demo_url": "https://study-planner.example.com",
                "skill_ids": linked_skill_ids,
                "is_public": True,
                "save_as_draft": False,
            },
        )
        self.assertEqual(create_res.status_code, 201, create_res.text)
        project = create_res.json()
        self.assertEqual(project["status"], "Submitted")
        self.assertNotEqual(project["status"], "Verified")
        self.assertEqual(len(project["tech_stack"]), 3)  # deduplicated case-insensitively
        project_id = project["id"]

        # Listing & filtering
        list_res = self.client.get(
            "/api/projects?scope=mine&category=Web%20Development&search=Planner",
            headers=self._headers(student_token),
        )
        self.assertEqual(list_res.status_code, 200)
        self.assertTrue(any(p["id"] == project_id for p in list_res.json()["items"]))

        # Owner update
        upd_res = self.client.put(
            f"/api/projects/{project_id}",
            headers=self._headers(student_token),
            json={
                "title": "Campus Study Planner v2",
                "documentation_url": "https://docs.example.com/study-planner",
            },
        )
        self.assertEqual(upd_res.status_code, 200, upd_res.text)
        self.assertEqual(upd_res.json()["title"], "Campus Study Planner v2")

        # Non-owner student cannot edit or delete
        self.assertEqual(
            self.client.put(
                f"/api/projects/{project_id}",
                headers=self._headers(other_token),
                json={"title": "Hijacked"},
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.delete(
                f"/api/projects/{project_id}",
                headers=self._headers(other_token),
            ).status_code,
            403,
        )

        # Student cannot self-verify
        self.assertEqual(
            self.client.put(
                f"/api/projects/{project_id}/review",
                headers=self._headers(student_token),
                json={"status": "Verified", "mentor_feedback": "Self approval attempt."},
            ).status_code,
            403,
        )

        # Mentor reviews and verifies project
        rev_res = self.client.put(
            f"/api/projects/{project_id}/review",
            headers=self._headers(mentor_token),
            json={
                "status": "Verified",
                "mentor_feedback": "Clean architecture, working endpoints, and clear documentation.",
            },
        )
        self.assertEqual(rev_res.status_code, 200, rev_res.text)
        self.assertEqual(rev_res.json()["status"], "Verified")
        self.assertIsNotNone(rev_res.json()["verified_at"])

        # Owner cannot edit verified project directly
        locked_res = self.client.put(
            f"/api/projects/{project_id}",
            headers=self._headers(student_token),
            json={"title": "Post-verification edit"},
        )
        self.assertEqual(locked_res.status_code, 400)

        # Owner can delete own project
        del_res = self.client.delete(
            f"/api/projects/{project_id}",
            headers=self._headers(student_token),
        )
        self.assertEqual(del_res.status_code, 200)
        self.assertEqual(
            self.client.get(f"/api/projects/{project_id}", headers=self._headers(student_token)).status_code,
            404,
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
