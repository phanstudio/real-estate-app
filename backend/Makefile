.PHONY: up migrate revision test seed

up:
	uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8001

migrate:
	uv run alembic upgrade head

revision:
	uv run alembic revision --autogenerate -m "$(m)"

test:
	uv run pytest

seed:
	uv run python -m app.seed
