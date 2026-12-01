import re
from typing import Optional, Tuple

from sqlmodel import Session, select

from ..models.ops import OpsReviewCase, OpsSettings
from ..models.review import Review, ReviewPromptState
from ..security import new_id

ABUSIVE_TERMS = {
    "scammer",
    "fraudster",
    "thief",
    "idiot",
    "stupid",
    "bastard",
    "fuck",
    "shit",
    "bitch",
}

URL_PATTERN = re.compile(r"(https?://|www\.)", re.IGNORECASE)
EMAIL_PATTERN = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
PHONE_PATTERN = re.compile(r"\+?\d[\d\s\-]{8,}\d")


def auto_check_review(comment: str, rating: int) -> Tuple[bool, Optional[str]]:
    """Automated first-pass moderation check before human Ops review."""
    text = (comment or "").strip()
    lower = text.lower()

    for term in ABUSIVE_TERMS:
        if re.search(rf"\b{re.escape(term)}\b", lower):
            return (False, "Contains abusive or defamatory language that violates community guidelines.")

    if URL_PATTERN.search(text):
        return (False, "External links or promotional URLs are not permitted in reviews.")

    if EMAIL_PATTERN.search(text) or PHONE_PATTERN.search(text):
        return (False, "Please remove personal phone numbers or email addresses from your review.")

    if len(text) >= 12 and len(set(lower.replace(" ", ""))) <= 3:
        return (False, "Review text appears to be repetitive spam.")

    if rating < 1 or rating > 5:
        return (False, "Rating must be between 1 and 5 stars.")

    return (True, None)


def create_review_prompt_if_needed(
    session: Session,
    *,
    user_id: str,
    property_id: str,
    agent_id: str,
    trigger_type: str,
    inspection_id: Optional[str] = None,
    transaction_id: Optional[str] = None,
) -> ReviewPromptState:
    stmt = select(ReviewPromptState).where(
        ReviewPromptState.user_id == user_id,
        ReviewPromptState.property_id == property_id,
        ReviewPromptState.trigger_type == trigger_type,
    )
    if inspection_id:
        stmt = stmt.where(ReviewPromptState.inspection_id == inspection_id)
    if transaction_id:
        stmt = stmt.where(ReviewPromptState.transaction_id == transaction_id)
    existing = session.exec(stmt).first()
    if existing:
        return existing

    prompt = ReviewPromptState(
        id=new_id(),
        user_id=user_id,
        property_id=property_id,
        agent_id=agent_id,
        inspection_id=inspection_id,
        transaction_id=transaction_id,
        trigger_type=trigger_type,
    )
    session.add(prompt)
    return prompt


def evaluate_agent_rating_trend(session: Session, agent_id: str) -> Optional[OpsReviewCase]:
    cfg = session.get(OpsSettings, "default")
    min_reviews = cfg.low_rating_min_reviews if cfg else 3
    threshold = cfg.low_rating_threshold if cfg else 3.2

    published = session.exec(
        select(Review).where(
            Review.agent_id == agent_id,
            Review.moderation_status == "published",
        )
    ).all()
    if len(published) < min_reviews:
        return None

    avg = sum(r.rating for r in published) / len(published)
    if avg > threshold:
        return None

    existing = session.exec(
        select(OpsReviewCase).where(
            OpsReviewCase.agent_id == agent_id,
            OpsReviewCase.trigger_type == "low_rating_trend",
            OpsReviewCase.status == "open",
        )
    ).first()
    summary = f"Agent average rating dropped to {avg:.2f}/5 across {len(published)} verified reviews (threshold: {threshold:.1f})."
    if existing:
        existing.summary = summary
        session.add(existing)
        return existing

    case = OpsReviewCase(
        id=new_id(),
        agent_id=agent_id,
        trigger_type="low_rating_trend",
        status="open",
        summary=summary,
    )
    session.add(case)
    return case
