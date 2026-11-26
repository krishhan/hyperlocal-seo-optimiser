from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.session import get_db
from app.models.models import Business, RankingHistory, User
from app.schemas.schemas import GeoGridRunRequest, RankingHistoryOut
from app.services.geogrid_service import run_geogrid_scan

router = APIRouter(prefix="/geogrid", tags=["Geo-Grid Rank Tracking"])


def _get_biz(business_id: int, db: Session, user: User) -> Business:
    biz = db.query(Business).filter(Business.id == business_id, Business.owner_id == user.id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found.")
    return biz


@router.post("/{business_id}/scan", response_model=RankingHistoryOut)
def scan(
    business_id: int,
    payload: GeoGridRunRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    biz = _get_biz(business_id, db, current_user)
    result = run_geogrid_scan(
        db=db,
        business=biz,
        keyword=payload.keyword,
        radius_km=payload.radius_km,
        grid_size=payload.grid_size,
        center_lat=payload.center_lat,
        center_lng=payload.center_lng,
    )
    return result


@router.get("/{business_id}/history", response_model=List[RankingHistoryOut])
def history(
    business_id: int,
    limit: int = 20,
    keyword: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_biz(business_id, db, current_user)
    q = db.query(RankingHistory).filter(RankingHistory.business_id == business_id)
    if keyword:
        q = q.filter(RankingHistory.keyword.ilike(f"%{keyword}%"))
    return q.order_by(RankingHistory.recorded_at.desc()).limit(limit).all()


@router.get("/{business_id}/latest", response_model=Optional[RankingHistoryOut])
def latest(
    business_id: int,
    keyword: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_biz(business_id, db, current_user)
    q = db.query(RankingHistory).filter(RankingHistory.business_id == business_id)
    if keyword:
        q = q.filter(RankingHistory.keyword == keyword)
    return q.order_by(RankingHistory.recorded_at.desc()).first()
