from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.session import get_db
from app.models.models import Business, Competitor, User
from app.schemas.schemas import CompetitorCreate, CompetitorOut, GBPGenerateRequest
from app.services.competitor_gbp_service import (
    create_competitor_with_analysis,
    generate_competitor_comparison_report,
    generate_gbp_asset,
)

router = APIRouter(tags=["Competitors & GBP"])


def _get_biz(business_id: int, db: Session, user: User) -> Business:
    biz = db.query(Business).filter(Business.id == business_id, Business.owner_id == user.id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found.")
    return biz


# --- Competitors ---
@router.post("/competitors/{business_id}", response_model=CompetitorOut, status_code=201)
def add_competitor(
    business_id: int,
    payload: CompetitorCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    biz = _get_biz(business_id, db, current_user)
    return create_competitor_with_analysis(
        db=db,
        business=biz,
        name=payload.name,
        website_url=payload.website_url,
        category=payload.category,
        locality=payload.locality,
        review_count=payload.review_count,
        average_rating=payload.average_rating,
    )


@router.get("/competitors/{business_id}", response_model=List[CompetitorOut])
def list_competitors(
    business_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_biz(business_id, db, current_user)
    return db.query(Competitor).filter(Competitor.business_id == business_id).all()


@router.delete("/competitors/{business_id}/{comp_id}", status_code=204)
def delete_competitor(
    business_id: int,
    comp_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_biz(business_id, db, current_user)
    comp = db.query(Competitor).filter(Competitor.id == comp_id, Competitor.business_id == business_id).first()
    if not comp:
        raise HTTPException(status_code=404, detail="Competitor not found.")
    db.delete(comp)
    db.commit()


@router.get("/competitors/{business_id}/comparison")
def competitor_comparison(
    business_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    biz = _get_biz(business_id, db, current_user)
    competitors = db.query(Competitor).filter(Competitor.business_id == business_id).all()
    return generate_competitor_comparison_report(biz, competitors)


# --- Google Business Profile Optimiser ---
@router.post("/gbp/{business_id}/generate")
def gbp_generate(
    business_id: int,
    payload: GBPGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    biz = _get_biz(business_id, db, current_user)
    return generate_gbp_asset(
        business=biz,
        action=payload.action,
        tone=payload.tone,
        review_text=payload.review_text,
        reviewer_name=payload.reviewer_name,
        rating=payload.rating,
        post_topic=payload.post_topic,
    )
