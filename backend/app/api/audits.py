from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.session import get_db
from app.models.models import Business, SEOAudit, User
from app.schemas.schemas import AuditRunRequest, SEOAuditOut
from app.services.audit_service import run_business_seo_audit
from app.services.geogrid_service import geocode_location

router = APIRouter(prefix="/audits", tags=["SEO Audits"])


def _get_business_or_404(business_id: int, db: Session, user: User) -> Business:
    biz = db.query(Business).filter(Business.id == business_id, Business.owner_id == user.id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found.")
    return biz


@router.post("/{business_id}/run", response_model=SEOAuditOut)
def run_audit(
    business_id: int,
    payload: AuditRunRequest = AuditRunRequest(),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    biz = _get_business_or_404(business_id, db, current_user)

    # Optionally override business profile fields from the request (one-shot audit form)
    if payload.name:
        biz.name = payload.name
    if payload.category:
        biz.category = payload.category
    if payload.address:
        biz.address = payload.address
    city_changed = bool(payload.city and payload.city.strip().lower() != (biz.city or "").strip().lower())
    if payload.city:
        biz.city = payload.city
        if city_changed and not payload.state:
            biz.state = ""
    if payload.state:
        biz.state = payload.state
    if payload.postal_code:
        biz.postal_code = payload.postal_code
    if payload.phone:
        biz.phone = payload.phone
    if payload.target_service_areas:
        biz.target_service_areas = payload.target_service_areas
    if payload.primary_keywords:
        biz.primary_keywords = payload.primary_keywords
    if payload.city or payload.address or payload.state:
        coords = geocode_location(biz.city, biz.address, biz.state)
        if coords:
            biz.latitude, biz.longitude = coords
    db.flush()

    override_url = payload.website_url if payload.website_url is not None else None
    audit = run_business_seo_audit(db, biz, override_url=override_url)
    return audit


@router.get("/{business_id}", response_model=List[SEOAuditOut])
def list_audits(
    business_id: int,
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_business_or_404(business_id, db, current_user)
    return (
        db.query(SEOAudit)
        .filter(SEOAudit.business_id == business_id)
        .order_by(SEOAudit.created_at.desc())
        .limit(limit)
        .all()
    )


@router.get("/{business_id}/latest", response_model=Optional[SEOAuditOut])
def get_latest_audit(
    business_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_business_or_404(business_id, db, current_user)
    return (
        db.query(SEOAudit)
        .filter(SEOAudit.business_id == business_id)
        .order_by(SEOAudit.created_at.desc())
        .first()
    )
