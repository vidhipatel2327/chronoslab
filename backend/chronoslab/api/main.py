"""ChronosLab FastAPI application."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import (
    TrustedHostMiddleware,
)
from fastapi.responses import JSONResponse

from chronoslab.api.config import (
    ALLOWED_HOSTS,
    ALLOWED_ORIGINS,
    API_PREFIX,
)
from chronoslab.api.routes import (
    analytics,
    datasets,
    experiments,
    explainability,
    jobs,
    registry,
    samples,
    system,
)
from chronoslab.core.config import get_settings
from chronoslab.core.exceptions import ChronosLabError
from chronoslab.database.session import Database
from chronoslab.services.jobs import JobManager

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize and release application resources."""

    database = Database()
    database.initialize()

    app.state.database = database
    app.state.jobs = JobManager()

    try:
        yield

    finally:
        app.state.jobs.close()
        database.close()


def create_app() -> FastAPI:
    """Create a configured ChronosLab application."""

    settings = get_settings()

    app = FastAPI(
        title="ChronosLab API",
        version=settings.app_version,
        description=(
            "Advanced time-series intelligence, "
            "predictive analytics, anomaly detection, "
            "explainable AI, and experiment management."
        ),
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=ALLOWED_ORIGINS,
        allow_credentials=False,
        allow_methods=["GET", "POST", "DELETE"],
        allow_headers=["Content-Type"],
    )

    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=ALLOWED_HOSTS,
    )

    @app.exception_handler(ChronosLabError)
    async def application_error(
        request: Request,
        exc: ChronosLabError,
    ):
        return JSONResponse(
            status_code=400,
            content={
                "error": type(exc).__name__,
                "detail": str(exc),
            },
        )

    @app.exception_handler(Exception)
    async def unexpected_error(
        request: Request,
        exc: Exception,
    ):
        logger.error(
            "Unhandled application error",
            exc_info=exc,
        )

        return JSONResponse(
            status_code=500,
            content={
                "error": "InternalServerError",
                "detail": "An unexpected error occurred.",
            },
        )

    @app.get("/", tags=["Application"])
    def root():
        return {
            "application": "ChronosLab",
            "version": settings.app_version,
            "documentation": "/docs",
            "api_prefix": API_PREFIX,
        }

    app.include_router(
        system.router,
        prefix=API_PREFIX,
    )

    app.include_router(
        datasets.router,
        prefix=API_PREFIX,
    )

    app.include_router(
        samples.router,
        prefix=API_PREFIX,
    )

    app.include_router(
        analytics.router,
        prefix=API_PREFIX,
    )

    app.include_router(
        jobs.router,
        prefix=API_PREFIX,
    )

    app.include_router(
        explainability.router,
        prefix=API_PREFIX,
    )

    app.include_router(
        experiments.router,
        prefix=API_PREFIX,
    )

    app.include_router(
        registry.router,
        prefix=API_PREFIX,
    )

    return app


app = create_app()
