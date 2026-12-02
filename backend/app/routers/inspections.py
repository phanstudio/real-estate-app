from datetime import datetime, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, or_, select

from ..database import get_session
from ..models.deal import Inspection
from ..models.ops import AgentCancellationLog, OpsReviewCase, OpsSettings
from ..models.property import Property
from ..models.user import User
from ..rbac import get_current_user, require_permission
from ..schemas.deal import (
    InspectionCancelOrNoShowRequest,
    InspectionCreate,
    InspectionRead,
    InspectionUpdate,
    PriorityRebookRequest,
    PrioritySlotOption,
)
from ..security import new_id
from ..services.hydrators import hydrate_inspections
from ..services.notifications import notify_user
from ..services.review_moderation import create_review_prompt_if_needed

router = APIRouter(prefix="/api/inspections", tags=["inspections"])


def _get_or_create_ops_settings(session: Session) -> OpsSettings:
    cfg = session.get(OpsSettings, "default")
    if not cfg:
        cfg = OpsSettings(id="default")
        session.add(cfg)
        session.flush()
    return cfg


def _check_cancellation_pattern(session: Session, agent: User) -> Optional[OpsReviewCase]:
    cfg = _get_or_create_ops_settings(session)
    cutoff = datetime.utcnow() - timedelta(days=cfg.cancellation_window_days)
    recent_logs = session.exec(
        select(AgentCancellationLog).where(
            AgentCancellationLog.agent_id == agent.id,
            AgentCancellationLog.created_at >= cutoff,
        )
    ).all()
    if len(recent_logs) < cfg.cancellation_threshold_count:
        return None

    existing_open = session.exec(
        select(OpsReviewCase).where(
            OpsReviewCase.agent_id == agent.id,
            OpsReviewCase.trigger_type == "cancellation_pattern",
            OpsReviewCase.status == "open",
        )
    ).first()
    if existing_open:
        existing_open.summary = (
            f"{len(recent_logs)} cancellations/no-shows in the last {cfg.cancellation_window_days} days "
            f"(threshold: {cfg.cancellation_threshold_count})."
        )
        session.add(existing_open)
        return existing_open

    case = OpsReviewCase(
        id=new_id(),
        agent_id=agent.id,
        trigger_type="cancellation_pattern",
        status="open",
        summary=(
            f"{len(recent_logs)} cancellations/no-shows in the last {cfg.cancellation_window_days} days "
            f"(threshold: {cfg.cancellation_threshold_count})."
        ),
    )
    session.add(case)
    return case


@router.post("", response_model=InspectionRead, status_code=201)
def book_inspection(
    payload: InspectionCreate,
    user: User = Depends(require_permission("inspections.book")),
    session: Session = Depends(get_session),
):
    prop = session.get(Property, payload.property_id)
    if not prop or prop.status not in {"published", "reserved"}:
        raise HTTPException(status_code=400, detail="Inspections can only be booked for published properties")

    host_id = prop.agent_id or prop.landlord_id or prop.created_by_id
    item = Inspection(
        id=new_id(),
        property_id=prop.id,
        customer_id=user.id,
        host_id=host_id,
        scheduled_at=payload.scheduled_at,
        mode=payload.mode,
        status="requested",
        notes=payload.notes.strip(),
    )
    session.add(item)
    session.commit()
    session.refresh(item)
    return hydrate_inspections(session, [item])[0]


@router.get("", response_model=List[InspectionRead])
def list_inspections(
    status: Optional[str] = None,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    if user.role == "admin":
        stmt = select(Inspection)
    else:
        stmt = select(Inspection).where(
            or_(Inspection.customer_id == user.id, Inspection.host_id == user.id)
        )
    if status:
        stmt = stmt.where(Inspection.status == status)
    stmt = stmt.order_by(Inspection.scheduled_at.asc())
    return hydrate_inspections(session, session.exec(stmt).all())


@router.patch("/{inspection_id}", response_model=InspectionRead)
def update_inspection(
    inspection_id: str,
    payload: InspectionUpdate,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    item = session.get(Inspection, inspection_id)
    if not item:
        raise HTTPException(status_code=404, detail="Inspection not found")
    if user.role != "admin" and user.id not in {item.customer_id, item.host_id}:
        raise HTTPException(status_code=403, detail="Not authorized to update this inspection")
    if payload.status in {"confirmed", "completed"} and user.id == item.customer_id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the host or admin can confirm or complete an inspection")

    item.status = payload.status
    if payload.notes is not None:
        item.notes = payload.notes.strip()

    # If a viewing is completed, create a review prompt & follow-up check-in
    if payload.status == "completed":
        customer = session.get(User, item.customer_id)
        prop = session.get(Property, item.property_id)
        if customer and prop:
            trigger = "rebook_followup" if item.priority_rebook_of_id else "after_viewing"
            create_review_prompt_if_needed(
                session,
                user_id=customer.id,
                property_id=prop.id,
                agent_id=item.host_id,
                trigger_type=trigger,
                inspection_id=item.id,
            )
            if item.priority_rebook_of_id and not item.follow_up_prompted:
                item.follow_up_prompted = True
                notify_user(
                    session,
                    user=customer,
                    category="review_prompt",
                    title="How did your rebooked viewing go?",
                    body=f"Quick check-in after your priority viewing of {prop.title}. Tap to rate your experience.",
                    target_route=f"/account?review_inspection={item.id}",
                    send_push=True,
                    send_email=False,
                    metadata={"inspection_id": item.id, "property_id": prop.id},
                )
            else:
                notify_user(
                    session,
                    user=customer,
                    category="review_prompt",
                    title="Rate your recent viewing",
                    body=f"Your viewing of {prop.title} is complete. Share a quick verified review.",
                    target_route=f"/account?review_inspection={item.id}",
                    send_push=True,
                    send_email=False,
                    metadata={"inspection_id": item.id, "property_id": prop.id},
                )

    session.add(item)
    session.commit()
    session.refresh(item)
    return hydrate_inspections(session, [item])[0]


@router.post("/{inspection_id}/cancel-or-noshow", response_model=InspectionRead)
def cancel_or_mark_noshow(
    inspection_id: str,
    payload: InspectionCancelOrNoShowRequest,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """Handles agent/host cancellation or no-show: logs ops record, notifies customer immediately, enables priority rebook, and checks pattern threshold."""
    item = session.get(Inspection, inspection_id)
    if not item:
        raise HTTPException(status_code=404, detail="Inspection not found")
    if user.role != "admin" and user.id not in {item.customer_id, item.host_id}:
        raise HTTPException(status_code=403, detail="Not authorized to update this inspection")

    reason = payload.reason.strip()
    if not reason:
        raise HTTPException(status_code=400, detail="Please provide a cancellation or no-show reason")

    now = datetime.utcnow()
    sched_naive = item.scheduled_at.replace(tzinfo=None) if item.scheduled_at.tzinfo else item.scheduled_at
    notice_minutes = int((sched_naive - now).total_seconds() // 60)

    is_agent_fault = (user.id == item.host_id) or (payload.is_no_show and user.id == item.customer_id) or (user.role == "admin")

    item.status = "no_show" if payload.is_no_show else "cancelled"
    item.cancelled_by_role = "agent" if is_agent_fault else user.role
    item.cancellation_reason = reason
    item.notice_minutes = notice_minutes
    item.is_no_show = payload.is_no_show

    if is_agent_fault:
        item.priority_rebook_eligible = True
        agent = session.get(User, item.host_id)
        customer = session.get(User, item.customer_id)
        prop = session.get(Property, item.property_id)

        # Log on agent's ops-only record (never public)
        session.add(
            AgentCancellationLog(
                id=new_id(),
                agent_id=item.host_id,
                inspection_id=item.id,
                reason=reason,
                notice_minutes=notice_minutes,
                is_no_show=payload.is_no_show,
            )
        )
        session.flush()

        # Check pattern threshold (default 3 in 30 days)
        if agent:
            _check_cancellation_pattern(session, agent)

        # Immediately notify customer with plain apology + priority rebook deep link (Push + Email via Resend, no SMS)
        if customer and prop:
            apology_title = (
                f"Sorry - your viewing of {prop.title} was missed"
                if payload.is_no_show
                else f"Sorry - your viewing of {prop.title} was cancelled"
            )
            apology_body = (
                f"We're sorry for the disruption. Your host could not make your viewing ({reason}). "
                f"We've held the earliest priority slots for you - pick a new time with the same agent or a different verified agent."
            )
            notify_user(
                session,
                user=customer,
                category="cancellation",
                title=apology_title,
                body=apology_body,
                target_route=f"/account?priority_rebook={item.id}",
                send_push=True,
                send_email=True,
                metadata={"inspection_id": item.id, "property_id": prop.id},
            )

    session.add(item)
    session.commit()
    session.refresh(item)
    return hydrate_inspections(session, [item])[0]


@router.get("/{inspection_id}/priority-slots", response_model=List[PrioritySlotOption])
def get_priority_rebook_slots(
    inspection_id: str,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """Returns earliest held priority slots for the same agent and alternative verified agents."""
    item = session.get(Inspection, inspection_id)
    if not item:
        raise HTTPException(status_code=404, detail="Inspection not found")
    if user.role != "admin" and user.id != item.customer_id:
        raise HTTPException(status_code=403, detail="Only the customer can view priority rebook slots")
    if not item.priority_rebook_eligible:
        raise HTTPException(status_code=400, detail="This inspection is not eligible for priority rebooking")

    same_host = session.get(User, item.host_id)
    alt_agents = session.exec(
        select(User).where(
            User.role.in_(["agent", "landlord"]),
            User.id != item.host_id,
            User.is_active == True,  # noqa: E712
            User.is_suspended == False,  # noqa: E712
        )
    ).all()[:3]

    hosts: List[tuple[User, bool]] = []
    if same_host and not same_host.is_suspended:
        hosts.append((same_host, True))
    for alt in alt_agents:
        hosts.append((alt, False))

    now = datetime.utcnow()
    base_day = (now + timedelta(days=1)).replace(hour=10, minute=0, second=0, microsecond=0)
    slots: List[PrioritySlotOption] = []
    for host, is_same in hosts:
        for day_offset in (0, 1):
            for hour in (10, 14):
                slot_time = (base_day + timedelta(days=day_offset)).replace(hour=hour)
                slots.append(
                    PrioritySlotOption(
                        host_id=host.id,
                        host_name=host.name,
                        agency_name=host.agency_name,
                        is_same_agent=is_same,
                        scheduled_at=slot_time,
                    )
                )
    return slots


@router.post("/{inspection_id}/priority-rebook", response_model=InspectionRead, status_code=201)
def priority_rebook_inspection(
    inspection_id: str,
    payload: PriorityRebookRequest,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """Customer picks first from held priority slots with same agent or a new verified agent."""
    original = session.get(Inspection, inspection_id)
    if not original:
        raise HTTPException(status_code=404, detail="Original inspection not found")
    if user.role != "admin" and user.id != original.customer_id:
        raise HTTPException(status_code=403, detail="Only the customer can priority-rebook this viewing")
    if not original.priority_rebook_eligible:
        raise HTTPException(status_code=400, detail="This inspection is not eligible for priority rebooking")

    host = session.get(User, payload.host_id)
    if not host or not host.is_active or host.is_suspended:
        raise HTTPException(status_code=400, detail="Selected agent is unavailable")

    new_item = Inspection(
        id=new_id(),
        property_id=original.property_id,
        customer_id=original.customer_id,
        host_id=host.id,
        scheduled_at=payload.scheduled_at,
        mode=payload.mode,
        status="confirmed",
        notes=payload.notes.strip() or "Priority rebooked viewing",
        priority_rebook_of_id=original.id,
    )
    original.priority_rebook_eligible = False
    original.status = "rebooked"
    session.add(original)
    session.add(new_item)

    prop = session.get(Property, original.property_id)
    notify_user(
        session,
        user=host,
        category="rebook",
        title="Priority viewing assigned",
        body=f"A customer priority-rebooked a viewing for {prop.title if prop else 'a listing'}.",
        target_route="/studio/deals",
        send_push=True,
        send_email=True,
        metadata={"inspection_id": new_item.id},
    )
    session.commit()
    session.refresh(new_item)
    return hydrate_inspections(session, [new_item])[0]
