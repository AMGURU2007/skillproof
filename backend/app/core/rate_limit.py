"""Simple in-memory sliding-window rate limiter for API protection."""

from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict

from fastapi import HTTPException, Request, status

from app.core.config import settings


class RateLimiter:
    """Thread-safe per-IP sliding-window rate limiter."""

    def __init__(self, max_requests: int = 60, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            queue = self._hits[key]
            while queue and queue[0] <= cutoff:
                queue.popleft()
            if len(queue) >= self.max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please wait a moment and try again.",
                )
            queue.append(now)


auth_limiter = RateLimiter(max_requests=max(30, settings.RATE_LIMIT_PER_MINUTE), window_seconds=60)
submission_limiter = RateLimiter(max_requests=max(20, settings.RATE_LIMIT_PER_MINUTE), window_seconds=60)


def rate_limit_auth(request: Request) -> None:
    if settings.ENVIRONMENT == "test":
        return
    client_ip = request.client.host if request.client else "unknown"
    auth_limiter.check(f"auth:{client_ip}")


def rate_limit_submissions(request: Request) -> None:
    if settings.ENVIRONMENT == "test":
        return
    client_ip = request.client.host if request.client else "unknown"
    submission_limiter.check(f"sub:{client_ip}")
