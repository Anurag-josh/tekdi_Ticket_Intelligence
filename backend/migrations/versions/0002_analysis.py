"""Persist outcomes, configured labels and CSV runs independently of ticket input."""
from alembic import op
import sqlalchemy as sa

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table("analyses",
        sa.Column("ticket_id", sa.Uuid(), sa.ForeignKey("tickets.id"), primary_key=True),
        sa.Column("category", sa.String(90), nullable=False),
        sa.Column("team", sa.String(60), nullable=False),
        sa.Column("sentiment", sa.String(12), nullable=False),
        sa.Column("priority", sa.String(15), nullable=False),
        sa.Column("evidence", sa.JSON(), nullable=False),
        sa.Column("decision", sa.String(10)),
        sa.Column("fingerprint", sa.String(64), unique=True))
    op.create_table("categories",
        sa.Column("name", sa.String(90), primary_key=True),
        sa.Column("keywords", sa.JSON(), nullable=False),
        sa.Column("team", sa.String(60), nullable=False))
    op.create_table("jobs",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("created", sa.DateTime(timezone=True), nullable=False),
        sa.Column("state", sa.String(20), nullable=False),
        sa.Column("total", sa.Integer(), nullable=False),
        sa.Column("results", sa.JSON(), nullable=False))


def downgrade():
    for table in ("jobs", "categories", "analyses"):
        op.drop_table(table)
