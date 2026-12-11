"""ORM models.

Importing this package registers every model on ``Base.metadata`` so Alembic
autogenerate can see them. Capture, traffic, device, endpoint and alert models
arrive with Milestone 3 (see docs/architecture.md).
"""

from app.db.base import Base

__all__ = ["Base"]
