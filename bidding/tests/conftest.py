"""Shared pytest fixtures for the Live Bidding backend test suite."""

from __future__ import annotations

import faulthandler
import sys
from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session, sessionmaker

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from bidding.backend.database import create_db_engine, get_db, init_db
from bidding.backend.main import create_fastapi_app

PER_TEST_TIMEOUT_SECONDS = 20


@pytest.fixture(autouse=True)
def _per_test_timeout_watchdog() -> Generator[None, None, None]:
    """Fail fast with a traceback if any test blocks indefinitely."""
    faulthandler.dump_traceback_later(
        PER_TEST_TIMEOUT_SECONDS,
        file=sys.stderr,
        exit=True,
    )
    try:
        yield
    finally:
        faulthandler.cancel_dump_traceback_later()


@pytest.fixture()
def test_db(
    tmp_path: Path,
) -> Generator[tuple[Engine, sessionmaker[Session]], None, None]:
    """Create an isolated temporary SQLite database for each test."""
    db_file = tmp_path / "test_bidding.db"
    engine = create_db_engine(f"sqlite:///{db_file.as_posix()}")
    testing_session_local = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=engine,
        future=True,
    )
    init_db(engine)
    try:
        yield engine, testing_session_local
    finally:
        engine.dispose()


@pytest.fixture()
def fastapi_test_app(
    test_db: tuple[Engine, sessionmaker[Session]],
) -> FastAPI:
    """FastAPI test application wired to the isolated temporary SQLite database."""
    _engine, testing_session_local = test_db
    app = create_fastapi_app(initialize_db=False)

    def override_get_db() -> Generator[Session, None, None]:
        db = testing_session_local()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    return app


@pytest.fixture()
def client(fastapi_test_app: FastAPI) -> Generator[TestClient, None, None]:
    """Synchronous HTTP test client for FastAPI endpoints."""
    with TestClient(fastapi_test_app) as test_client:
        yield test_client
