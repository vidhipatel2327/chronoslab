"""Tests for background analytical job management."""

from time import monotonic, sleep

import pytest
from chronoslab.core.exceptions import ExperimentError
from chronoslab.services.jobs import JobManager


@pytest.fixture
def manager():
    jobs = JobManager()

    yield jobs

    jobs.close()


def wait_for_job(manager, identifier):
    deadline = monotonic() + 10

    while monotonic() < deadline:
        job = manager.get(identifier)

        if job["status"] in {"completed", "failed"} and job["finished_at"] is not None:
            return job

        sleep(0.01)

    raise AssertionError("Background job timed out.")


def test_successful_job(manager):
    job = manager.submit(
        "Test",
        lambda progress: {"value": 42},
    )

    result = wait_for_job(manager, job["id"])

    assert result["status"] == "completed"
    assert result["result"]["value"] == 42
    assert result["progress"] == 100


def test_failed_job(manager):
    def broken(progress):
        raise RuntimeError("Test failure")

    job = manager.submit("Broken", broken)

    result = wait_for_job(manager, job["id"])

    assert result["status"] == "failed"
    assert result["error"] == "Test failure"


def test_progress_reporting(manager):
    def operation(progress):
        progress(50, "Halfway")
        return {"finished": True}

    job = manager.submit("Progress", operation)

    result = wait_for_job(manager, job["id"])

    assert result["progress"] == 100


def test_missing_job(manager):
    with pytest.raises(ExperimentError):
        manager.get("missing")


def test_job_listing(manager):
    job = manager.submit(
        "Test",
        lambda progress: 123,
    )

    wait_for_job(manager, job["id"])

    jobs = manager.list_jobs()

    assert len(jobs) == 1
    assert "result" not in jobs[0]


def test_job_snapshot_is_independent(manager):
    job = manager.submit(
        "Original",
        lambda progress: 1,
    )

    snapshot = manager.get(job["id"])
    snapshot["name"] = "Modified"

    assert manager.get(job["id"])["name"] == "Original"


def test_closed_manager():
    manager = JobManager()
    manager.close()

    with pytest.raises(ExperimentError):
        manager.submit(
            "Closed",
            lambda progress: 1,
        )


def test_completed_job_eviction():
    manager = JobManager(max_jobs=1)

    try:
        first = manager.submit(
            "First",
            lambda progress: 1,
        )

        wait_for_job(manager, first["id"])

        second = manager.submit(
            "Second",
            lambda progress: 2,
        )

        result = wait_for_job(manager, second["id"])

        assert result["result"] == 2
        assert len(manager.list_jobs()) == 1

    finally:
        manager.close()
