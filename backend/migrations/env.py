from alembic import context

from app.core.config import Settings
from app.db.session import Base, build_engine
from app.models.ticket import Ticket  # Registers the tickets table on Base.metadata.
from app.models.workspace import Analysis, Category, Job

url = Settings().database_url.get_secret_value()
metadata = Base.metadata


def run_migrations():
    with context.begin_transaction():
        context.run_migrations()


if context.is_offline_mode():
    context.configure(url=url, target_metadata=metadata, literal_binds=True)
    run_migrations()
else:
    engine = build_engine(url)
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=metadata)
        run_migrations()
    engine.dispose()
