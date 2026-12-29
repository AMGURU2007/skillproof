"""Modular AI & transparent rule-based analysis service layer.

IMPORTANT TRANSPARENCY NOTE:
- When a valid AI_API_KEY is configured in environment variables, this service
  can invoke an LLM API to provide preliminary rubric-based feedback.
- When AI_API_KEY is NOT configured (or if the external call fails), the service
  transparently falls back to deterministic, rule-based heuristic analysis.
- It NEVER pretends that rule-based analysis is an AI model evaluation.
- In ALL modes, automated evaluations are strictly PRELIMINARY and do not
  mark a submission or skill as 'Verified' — mentor verification is required.
"""

from __future__ import annotations

import json
import logging
import re
from typing import Any, Dict, List

from app.core.config import settings
from app.models.models import Challenge, EvaluationCriterion, Submission

logger = logging.getLogger("skillproof.ai_service")

# Technical keyword banks per category for transparent rule-based assessment
CATEGORY_KEYWORDS: Dict[str, List[str]] = {
    "Python": [
        "def ", "class ", "return", "try", "except", "pytest", "unittest", "async",
        "list comprehension", "dictionary", "api", "fastapi", "flask", "sqlalchemy",
        "validation", "error handling", "decorator", "type hint", "oop", "modular",
    ],
    "Web Development": [
        "html", "css", "javascript", "react", "component", "state", "responsive",
        "accessibility", "semantic", "localstorage", "fetch", "api", "event", "form",
        "crud", "flex", "grid", "tailwind", "validation", "ux",
    ],
    "Programming": [
        "algorithm", "complexity", "edge case", "refactor", "modular", "function",
        "test", "error", "validation", "input", "output", "loop", "condition",
        "recursion", "debug", "maintainable", "clean", "design",
    ],
    "Data Structures": [
        "array", "hash", "map", "dict", "stack", "queue", "tree", "graph", "heap",
        "linked list", "time complexity", "space complexity", "o(n)", "o(log n)",
        "o(1)", "traversal", "edge case", "binary search", "sorting",
    ],
    "Database Management": [
        "sql", "select", "join", "index", "primary key", "foreign key", "normalization",
        "schema", "constraint", "transaction", "postgresql", "aggregate", "group by",
        "acid", "query", "migration", "relationship", "unique",
    ],
    "Artificial Intelligence": [
        "model", "dataset", "train", "validation", "accuracy", "precision", "recall",
        "f1", "overfitting", "feature", "prompt", "evaluation", "baseline", "bias",
        "ethics", "embedding", "pipeline", "metric", "inference",
    ],
    "Data Analysis": [
        "pandas", "numpy", "cleaning", "missing values", "outlier", "correlation",
        "visualization", "chart", "insight", "distribution", "mean", "median",
        "aggregation", "hypothesis", "kpi", "dashboard", "trend",
    ],
    "Problem-Solving": [
        "approach", "breakdown", "constraint", "trade-off", "alternative", "edge case",
        "assumption", "validation", "step", "solution", "testing", "scalable",
        "risk", "metric", "root cause", "iteration",
    ],
    "UI/UX Design": [
        "wireframe", "user flow", "accessibility", "contrast", "hierarchy", "feedback",
        "prototype", "responsive", "usability", "heuristic", "component", "spacing",
        "typography", "empty state", "error state", "persona",
    ],
}

STRUCTURE_SIGNALS = [
    "approach", "architecture", "design", "implementation", "testing", "test",
    "trade-off", "limitation", "edge case", "future", "improvement", "conclusion",
    "feature", "requirement", "api", "database", "validation", "security",
]


def get_ai_status() -> Dict[str, Any]:
    """Expose honest status of the AI service layer."""
    if settings.ai_enabled:
        return {
            "ai_configured": True,
            "provider": settings.AI_PROVIDER,
            "model": settings.AI_MODEL,
            "mode": "ai_assisted_preliminary",
            "disclosure": (
                "An external AI API key is configured for preliminary feedback assistance. "
                "Human mentor review is still required for Verified status."
            ),
        }
    return {
        "ai_configured": False,
        "provider": "local_rule_engine",
        "model": None,
        "mode": "rule_based_preliminary",
        "disclosure": (
            "No external AI API key is configured. Preliminary scoring uses a transparent, "
            "deterministic rule-based rubric evaluator (NOT an LLM). Mentor review is required "
            "for Verified status."
        ),
    }


def _clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    return round(max(low, min(high, value)), 1)


def _rule_based_evaluate(
    submission: Submission,
    challenge: Challenge,
    criteria: List[EvaluationCriterion],
) -> Dict[str, Any]:
    """Transparent, explainable weighted rubric evaluation without an LLM."""
    combined_text = " ".join(
        filter(
            None,
            [
                submission.title or "",
                submission.answer_text or "",
                submission.project_description or "",
            ],
        )
    )
    lower_text = combined_text.lower()
    words = re.findall(r"\b[\w'-]+\b", lower_text)
    word_count = len(words)
    sentences = [s.strip() for s in re.split(r"[.!?\n]+", combined_text) if len(s.strip()) > 10]
    has_code_blocks = "```" in combined_text or bool(
        re.search(r"\b(def |class |function |const |let |SELECT |CREATE TABLE|import )\b", combined_text)
    )
    has_repo = bool(submission.repo_url)
    has_demo = bool(submission.demo_url)
    extra_links_count = len(submission.supporting_links or [])

    # Match challenge category keywords + skill names
    category_bank = CATEGORY_KEYWORDS.get(challenge.category, CATEGORY_KEYWORDS["Programming"])
    skill_names = [link.skill.name.lower() for link in challenge.skill_links if link.skill]
    matched_keywords = sorted({kw for kw in category_bank if kw.strip() in lower_text})
    matched_skills = sorted({sk for sk in skill_names if sk in lower_text})
    structure_hits = sorted({kw for kw in STRUCTURE_SIGNALS if kw in lower_text})

    # Length & substance signals (carefully calibrated so short answers score honestly lower)
    depth_ratio = min(1.0, word_count / 180.0)
    keyword_ratio = min(1.0, (len(matched_keywords) + len(matched_skills)) / max(4, min(8, len(category_bank) // 2)))
    structure_ratio = min(1.0, len(structure_hits) / 5.0)
    artifact_bonus = (12.0 if has_repo else 0.0) + (8.0 if has_demo else 0.0) + min(6.0, extra_links_count * 3.0)
    code_bonus = 10.0 if has_code_blocks else 0.0
    heading_or_list_bonus = 6.0 if re.search(r"(^|\n)\s*(#|-|\*|\d+\.)\s+", combined_text) else 0.0

    # Criterion-specific transparent calculations
    raw_by_key: Dict[str, tuple[float, str]] = {
        "technical_correctness": (
            _clamp(34 + 34 * keyword_ratio + 16 * depth_ratio + code_bonus + (6 if has_repo else 0)),
            f"Matched {len(matched_keywords)} domain indicators and {len(matched_skills)} challenge skill term(s); "
            f"{'includes code/technical snippets' if has_code_blocks else 'no code/query snippet detected'}.",
        ),
        "problem_solving": (
            _clamp(32 + 32 * structure_ratio + 22 * depth_ratio + (8 if "edge case" in lower_text or "trade-off" in lower_text else 0)),
            f"Detected {len(structure_hits)} structured reasoning marker(s) "
            f"({', '.join(structure_hits[:5]) if structure_hits else 'none explicitly mentioned'}).",
        ),
        "implementation_quality": (
            _clamp(30 + 26 * depth_ratio + heading_or_list_bonus + code_bonus + artifact_bonus * 0.7),
            f"Evidence artifacts: {'repository URL attached' if has_repo else 'no repo URL'}, "
            f"{'live demo attached' if has_demo else 'no demo URL'}, {extra_links_count} supporting link(s).",
        ),
        "creativity_innovation": (
            _clamp(38 + 20 * min(1.0, len(sentences) / 10.0) + (14 if has_demo else 0) + (10 if "alternative" in lower_text or "improve" in lower_text or "extension" in lower_text else 0) + 12 * keyword_ratio),
            "Checks for extensions, alternative approaches, trade-off reflection, or interactive demo evidence.",
        ),
        "completeness": (
            _clamp(28 + 38 * depth_ratio + (12 if has_repo else 0) + (8 if has_demo else 0) + (8 if submission.project_description else 0) + (6 if heading_or_list_bonus else 0)),
            f"Submission length: {word_count} word(s), {len(sentences)} substantive sentence(s); "
            f"{'includes project description' if submission.project_description else 'missing project description'}.",
        ),
        "practical_applicability": (
            _clamp(36 + 24 * depth_ratio + (15 if has_demo else 0) + (12 if has_repo else 0) + (10 if any(w in lower_text for w in ("user", "real-world", "deploy", "workflow", "production", "student")) else 0)),
            "Evaluates whether the submission connects implementation to real-world usage, deployment, or user outcomes.",
        ),
    }

    criterion_results = []
    overall_weighted = 0.0
    for c in sorted(criteria, key=lambda x: x.display_order):
        score, rationale = raw_by_key.get(
            c.key,
            (_clamp(40 + 30 * depth_ratio + 20 * keyword_ratio), "Baseline rubric heuristic."),
        )
        weighted = round(score * (c.weight / 100.0), 2)
        overall_weighted += weighted
        criterion_results.append(
            {
                "criterion_id": c.id,
                "key": c.key,
                "name": c.name,
                "weight": c.weight,
                "score": score,
                "weighted_score": weighted,
                "rationale": rationale,
            }
        )

    overall_score = round(overall_weighted, 1)

    strengths: List[str] = []
    improvements: List[str] = []

    if has_repo:
        strengths.append("Provided a source repository link for inspectable code evidence.")
    else:
        improvements.append("Attach a public GitHub repository URL so mentors can verify implementation quality.")

    if has_demo:
        strengths.append("Included a live demo or deployed preview URL.")
    else:
        improvements.append("Add a live demo link or screenshots URL to strengthen practical applicability.")

    if matched_keywords:
        strengths.append(
            f"Referenced relevant {challenge.category} concepts ({', '.join(matched_keywords[:5])})."
        )
    else:
        improvements.append(
            f"Explicitly document core {challenge.category} concepts, design choices, and trade-offs."
        )

    if word_count >= 120:
        strengths.append(f"Detailed written walkthrough ({word_count} words) supporting evaluation clarity.")
    else:
        improvements.append(
            "Expand the technical explanation (aim for 150+ words) covering approach, edge cases, and testing."
        )

    if has_code_blocks:
        strengths.append("Included concrete code or query snippets demonstrating implementation thinking.")
    else:
        improvements.append("Include key code snippets, schema definitions, or architecture notes.")

    if "test" not in lower_text and "edge case" not in lower_text:
        improvements.append("Describe how you tested your solution and handled edge cases or errors.")

    if not strengths:
        strengths.append("Submission captured initial attempt and is queued for mentor review.")

    skills_demonstrated = [link.skill.name for link in challenge.skill_links if link.skill]

    feedback = (
        f"Preliminary rule-based rubric evaluation completed for '{challenge.title}'. "
        f"Weighted score: {overall_score}/100 based on {word_count} words of explanation, "
        f"{len(matched_keywords)} domain indicators, and "
        f"{'linked repository/demo artifacts' if (has_repo or has_demo) else 'text-only evidence'}. "
        f"This score is a transparent heuristic estimate — a mentor must review the actual "
        f"artifacts before marking your skills as Verified."
    )

    return {
        "evaluation_mode": "rule_based_preliminary",
        "overall_score": overall_score,
        "criterion_scores": criterion_results,
        "strengths": strengths[:5],
        "improvements": improvements[:5],
        "feedback": feedback,
        "skills_demonstrated": skills_demonstrated,
        "confidence_note": (
            "Rule-Based Preliminary Check: Computed deterministically from text structure, "
            "rubric keyword coverage, code snippet presence, and attached evidence links. "
            "No external LLM was called. No student code was executed on the server. "
            "Mentor review is required for final verification."
        ),
    }


def _try_llm_evaluate(
    submission: Submission,
    challenge: Challenge,
    criteria: List[EvaluationCriterion],
) -> Dict[str, Any] | None:
    """Optional LLM-assisted preliminary evaluation when AI_API_KEY is configured."""
    if not settings.ai_enabled:
        return None
    try:
        from openai import OpenAI

        client_kwargs: Dict[str, Any] = {"api_key": settings.AI_API_KEY}
        if settings.AI_BASE_URL:
            client_kwargs["base_url"] = settings.AI_BASE_URL
        client = OpenAI(**client_kwargs)

        criteria_desc = [
            {"key": c.key, "name": c.name, "weight": c.weight, "description": c.description}
            for c in sorted(criteria, key=lambda x: x.display_order)
        ]
        skills = [link.skill.name for link in challenge.skill_links if link.skill]

        prompt = (
            "You are a fair, constructive preliminary evaluator for SkillProof AI. "
            "Score this student submission STRICTLY as a preliminary assessment (do NOT claim final verification). "
            "Return valid JSON ONLY with keys: "
            "scores (dict mapping criterion key -> {score: 0-100 number, rationale: string}), "
            "strengths (list of 2-4 concise strings), "
            "improvements (list of 2-4 concise strings), "
            "feedback (string).\n\n"
            f"Challenge: {challenge.title}\nCategory: {challenge.category}\n"
            f"Difficulty: {challenge.difficulty}\nRequired Skills: {', '.join(skills)}\n"
            f"Rubric: {challenge.evaluation_rubric}\n"
            f"Criteria: {json.dumps(criteria_desc)}\n\n"
            f"Submission Title: {submission.title or 'N/A'}\n"
            f"Repo URL: {submission.repo_url or 'None'}\n"
            f"Demo URL: {submission.demo_url or 'None'}\n"
            f"Project Description: {submission.project_description or 'None'}\n"
            f"Answer:\n{submission.answer_text[:6000]}"
        )

        response = client.chat.completions.create(
            model=settings.AI_MODEL,
            messages=[
                {"role": "system", "content": "Return JSON only. Do not include markdown fences."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.2,
            max_tokens=900,
        )
        raw = (response.choices[0].message.content or "").strip()
        raw = re.sub(r"^```(?:json)?|```$", "", raw, flags=re.MULTILINE).strip()
        parsed = json.loads(raw)

        scores_map = parsed.get("scores", {})
        criterion_results = []
        overall_weighted = 0.0
        for c in sorted(criteria, key=lambda x: x.display_order):
            entry = scores_map.get(c.key, {})
            score = _clamp(float(entry.get("score", 60.0)))
            weighted = round(score * (c.weight / 100.0), 2)
            overall_weighted += weighted
            criterion_results.append(
                {
                    "criterion_id": c.id,
                    "key": c.key,
                    "name": c.name,
                    "weight": c.weight,
                    "score": score,
                    "weighted_score": weighted,
                    "rationale": str(entry.get("rationale", "Preliminary AI-assisted rubric note."))[:500],
                }
            )

        return {
            "evaluation_mode": "ai_assisted_preliminary",
            "overall_score": round(overall_weighted, 1),
            "criterion_scores": criterion_results,
            "strengths": [str(s) for s in parsed.get("strengths", [])][:5],
            "improvements": [str(s) for s in parsed.get("improvements", [])][:5],
            "feedback": str(parsed.get("feedback", "Preliminary AI-assisted feedback generated.")),
            "skills_demonstrated": skills,
            "confidence_note": (
                f"AI-Assisted Preliminary Assessment ({settings.AI_MODEL}): Automated feedback is "
                "advisory and preliminary only. No student code was executed on the server. "
                "A human mentor must verify the submission before skills become Verified."
            ),
        }
    except Exception as exc:
        logger.warning("LLM evaluation failed (%s); falling back to rule-based evaluator.", type(exc).__name__)
        return None


def analyze_submission(
    submission: Submission,
    challenge: Challenge,
    criteria: List[EvaluationCriterion],
) -> Dict[str, Any]:
    """Run optional AI evaluation or transparent rule-based fallback."""
    llm_result = _try_llm_evaluate(submission, challenge, criteria)
    if llm_result is not None:
        return llm_result
    return _rule_based_evaluate(submission, challenge, criteria)
