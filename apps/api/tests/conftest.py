from __future__ import annotations

import os
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import create_app


@pytest.fixture(autouse=True)
def _isolate_environment(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    """Tests must not depend on NETSCOPE_* variables in the developer's shell (audit P3-6)."""
    for name in list(os.environ):
        if name.startswith("NETSCOPE_"):
            monkeypatch.delenv(name)
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    return Settings(
        environment="test",
        database_url=f"sqlite:///{(tmp_path / 'test.db').as_posix()}",
        # Point at a path that does not exist so tests never depend on whether
        # the developer has built the engine. Engine-present cases use a fake.
        engine_path=tmp_path / "no-engine-here",
        engine_probe_cache_seconds=0,
        ws_heartbeat_seconds=0.5,
        cors_origins=["http://localhost:3000"],
        # Starlette's TestClient sends "Host: testserver".
        allowed_hosts=["testserver", "127.0.0.1", "localhost"],
        _env_file=None,
    )


@pytest.fixture
def client(settings: Settings) -> Iterator[TestClient]:
    with TestClient(create_app(settings)) as c:
        yield c
