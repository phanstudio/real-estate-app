from datetime import datetime
from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, SQLModel, select

from ..database import get_session
from ..models.ops import AgentCancellationLog, OpsReviewCase, OpsSettings
from ..models.user import User
from ..rbac import require_permission
from ..schemas.auth import UserSummary
from ..services.hydrators import load_users_map, to_user_summary
from ..services.notifications import notify_user

router = APIRouter(prefix="/api/ops", tags=["ops"])


class OpsSettingsRead(SQLModel):
    cancellation_threshold_count: int
    cancellation_window_days: int
    low_rating_threshold: float
    low_rating_min_reviews: int
    updated_at: datetime


class OpsSettingsUpdate(SQLModel):
    cancellation_threshold_count: Optional[int] = None
    cancellation_window_days: Optional[int] = None
    low_rating_threshold: Optional[float] = None
    low_rating_min_reviews: Optional[int] = None


class OpsReviewCaseRead(SQLModel):
    id: str
    agent_id: str
    trigger_type: str
    status: str
    summary: str
    related_entity_id: Optional[str] = None
    outcome: Optional[str] = None
    resolution_notes: str
    reviewed_by_id: Optional[str] = None
    created_at: datetime
    resolved_at: Optional[datetime] = None
    agent: Optional[UserSummary] = None


class OpsResolveCaseRequest(SQLModel):
    outcome: Literal["warning", "lower_ranking", "suspend", "keep_review", "remove_review", "dismissed"]
    notes: str = ""


class AgentCancellationLogRead(SQLModel):
    id: str
    inspection_id: str
    reason: str
    notice_minutes: int
    is_no_show: bool
    created_at: datetime


class AgentOpsRecordRead(SQLModel):
    agent: UserSummary
    warning_count: int
    ranking_penalty: int
    is_suspended: bool
    cancellations_total: int
    cancellation_logs: List[AgentCancellationLogRead]
    open_cases_count: int


def _get_settings(session: Session) -> OpsSettings:
    cfg = session.get(OpsSettings, "default")
    if not cfg:
        cfg = OpsSettings(id="default")
        session.add(cfg)
        session.commit()
        session.refresh(cfg)
    return cfg


@router.get("/settings", response_model=OpsSettingsRead)
def get_ops_settings(
    _: User = Depends(require_permission("ops.review")),
    session: Session = Depends(get_session),
):
    cfg = _get_settings(session)
    return OpsSettingsRead.model_validate(cfg)


@router.patch("/settings", response_model=OpsSettingsRead)
def update_ops_settings(
    payload: OpsSettingsUpdate,
    _: User = Depends(require_permission("ops.review")),
    session: Session = Depends(get_session),
):
    cfg = _get_settings(session)
    if payload.cancellation_threshold_count is not None and payload.cancellation_threshold_count >= 1:
        cfg.cancellation_threshold_count = payload.cancellation_threshold_count
    if payload.cancellation_window_days is not None and payload.cancellation_window_days >= 1:
        cfg.cancellation_window_days = payload.cancellation_window_days
    if payload.low_rating_threshold is not None and 1.0 <= payload.low_rating_threshold <= 5.0:
        cfg.low_rating_threshold = payload.low_rating_threshold
    if payload.low_rating_min_reviews is not None and payload.low_rating_min_reviews >= 1:
        cfg.low_rating_min_reviews = payload.low_rating_min_reviews
    cfg.updated_at = datetime.utcnow()
    session.add(cfg)
    session.commit()
    session.refresh(cfg)
    return OpsSettingsRead.model_validate(cfg)


@router.get("/cases", response_model=List[OpsReviewCaseRead])
def list_ops_cases(
    status: Optional[str] = None,
    trigger_type: Optional[str] = None,
    _: User = Depends(require_permission("ops.review")),
    session: Session = Depends(get_session),
):
    stmt = select(OpsReviewCase)
    if status:
        stmt = stmt.where(OpsReviewCase.status == status)
    if trigger_type:
        stmt = stmt.where(OpsReviewCase.trigger_type == trigger_type)
    stmt = stmt.order_by(OpsReviewCase.created_at.desc())
    rows = session.exec(stmt).all()
    users = load_users_map(session, [r.agent_id for r in rows])
    return [
        OpsReviewCaseRead(
            id=r.id,
            agent_id=r.agent_id,
            trigger_type=r.trigger_type,
            status=r.status,
            summary=r.summary,
            related_entity_id=r.related_entity_id,
            outcome=r.outcome,
            resolution_notes=r.resolution_notes,
            reviewed_by_id=r.reviewed_by_id,
            created_at=r.created_at,
            resolved_at=r.resolved_at,
            agent=to_user_summary(users.get(r.agent_id)),
        )
        for r in rows
    ]


@router.post("/cases/{case_id}/resolve", response_model=OpsReviewCaseRead)
def resolve_ops_case(
    case_id: str,
    payload: OpsResolveCaseRequest,
    admin: User = Depends(require_permission("ops.review")),
    session: Session = Depends(get_session),
):
    case = session.get(OpsReviewCase, case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Ops review case not found")

    agent = session.get(User, case.agent_id)
    case.status = "resolved"
    case.outcome = payload.outcome
    case.resolution_notes = payload.notes.strip()
    case.reviewed_by_id = admin.id
    case.resolved_at = datetime.utcnow()

    if agent:
        if payload.outcome == "warning":
            agent.warning_count += 1
            notify_user(
                session,
                user=agent,
                category="ops",
                title="Account warning from JajaRent Ops",
                body=payload.notes.strip() or "Ops reviewed your recent viewing reliability and issued a formal warning.",
                target_route="/studio/deals",
                send_push=True,
                send_email=True,
            )
        elif payload.outcome == "lower_ranking":
            agent.ranking_penalty += 1
            notify_user(
                session,
                user=agent,
                category="ops",
                title="Listing ranking adjusted",
                body=payload.notes.strip() or "Your listings have been temporarily lowered in search ranking following an ops review.",
                target_route="/studio",
                send_push=True,
                send_email=True,
            )
        elif payload.outcome == "suspend":
            agent.is_suspended = True
            notify_user(
                session,
                user=agent,
                category="ops",
                title="Agent account suspended",
                body=payload.notes.strip() or "Your agent account has been suspended pending resolution with JajaRent Ops.",
                target_route="/studio",
                send_push=True,
                send_email=True,
            )
        session.add(agent)

    session.add(case)
    session.commit()
    session.refresh(case)
    return OpsReviewCaseRead(
        id=case.id,
        agent_id=case.agent_id,
        trigger_type=case.trigger_type,
        status=case.status,
        summary=case.summary,
        related_entity_id=case.related_entity_id,
        outcome=case.outcome,
        resolution_notes=case.resolution_notes,
        reviewed_by_id=case.reviewed_by_id,
        created_at=case.created_at,
        resolved_at=case.resolved_at,
        agent=to_user_summary(agent),
    )


@router.get("/agents/{agent_id}/record", response_model=AgentOpsRecordRead)
def get_agent_ops_record(
    agent_id: str,
    _: User = Depends(require_permission("ops.review")),
    session: Session = Depends(get_session),
):
    """Ops-only agent record including cancellation reasons and notice given. Never public."""
    agent = session.get(User, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    logs = session.exec(
        select(AgentCancellationLog)
        .where(AgentCancellationLog.agent_id == agent.id)
        .order_by(AgentCancellationLog.created_at.desc())
    ).all()
    open_cases = session.exec(
        select(OpsReviewCase).where(
            OpsReviewCase.agent_id == agent.id,
            OpsReviewCase.status == "open",
        )
    ).all()
    return AgentOpsRecordRead(
        agent=to_user_summary(agent),  # type: ignore[arg-type]
        warning_count=agent.warning_count,
        ranking_penalty=agent.ranking_penalty,
        is_suspended=agent.is_suspended,
        cancellations_total=len(logs),
        cancellation_logs=[AgentCancellationLogRead.model_validate(l) for l in logs],
        open_cases_count=len(open_cases),
    )
