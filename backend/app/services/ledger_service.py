from datetime import datetime

from fastapi import HTTPException
from sqlmodel import Session

from ..models.deal import Offer, Transaction
from ..models.property import Property
from ..models.user import User
from ..schemas.deal import TransactionConfirmOfferRequest, TransactionDirectCreate
from ..security import new_id


def _generate_reference() -> str:
    year = datetime.utcnow().year
    tail = new_id()[-6:].upper()
    return f"TXN-{year}-{tail}"


def _closed_property_status(deal_type: str) -> str:
    return "sold" if deal_type == "purchase" else "rented"


def confirm_offer_to_transaction(
    session: Session,
    admin: User,
    offer: Offer,
    payload: TransactionConfirmOfferRequest,
) -> Transaction:
    if offer.status == "completed":
        raise HTTPException(status_code=400, detail="Offer has already been finalized")
    if offer.status in {"declined", "cancelled"}:
        raise HTTPException(status_code=400, detail="Declined or cancelled offers cannot be finalized")

    prop = session.get(Property, offer.property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")

    agency_fee = payload.agency_fee_ngn if payload.agency_fee_ngn is not None else prop.agency_fee_ngn
    legal_fee = payload.legal_fee_ngn if payload.legal_fee_ngn is not None else prop.legal_fee_ngn
    caution_fee = payload.caution_fee_ngn if payload.caution_fee_ngn is not None else prop.caution_fee_ngn
    service_charge = payload.service_charge_ngn if payload.service_charge_ngn is not None else prop.service_charge_ngn
    base_amount = offer.offered_amount_ngn
    total_paid = base_amount + agency_fee + legal_fee + caution_fee + service_charge
    now = datetime.utcnow()

    txn = Transaction(
        id=new_id(),
        reference_code=_generate_reference(),
        property_id=prop.id,
        offer_id=offer.id,
        buyer_id=offer.customer_id,
        landlord_id=prop.landlord_id,
        agent_id=prop.agent_id,
        confirmed_by_admin_id=admin.id,
        transaction_type=offer.deal_type,
        base_amount_ngn=base_amount,
        agency_fee_ngn=agency_fee,
        legal_fee_ngn=legal_fee,
        caution_fee_ngn=caution_fee,
        service_charge_ngn=service_charge,
        total_paid_ngn=total_paid,
        payment_method=payload.payment_method,
        payment_reference=payload.payment_reference or offer.payment_reference_note or "VERIFIED-OFFLINE",
        notes=payload.notes or offer.message,
        closed_at=now,
    )
    offer.status = "completed"
    offer.updated_at = now
    prop.status = _closed_property_status(offer.deal_type)
    prop.updated_at = now

    session.add(txn)
    session.add(offer)
    session.add(prop)
    session.commit()
    session.refresh(txn)
    return txn


def create_direct_transaction(
    session: Session,
    admin: User,
    payload: TransactionDirectCreate,
) -> Transaction:
    prop = session.get(Property, payload.property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    buyer = session.get(User, payload.buyer_id)
    if not buyer:
        raise HTTPException(status_code=404, detail="Buyer / customer not found")

    total_paid = (
        max(payload.base_amount_ngn, 0)
        + max(payload.agency_fee_ngn, 0)
        + max(payload.legal_fee_ngn, 0)
        + max(payload.caution_fee_ngn, 0)
        + max(payload.service_charge_ngn, 0)
    )
    now = datetime.utcnow()

    txn = Transaction(
        id=new_id(),
        reference_code=_generate_reference(),
        property_id=prop.id,
        offer_id=None,
        buyer_id=buyer.id,
        landlord_id=payload.landlord_id or prop.landlord_id,
        agent_id=payload.agent_id or prop.agent_id,
        confirmed_by_admin_id=admin.id,
        transaction_type=payload.transaction_type,
        base_amount_ngn=max(payload.base_amount_ngn, 0),
        agency_fee_ngn=max(payload.agency_fee_ngn, 0),
        legal_fee_ngn=max(payload.legal_fee_ngn, 0),
        caution_fee_ngn=max(payload.caution_fee_ngn, 0),
        service_charge_ngn=max(payload.service_charge_ngn, 0),
        total_paid_ngn=total_paid,
        payment_method=payload.payment_method,
        payment_reference=payload.payment_reference or "DIRECT-ADMIN-LOG",
        notes=payload.notes,
        closed_at=now,
    )
    prop.status = _closed_property_status(payload.transaction_type)
    prop.updated_at = now

    session.add(txn)
    session.add(prop)
    session.commit()
    session.refresh(txn)
    return txn
