"""NetScope API application factory."""

from __future__ import annotations

import logging
import time
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware

from app.api.v1.router import api_router
from app.core.config import API_VERSION, Settings, get_settings
from app.core.logging import configure_logging
from app.db.session import create_db_engine, create_session_factory
from app.services.engine_probe import CachedEngineProbe
from app.websocket.live import router as ws_router

log = logging.getLogger("netscope.api")


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    configure_logging(settings.log_level)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.settings = settings
        app.state.started_monotonic = time.monotonic()
        app.state.db_engine = create_db_engine(settings.database_url)
        app.state.session_factory = create_session_factory(app.state.db_engine)
        app.state.engine_probe = CachedEngineProbe(
            settings.engine_path,
            timeout=settings.engine_probe_timeout_seconds,
            ttl=settings.engine_probe_cache_seconds,
        )
        log.info("NetScope API %s starting (%s)", API_VERSION, settings.environment)
        try:
            yield
        finally:
            app.state.db_engine.dispose()
            log.info("NetScope API stopped")

    app = FastAPI(
        title="NetScope API",
        version=API_VERSION,
        description="Network intelligence and monitoring platform. Understand Your Network. See Every Connection.",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE"],
        allow_headers=["Content-Type"],
    )
    # Added last so it runs first: reject unexpected Host headers (DNS
    # rebinding) before anything else sees the request, HTTP and WebSocket.
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.allowed_hosts)
    app.include_router(api_router)
    app.include_router(ws_router)
    return app
