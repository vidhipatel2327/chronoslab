"""Database connection and session management."""

from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from chronoslab.core.config import get_settings


class Base(DeclarativeBase):
    """Base class for persistent database models."""


class Database:
    """Manage SQLite connections and transactions."""

    def __init__(self, path: str | Path | None = None):
        if path is None:
            path = get_settings().artifacts_dir / "chronoslab.db"

        self.path = Path(path).expanduser().resolve()

        self.path.parent.mkdir(parents=True, exist_ok=True)

        self.engine = create_engine(
            f"sqlite:///{self.path}",
            connect_args={
                "check_same_thread": False,
                "timeout": 30,
            },
        )

        @event.listens_for(self.engine, "connect")
        def configure_sqlite(connection, _):
            cursor = connection.cursor()

            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.execute("PRAGMA journal_mode=WAL")
            cursor.execute("PRAGMA busy_timeout=30000")

            cursor.close()

        self.session_factory = sessionmaker(
            bind=self.engine,
            expire_on_commit=False,
        )

    def initialize(self) -> None:
        """Create registered database tables."""

        from chronoslab.database import models

        _ = models

        Base.metadata.create_all(self.engine)

    @contextmanager
    def session(self) -> Iterator[Session]:
        """Provide transactional database access."""

        session = self.session_factory()

        try:
            yield session
            session.commit()

        except Exception:
            session.rollback()
            raise

        finally:
            session.close()

    def close(self) -> None:
        """Release database connections."""

        self.engine.dispose()
