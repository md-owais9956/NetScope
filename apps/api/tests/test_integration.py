"""Tests that exercise real artifacts instead of fakes (audit finding P3-8)."""

from __future__ import annotations

from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect

from app.core.config import API_ROOT
from app.services.engine_probe import locate_engine, probe_engine


def test_alembic_upgrade_head_on_fresh_database(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    db = tmp_path / "migrated.db"
    monkeypatch.setenv("NETSCOPE_DATABASE_URL", f"sqlite:///{db.as_posix()}")
    monkeypatch.chdir(API_ROOT)

    command.upgrade(Config(str(API_ROOT / "alembic.ini")), "head")

    assert db.is_file()
    assert "alembic_version" in inspect(create_engine(f"sqlite:///{db.as_posix()}")).get_table_names()


def test_real_engine_binary_satisfies_health_contract() -> None:
    """Runs the C++ engine built by scripts/build-engine.ps1, if present."""
    binary = locate_engine(None)
    if binary is None:
        pytest.skip("netscope-engine not built; run scripts/build-engine.ps1")

    result = probe_engine(binary, timeout=30)

    assert result.status == "ok", result.detail
    assert result.info is not None
    assert result.info.build.cxx_standard >= 202002
    # Audit P1-1: nothing may claim capture support before it is implemented.
    assert result.info.capabilities.live_capture is False
    assert result.info.capabilities.offline_capture is False
