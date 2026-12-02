import argparse
from collections import Counter

from sqlmodel import SQLModel, Session, select

from ..database import create_db_and_tables, engine
from ..models.ops import OpsReviewCase
from ..models.property import Property
from ..models.review import Review, ReviewDispute, ReviewPromptState
from ..models.user import User
from . import seed_data


def _price_band(price_ngn: int) -> str:
    if price_ngn <= 1_000_000:
        return "300k - 1M"
    if price_ngn <= 3_000_000:
        return "1M - 3M"
    if price_ngn <= 8_000_000:
        return "3M - 8M"
    if price_ngn <= 18_000_000:
        return "8M - 18M"
    if price_ngn <= 35_000_000:
        return "18M - 35M"
    if price_ngn <= 50_000_000:
        return "35M - 50M"
    return "50M+"


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed JajaRent Real Estate database.")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Drop and recreate all tables before seeding.",
    )
    args = parser.parse_args()

    if args.reset:
        from .. import models  # noqa: F401

        SQLModel.metadata.drop_all(engine)

    create_db_and_tables()
    with Session(engine) as session:
        summary = seed_data(session)

        users = session.exec(select(User)).all()
        props = session.exec(select(Property)).all()
        reviews = session.exec(select(Review)).all()
        disputes = session.exec(select(ReviewDispute)).all()
        cases = session.exec(select(OpsReviewCase)).all()
        prompts = session.exec(select(ReviewPromptState)).all()

    state_counts = Counter(p.state for p in props)
    band_counts = Counter(_price_band(p.price_ngn) for p in props)
    rev_status_counts = Counter(r.moderation_status for r in reviews)

    print("=== JajaRent Seed Complete ===")
    print(f"Newly inserted -> users: {summary['users_added']}, catalog_props: {summary['catalog_properties_added']}, reviews: {summary['reviews_and_ops']['reviews']}")
    print(f"Totals -> users: {len(users)}, properties: {len(props)}, reviews: {len(reviews)}, disputes: {len(disputes)}, ops_cases: {len(cases)}, review_prompts: {len(prompts)}")
    print("Properties by state:", dict(sorted(state_counts.items())))
    print("Properties by price band:", dict(band_counts))
    print("Reviews by moderation status:", dict(rev_status_counts))


if __name__ == "__main__":
    main()
