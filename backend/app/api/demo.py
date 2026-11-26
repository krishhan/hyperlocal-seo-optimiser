from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import get_current_user
from app.database.session import get_db
from app.models.models import Business, User
from app.services.seed_service import seed_demo_data, DEMO_EMAIL, DEMO_PASSWORD

router = APIRouter(prefix="/demo", tags=["Demo & Health"])
settings = get_settings()


@router.get("/health")
def health():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "environment": settings.ENVIRONMENT,
        "ai_enabled": settings.ai_enabled,
        "serp_api_enabled": settings.serp_api_enabled,
    }


@router.post("/seed")
def seed_demo(db: Session = Depends(get_db)):
    """Seed demo data. Safe to call multiple times."""
    demo_user = seed_demo_data(db)
    businesses = db.query(Business).filter(Business.owner_id == demo_user.id).all()
    return {
        "message": "Demo data seeded successfully.",
        "demo_email": DEMO_EMAIL,
        "demo_password": DEMO_PASSWORD,
        "businesses": [{"id": b.id, "name": b.name, "category": b.category} for b in businesses],
    }


@router.get("/dashboard/{business_id}")
def dashboard_summary(
    business_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.models import Keyword, RankingHistory, Recommendation, Report, SEOAudit, Task, Competitor
    from sqlalchemy import func

    biz = db.query(Business).filter(Business.id == business_id, Business.owner_id == current_user.id).first()
    if not biz:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Business not found.")

    latest_audit = db.query(SEOAudit).filter(SEOAudit.business_id == business_id).order_by(SEOAudit.created_at.desc()).first()
    latest_grid = db.query(RankingHistory).filter(RankingHistory.business_id == business_id).order_by(RankingHistory.recorded_at.desc()).first()
    kw_count = db.query(func.count(Keyword.id)).filter(Keyword.business_id == business_id).scalar()
    comp_count = db.query(func.count(Competitor.id)).filter(Competitor.business_id == business_id).scalar()
    total_recs = db.query(func.count(Recommendation.id)).filter(Recommendation.business_id == business_id).scalar()
    done_recs = db.query(func.count(Recommendation.id)).filter(Recommendation.business_id == business_id, Recommendation.is_completed == True).scalar()
    pending_tasks = db.query(func.count(Task.id)).filter(Task.business_id == business_id, Task.status == "pending").scalar()
    report_count = db.query(func.count(Report.id)).filter(Report.business_id == business_id).scalar()

    # Recent ranking history (last 7 runs for trend chart)
    history = (
        db.query(RankingHistory)
        .filter(RankingHistory.business_id == business_id)
        .order_by(RankingHistory.recorded_at.asc())
        .limit(7)
        .all()
    )

    return {
        "business": {
            "id": biz.id,
            "name": biz.name,
            "category": biz.category,
            "city": biz.city,
            "is_demo_data": biz.is_demo_data,
        },
        "scores": {
            "overall_seo_score": biz.overall_seo_score,
            "website_seo_score": biz.website_seo_score,
            "gbp_health_score": biz.gbp_health_score,
            "review_count": biz.review_count,
            "average_rating": biz.average_rating,
        },
        "latest_audit": {
            "id": latest_audit.id,
            "overall_score": latest_audit.overall_score,
            "technical_score": latest_audit.technical_score,
            "local_keyword_score": latest_audit.local_keyword_score,
            "gbp_score": latest_audit.gbp_score,
            "content_score": latest_audit.content_score,
            "reviews_score": latest_audit.reviews_score,
            "citation_score": latest_audit.citation_score,
            "competition_score": latest_audit.competition_score,
            "fetch_status": latest_audit.fetch_status,
            "created_at": latest_audit.created_at.isoformat(),
        } if latest_audit else None,
        "geo_grid": {
            "keyword": latest_grid.keyword,
            "average_rank": latest_grid.average_rank,
            "visibility_percentage": latest_grid.visibility_percentage,
            "best_rank": latest_grid.best_rank,
            "best_location": latest_grid.best_location,
            "worst_rank": latest_grid.worst_rank,
            "worst_location": latest_grid.worst_location,
            "top3_count": latest_grid.top3_count,
            "top10_count": latest_grid.top10_count,
        } if latest_grid else None,
        "keywords_tracked": kw_count,
        "competitors_tracked": comp_count,
        "recommendations": {
            "total": total_recs,
            "completed": done_recs,
            "pending": total_recs - done_recs,
        },
        "pending_tasks": pending_tasks,
        "report_count": report_count,
        "ranking_trend": [
            {
                "keyword": h.keyword,
                "avg_rank": h.average_rank,
                "visibility": h.visibility_percentage,
                "date": h.recorded_at.isoformat(),
            }
            for h in history
        ],
    }
