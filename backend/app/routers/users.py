from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from ..auth import to_user_public
from ..database import get_session
from ..models.user import User
from ..rbac import get_current_user, require_permission
from ..schemas.auth import UserAdminUpdate, UserPublic, UserSummary
from ..services.hydrators import to_user_summary

router = APIRouter(prefix="/api/users", tags=["users"])


@router.get("/directory", response_model=List[UserSummary])
def list_user_directory(
    role: Optional[str] = None,
    _: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """Lightweight directory for searchable Agent / Landlord / Customer comboboxes."""
    stmt = select(User).where(User.is_active == True)  # noqa: E712
    if role:
        stmt = stmt.where(User.role == role)
    stmt = stmt.order_by(User.name.asc())
    return [to_user_summary(u) for u in session.exec(stmt).all()]


@router.get("", response_model=List[UserPublic])
def list_all_users_admin(
    role: Optional[str] = None,
    _: User = Depends(require_permission("users.manage")),
    session: Session = Depends(get_session),
):
    stmt = select(User)
    if role:
        stmt = stmt.where(User.role == role)
    stmt = stmt.order_by(User.created_at.desc())
    return [to_user_public(u) for u in session.exec(stmt).all()]


@router.patch("/{user_id}", response_model=UserPublic)
def update_user_admin(
    user_id: str,
    payload: UserAdminUpdate,
    admin: User = Depends(require_permission("users.manage")),
    session: Session = Depends(get_session),
):
    target = session.get(User, user_id)
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == admin.id and payload.is_active is False:
        raise HTTPException(status_code=400, detail="You cannot deactivate your own admin account")

    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(target, field, val)
    session.add(target)
    session.commit()
    session.refresh(target)
    return to_user_public(target)
