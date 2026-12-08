from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.session import get_db
from app.models.models import Business, User
from app.schemas.schemas import (
    BusinessCreate,
    BusinessLocationCreate,
    BusinessLocationOut,
    BusinessOut,
    BusinessUpdate,
)
from app.services.audit_service import run_business_seo_audit
from app.services.geogrid_service import geocode_location, run_geogrid_scan
from app.services.keyword_service import generate_hyperlocal_keywords
from app.services.recommendation_service import generate_action_plan

router = APIRouter(prefix="/businesses", tags=["Businesses"])


def _get_business_or_404(business_id: int, db: Session, user: User) -> Business:
    biz = db.query(Business).filter(Business.id == business_id, Business.owner_id == user.id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found.")
    return biz


@router.get("", response_model=List[BusinessOut])
def list_businesses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Business).filter(Business.owner_id == current_user.id).all()


@router.post("", response_model=BusinessOut, status_code=status.HTTP_201_CREATED)
def create_business(
    payload: BusinessCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    data = payload.model_dump()
    if "latitude" not in payload.model_fields_set and "longitude" not in payload.model_fields_set:
        coords = geocode_location(payload.city, payload.address, payload.state)
        if coords:
            data["latitude"], data["longitude"] = coords

    biz = Business(owner_id=current_user.id, **data)
    db.add(biz)
    db.commit()
    db.refresh(biz)

    # Bootstrap initial audit, keywords, geo-grid scan, and action plan so all modules have real data
    run_business_seo_audit(db, biz)
    areas = list(biz.target_service_areas or []) or [biz.city]
    seeds = list(biz.primary_keywords or []) or [biz.category]
    generate_hyperlocal_keywords(
        db=db,
        business=biz,
        category=biz.category,
        city=biz.city,
        neighbourhoods=areas,
        seed_keywords=seeds,
        use_ai=False,
    )
    scan_kw = seeds[0] if seeds else f"best {biz.category.lower()} in {biz.city}"
    run_geogrid_scan(db=db, business=biz, keyword=scan_kw, radius_km=5.0, grid_size=5)
    generate_action_plan(db, biz, clear_pending=True)
    db.refresh(biz)
    return biz


@router.get("/{business_id}", response_model=BusinessOut)
def get_business(
    business_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return _get_business_or_404(business_id, db, current_user)


@router.patch("/{business_id}", response_model=BusinessOut)
def update_business(
    business_id: int,
    payload: BusinessUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    biz = _get_business_or_404(business_id, db, current_user)
    update_data = payload.model_dump(exclude_unset=True)
    if "scoring_weights" in update_data and update_data["scoring_weights"]:
        update_data["scoring_weights"] = update_data["scoring_weights"].model_dump() if hasattr(update_data["scoring_weights"], "model_dump") else update_data["scoring_weights"]
    location_changed = any(k in update_data for k in ("city", "address", "state"))
    city_changed = "city" in update_data and (update_data["city"] or "").strip().lower() != (biz.city or "").strip().lower()
    for key, value in update_data.items():
        setattr(biz, key, value)
    if city_changed and "state" not in update_data:
        biz.state = ""
    if location_changed and "latitude" not in update_data and "longitude" not in update_data:
        coords = geocode_location(biz.city, biz.address, biz.state)
        if coords:
            biz.latitude, biz.longitude = coords
    db.commit()
    db.refresh(biz)
    return biz


@router.delete("/{business_id}", status_code=204)
def delete_business(
    business_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    biz = _get_business_or_404(business_id, db, current_user)
    db.delete(biz)
    db.commit()


@router.post("/{business_id}/locations", response_model=BusinessLocationOut, status_code=201)
def add_location(
    business_id: int,
    payload: BusinessLocationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.models import BusinessLocation
    biz = _get_business_or_404(business_id, db, current_user)
    loc = BusinessLocation(business_id=biz.id, **payload.model_dump())
    db.add(loc)
    db.commit()
    db.refresh(loc)
    return loc


@router.get("/{business_id}/locations", response_model=List[BusinessLocationOut])
def list_locations(
    business_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_business_or_404(business_id, db, current_user)
    from app.models.models import BusinessLocation
    return db.query(BusinessLocation).filter(BusinessLocation.business_id == business_id).all()
