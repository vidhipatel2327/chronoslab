"""Thread-safe background analytical job management."""

from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from datetime import UTC, datetime
from threading import RLock
from uuid import uuid4

from chronoslab.core.exceptions import ExperimentError


def timestamp() -> str:
    """Return an ISO-formatted UTC timestamp."""

    return datetime.now(UTC).isoformat()


class JobManager:
    """Manage bounded background analytical operations."""

    def __init__(
        self,
        max_workers: int = 1,
        max_jobs: int = 100,
    ):
        self.executor = ThreadPoolExecutor(
            max_workers=max_workers,
            thread_name_prefix="chronoslab",
        )

        self.max_jobs = max_jobs
        self.jobs: dict[str, dict] = {}
        self.lock = RLock()
        self.closed = False

    def submit(
        self,
        name: str,
        operation: Callable,
    ) -> dict:
        """Queue a new background operation."""

        with self.lock:
            if self.closed:
                raise ExperimentError("Job manager is closed.")

            if len(self.jobs) >= self.max_jobs:
                removable = [
                    key
                    for key, job in self.jobs.items()
                    if job["status"] in {"completed", "failed"}
                ]

                if not removable:
                    raise ExperimentError("Background job capacity reached.")

                del self.jobs[removable[0]]

            identifier = str(uuid4())

            self.jobs[identifier] = {
                "id": identifier,
                "name": name,
                "status": "pending",
                "progress": 0,
                "message": "Waiting to start",
                "created_at": timestamp(),
                "started_at": None,
                "finished_at": None,
                "result": None,
                "error": None,
            }

            self.executor.submit(
                self._execute,
                identifier,
                operation,
            )

            return deepcopy(self.jobs[identifier])

    def _execute(
        self,
        identifier: str,
        operation: Callable,
    ) -> None:
        """Execute an operation and record its outcome."""

        with self.lock:
            job = self.jobs[identifier]
            job["status"] = "running"
            job["started_at"] = timestamp()
            job["message"] = "Processing"

        def progress(value: int, message: str):
            with self.lock:
                job = self.jobs[identifier]

                job["progress"] = max(
                    job["progress"],
                    min(99, max(0, int(value))),
                )

                job["message"] = message

        try:
            result = operation(progress)

            with self.lock:
                job = self.jobs[identifier]
                job["status"] = "completed"
                job["progress"] = 100
                job["message"] = "Completed"
                job["result"] = result

        except Exception as exc:
            with self.lock:
                job = self.jobs[identifier]
                job["status"] = "failed"
                job["message"] = "Operation failed"
                job["error"] = str(exc)

        finally:
            with self.lock:
                self.jobs[identifier]["finished_at"] = timestamp()

    def get(self, identifier: str) -> dict:
        """Retrieve a snapshot of a background job."""

        with self.lock:
            if identifier not in self.jobs:
                raise ExperimentError("Background job not found.")

            return deepcopy(self.jobs[identifier])

    def list_jobs(self) -> list[dict]:
        """List jobs without including large result payloads."""

        with self.lock:
            return [
                {key: deepcopy(value) for key, value in job.items() if key != "result"}
                for job in reversed(list(self.jobs.values()))
            ]

    def close(self) -> None:
        """Release background execution resources."""

        with self.lock:
            self.closed = True

        self.executor.shutdown(wait=True)
