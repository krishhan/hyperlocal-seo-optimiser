from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.session import get_db
from app.models.models import Business, Keyword, KeywordCluster, User
from app.schemas.schemas import KeywordClusterOut, KeywordGenerateRequest, KeywordOut
from app.services.keyword_service import generate_hyperlocal_keywords

router = APIRouter(prefix="/keywords", tags=["Keyword Intelligence"])


def _get_biz(business_id: int, db: Session, user: User) -> Business:
    biz = db.query(Business).filter(Business.id == business_id, Business.owner_id == user.id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found.")
    return biz


@router.post("/{business_id}/generate", response_model=dict)
def generate(
    business_id: int,
    payload: KeywordGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    biz = _get_biz(business_id, db, current_user)
    result = generate_hyperlocal_keywords(
        db=db,
        business=biz,
        category=payload.category,
        city=payload.city,
        neighbourhoods=payload.neighbourhoods,
        seed_keywords=payload.seed_keywords,
        use_ai=payload.use_ai,
    )
    return {
        "keywords_count": len(result["keywords"]),
        "clusters_count": len(result["clusters"]),
        "keywords": [KeywordOut.model_validate(k) for k in result["keywords"]],
        "clusters": [KeywordClusterOut.model_validate(c) for c in result["clusters"]],
        "is_simulated": True,
        "note": "Volume, difficulty, and opportunity scores are algorithmically generated estimates for demonstration purposes.",
    }


@router.get("/{business_id}", response_model=List[KeywordOut])
def list_keywords(
    business_id: int,
    locality: Optional[str] = None,
    intent: Optional[str] = None,
    min_opportunity: Optional[float] = Query(None, ge=0, le=100),
    competition: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_biz(business_id, db, current_user)
    q = db.query(Keyword).filter(Keyword.business_id == business_id)
    if locality:
        q = q.filter(Keyword.target_locality.ilike(f"%{locality}%"))
    if intent:
        q = q.filter(Keyword.search_intent == intent)
    if min_opportunity is not None:
        q = q.filter(Keyword.opportunity_score >= min_opportunity)
    if competition:
        q = q.filter(Keyword.competition_level == competition)
    return q.order_by(Keyword.opportunity_score.desc()).limit(limit).all()


@router.get("/{business_id}/clusters", response_model=List[KeywordClusterOut])
def list_clusters(
    business_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_biz(business_id, db, current_user)
    return (
        db.query(KeywordCluster)
        .filter(KeywordCluster.business_id == business_id)
        .order_by(KeywordCluster.avg_opportunity_score.desc())
        .all()
    )
