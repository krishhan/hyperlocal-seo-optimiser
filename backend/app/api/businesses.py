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
    biz = Business(owner_id=current_user.id, **payload.model_dump())
    db.add(biz)
    db.commit()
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
    for key, value in update_data.items():
        setattr(biz, key, value)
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
