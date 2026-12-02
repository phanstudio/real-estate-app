from datetime import datetime, timedelta
from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, SQLModel, select

from ..database import get_session
from ..models.deal import Inspection, Transaction
from ..models.ops import OpsReviewCase
from ..models.property import Property
from ..models.review import Review, ReviewDispute, ReviewPromptState
from ..models.user import User
from ..rbac import get_current_user, require_permission
from ..schemas.auth import UserSummary
from ..schemas.deal import PropertyTiny
from ..security import new_id
from ..services.hydrators import load_properties_map, load_users_map, to_property_tiny, to_user_summary
from ..services.notifications import notify_user
from ..services.review_moderation import auto_check_review, evaluate_agent_rating_trend

router = APIRouter(prefix="/api/reviews", tags=["reviews"])


class ReviewCreate(SQLModel):
    property_id: str
    rating: int
    tags: List[str] = []
    comment: str = ""
    prompt_id: Optional[str] = None


class ReviewRead(SQLModel):
    id: str
    property_id: str
    agent_id: str
    customer_id: str
    rating: int
    tags: List[str] = []
    comment: str
    moderation_status: str
    auto_flag_reason: Optional[str] = None
    moderation_notes: str = ""
    created_at: datetime
    customer: Optional[UserSummary] = None
    agent: Optional[UserSummary] = None
    property: Optional[PropertyTiny] = None
    has_open_dispute: bool = False


class ReviewSummaryResponse(SQLModel):
    average_rating: Optional[float] = None
    total_reviews: int = 0
    reviews: List[ReviewRead] = []


class ReviewPromptRead(SQLModel):
    id: str
    property_id: str
    agent_id: str
    inspection_id: Optional[str] = None
    transaction_id: Optional[str] = None
    trigger_type: str
    dismiss_count: int
    property: Optional[PropertyTiny] = None
    agent: Optional[UserSummary] = None


class ReviewModerateRequest(SQLModel):
    decision: Literal["publish", "hold", "remove"]
    notes: str = ""


class ReviewDisputeCreate(SQLModel):
    reason: str


class ReviewDisputeRead(SQLModel):
    id: str
    review_id: str
    agent_id: str
    reason: str
    status: str
    resolution_notes: str
    created_at: datetime
    resolved_at: Optional[datetime] = None


class ReviewDisputeResolveRequest(SQLModel):
    decision: Literal["keep", "remove"]
    notes: str = ""


def _hydrate_reviews(session: Session, rows: List[Review]) -> List[ReviewRead]:
    if not rows:
        return []
    uid_set = set()
    for r in rows:
        uid_set.update([r.customer_id, r.agent_id])
    users = load_users_map(session, uid_set)
    props = load_properties_map(session, [r.property_id for r in rows])
    review_ids = [r.id for r in rows]
    open_disputes = {
        d.review_id
        for d in session.exec(
            select(ReviewDispute).where(
                ReviewDispute.review_id.in_(review_ids),
                ReviewDispute.status == "open",
            )
        ).all()
    }
    return [
        ReviewRead(
            id=r.id,
            property_id=r.property_id,
            agent_id=r.agent_id,
            customer_id=r.customer_id,
            rating=r.rating,
            tags=r.tags or [],
            comment=r.comment,
            moderation_status=r.moderation_status,
            auto_flag_reason=r.auto_flag_reason,
            moderation_notes=r.moderation_notes,
            created_at=r.created_at,
            customer=to_user_summary(users.get(r.customer_id)),
            agent=to_user_summary(users.get(r.agent_id)),
            property=to_property_tiny(props.get(r.property_id)),
            has_open_dispute=(r.id in open_disputes),
        )
        for r in rows
    ]


@router.get("/pending-prompts", response_model=List[ReviewPromptRead])
def list_pending_review_prompts(
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """Returns pending prompts respecting 'remind once, never nag' (dismiss_count < 2)."""
    now = datetime.utcnow()
    rows = session.exec(
        select(ReviewPromptState)
        .where(
            ReviewPromptState.user_id == user.id,
            ReviewPromptState.completed_at == None,  # noqa: E711
            ReviewPromptState.dismiss_count < 2,
        )
        .order_by(ReviewPromptState.created_at.desc())
    ).all()
    eligible = [
        r for r in rows if r.remind_after is None or r.remind_after <= now
    ]
    if not eligible:
        return []
    props = load_properties_map(session, [r.property_id for r in eligible])
    users = load_users_map(session, [r.agent_id for r in eligible])
    return [
        ReviewPromptRead(
            id=r.id,
            property_id=r.property_id,
            agent_id=r.agent_id,
            inspection_id=r.inspection_id,
            transaction_id=r.transaction_id,
            trigger_type=r.trigger_type,
            dismiss_count=r.dismiss_count,
            property=to_property_tiny(props.get(r.property_id)),
            agent=to_user_summary(users.get(r.agent_id)),
        )
        for r in eligible
    ]


@router.post("/prompts/{prompt_id}/dismiss")
def dismiss_review_prompt(
    prompt_id: str,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """First dismiss schedules one gentle reminder; second dismiss permanently silences (never nag)."""
    prompt = session.get(ReviewPromptState, prompt_id)
    if not prompt or prompt.user_id != user.id:
        raise HTTPException(status_code=404, detail="Review prompt not found")

    prompt.dismiss_count += 1
    if prompt.dismiss_count == 1:
        prompt.remind_after = datetime.utcnow() + timedelta(days=2)
        message = "No problem - we'll remind you once more in a couple of days."
    else:
        prompt.remind_after = None
        message = "Got it - we won't ask about this viewing again."
    session.add(prompt)
    session.commit()
    return {"dismiss_count": prompt.dismiss_count, "message": message}


@router.post("", response_model=ReviewRead, status_code=201)
def create_review(
    payload: ReviewCreate,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    prop = session.get(Property, payload.property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")

    # Verified customer check: only after a real completed viewing or closed deal
    completed_viewing = session.exec(
        select(Inspection).where(
            Inspection.property_id == prop.id,
            Inspection.customer_id == user.id,
            Inspection.status == "completed",
        )
    ).first()
    closed_deal = session.exec(
        select(Transaction).where(
            Transaction.property_id == prop.id,
            Transaction.buyer_id == user.id,
        )
    ).first()

    if not completed_viewing and not closed_deal:
        raise HTTPException(
            status_code=403,
            detail="Only verified customers with a completed viewing or closed deal can leave a review. If you attended a viewing that wasn't marked complete, please contact support@jajarent.ng.",
        )

    agent_id = (
        (completed_viewing.host_id if completed_viewing else None)
        or (closed_deal.agent_id if closed_deal else None)
        or prop.agent_id
        or prop.landlord_id
        or prop.created_by_id
    )

    passed, flag_reason = auto_check_review(payload.comment, payload.rating)
    status = "pending_moderation" if passed else "held"

    review = Review(
        id=new_id(),
        property_id=prop.id,
        agent_id=agent_id,
        customer_id=user.id,
        inspection_id=completed_viewing.id if completed_viewing else None,
        transaction_id=closed_deal.id if closed_deal else None,
        rating=max(1, min(5, payload.rating)),
        tags=[t.strip() for t in payload.tags if t.strip()][:6],
        comment=payload.comment.strip(),
        moderation_status=status,
        auto_flag_reason=flag_reason,
    )
    session.add(review)

    # Mark matching prompt completed
    if payload.prompt_id:
        prompt = session.get(ReviewPromptState, payload.prompt_id)
        if prompt and prompt.user_id == user.id:
            prompt.completed_at = datetime.utcnow()
            session.add(prompt)
    else:
        prompts = session.exec(
            select(ReviewPromptState).where(
                ReviewPromptState.user_id == user.id,
                ReviewPromptState.property_id == prop.id,
                ReviewPromptState.completed_at == None,  # noqa: E711
            )
        ).all()
        for p in prompts:
            p.completed_at = datetime.utcnow()
            session.add(p)

    if status == "held":
        notify_user(
            session,
            user=user,
            category="review_prompt",
            title="Your review was held by moderation",
            body=f"We held your review for {prop.title}: {flag_reason}",
            target_route="/account",
            send_push=True,
            send_email=False,
            metadata={"review_id": review.id},
        )

    session.commit()
    session.refresh(review)
    return _hydrate_reviews(session, [review])[0]


@router.get("/property/{property_id}", response_model=ReviewSummaryResponse)
def list_property_reviews(
    property_id: str,
    session: Session = Depends(get_session),
):
    rows = session.exec(
        select(Review)
        .where(
            Review.property_id == property_id,
            Review.moderation_status == "published",
        )
        .order_by(Review.created_at.desc())
    ).all()
    avg = round(sum(r.rating for r in rows) / len(rows), 2) if rows else None
    return ReviewSummaryResponse(
        average_rating=avg,
        total_reviews=len(rows),
        reviews=_hydrate_reviews(session, rows),
    )


@router.get("/agent/{agent_id}", response_model=ReviewSummaryResponse)
def list_agent_reviews(
    agent_id: str,
    session: Session = Depends(get_session),
):
    rows = session.exec(
        select(Review)
        .where(
            Review.agent_id == agent_id,
            Review.moderation_status == "published",
        )
        .order_by(Review.created_at.desc())
    ).all()
    avg = round(sum(r.rating for r in rows) / len(rows), 2) if rows else None
    return ReviewSummaryResponse(
        average_rating=avg,
        total_reviews=len(rows),
        reviews=_hydrate_reviews(session, rows),
    )


@router.get("/admin/queue", response_model=List[ReviewRead])
def list_moderation_queue(
    status: Optional[str] = None,
    _: User = Depends(require_permission("ops.review")),
    session: Session = Depends(get_session),
):
    stmt = select(Review)
    if status:
        stmt = stmt.where(Review.moderation_status == status)
    else:
        stmt = stmt.where(Review.moderation_status.in_(["pending_moderation", "held"]))
    stmt = stmt.order_by(Review.created_at.asc())
    return _hydrate_reviews(session, session.exec(stmt).all())


@router.post("/{review_id}/moderate", response_model=ReviewRead)
def moderate_review(
    review_id: str,
    payload: ReviewModerateRequest,
    admin: User = Depends(require_permission("ops.review")),
    session: Session = Depends(get_session),
):
    review = session.get(Review, review_id)
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    status_map = {"publish": "published", "hold": "held", "remove": "removed"}
    review.moderation_status = status_map[payload.decision]
    review.moderation_notes = payload.notes.strip()
    review.moderated_by_id = admin.id
    review.moderated_at = datetime.utcnow()
    review.updated_at = datetime.utcnow()
    session.add(review)
    session.flush()

    customer = session.get(User, review.customer_id)
    if payload.decision == "publish":
        # Feeds agent record & checks for low-rating trend
        evaluate_agent_rating_trend(session, review.agent_id)
        if customer:
            notify_user(
                session,
                user=customer,
                category="review_prompt",
                title="Your verified review is now published",
                body="Thank you for helping other buyers and tenants make informed decisions.",
                target_route="/account",
                send_push=False,
                send_email=False,
            )
    elif customer:
        notify_user(
            session,
            user=customer,
            category="review_prompt",
            title="Update on your review submission",
            body=payload.notes.strip() or "Your review could not be published under our moderation guidelines.",
            target_route="/account",
            send_push=True,
            send_email=False,
        )

    session.commit()
    session.refresh(review)
    return _hydrate_reviews(session, [review])[0]


@router.post("/{review_id}/dispute", response_model=ReviewDisputeRead, status_code=201)
def dispute_review(
    review_id: str,
    payload: ReviewDisputeCreate,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    review = session.get(Review, review_id)
    if not review or review.moderation_status != "published":
        raise HTTPException(status_code=404, detail="Published review not found")
    if user.role != "admin" and review.agent_id != user.id:
        raise HTTPException(status_code=403, detail="Only the reviewed agent can dispute this review")
    if not payload.reason.strip():
        raise HTTPException(status_code=400, detail="Please provide a reason for disputing this review")

    dispute = ReviewDispute(
        id=new_id(),
        review_id=review.id,
        agent_id=review.agent_id,
        reason=payload.reason.strip(),
        status="open",
    )
    session.add(dispute)
    session.add(
        OpsReviewCase(
            id=new_id(),
            agent_id=review.agent_id,
            trigger_type="review_dispute",
            status="open",
            related_entity_id=dispute.id,
            summary=f"Agent disputed a {review.rating}-star review: {payload.reason.strip()}",
        )
    )
    session.commit()
    session.refresh(dispute)
    return ReviewDisputeRead.model_validate(dispute)


@router.post("/disputes/{dispute_id}/resolve", response_model=ReviewDisputeRead)
def resolve_review_dispute(
    dispute_id: str,
    payload: ReviewDisputeResolveRequest,
    admin: User = Depends(require_permission("ops.review")),
    session: Session = Depends(get_session),
):
    dispute = session.get(ReviewDispute, dispute_id)
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")
    review = session.get(Review, dispute.review_id)
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    dispute.status = "kept" if payload.decision == "keep" else "removed"
    dispute.resolution_notes = payload.notes.strip()
    dispute.resolved_by_id = admin.id
    dispute.resolved_at = datetime.utcnow()
    session.add(dispute)

    if payload.decision == "remove":
        review.moderation_status = "removed"
        review.moderation_notes = payload.notes.strip() or "Removed after Ops dispute review."
        review.updated_at = datetime.utcnow()
        session.add(review)

    # Also close any linked OpsReviewCase
    linked_cases = session.exec(
        select(OpsReviewCase).where(
            OpsReviewCase.related_entity_id == dispute.id,
            OpsReviewCase.status == "open",
        )
    ).all()
    for c in linked_cases:
        c.status = "resolved"
        c.outcome = "keep_review" if payload.decision == "keep" else "remove_review"
        c.resolution_notes = payload.notes.strip()
        c.reviewed_by_id = admin.id
        c.resolved_at = datetime.utcnow()
        session.add(c)

    session.commit()
    session.refresh(dispute)
    return ReviewDisputeRead.model_validate(dispute)
