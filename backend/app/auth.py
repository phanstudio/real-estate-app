from fastapi import APIRouter, Depends, HTTPException, Header
from sqlmodel import Session, select

from .database import get_session
from .models.models import Employee, EmployeePublic, LoginRequest, LoginResponse
from .security import issue_token, resolve_token, revoke_token, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


def get_current_employee(
    authorization: str | None = Header(default=None),
    session: Session = Depends(get_session),
) -> Employee:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or malformed Authorization header")
    token = authorization.removeprefix("Bearer ").strip()
    employee_id = resolve_token(token)
    if not employee_id:
        raise HTTPException(status_code=401, detail="Session expired or invalid")
    employee = session.get(Employee, employee_id)
    if not employee:
        raise HTTPException(status_code=401, detail="Account no longer exists")
    return employee


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, session: Session = Depends(get_session)):
    employee = session.exec(select(Employee).where(Employee.email == payload.email.lower())).first()
    if not employee or not verify_password(payload.password, employee.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    token = issue_token(employee.id)
    return LoginResponse(token=token, user=employee)


@router.get("/me", response_model=EmployeePublic)
def me(current: Employee = Depends(get_current_employee)):
    return current


@router.post("/logout", status_code=204)
def logout(authorization: str | None = Header(default=None)):
    if authorization and authorization.startswith("Bearer "):
        revoke_token(authorization.removeprefix("Bearer ").strip())
    return None
