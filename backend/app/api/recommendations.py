from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.session import get_db
from app.models.models import Business, Recommendation, Task, User
from app.schemas.schemas import RecommendationOut, RecommendationToggle, TaskOut, TaskUpdate
from app.services.recommendation_service import generate_action_plan, toggle_recommendation_completion

router = APIRouter(prefix="/recommendations", tags=["Recommendations & Action Planner"])


def _get_biz(business_id: int, db: Session, user: User) -> Business:
    biz = db.query(Business).filter(Business.id == business_id, Business.owner_id == user.id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found.")
    return biz


@router.post("/{business_id}/generate", response_model=List[RecommendationOut])
def generate(
    business_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    biz = _get_biz(business_id, db, current_user)
    return generate_action_plan(db, biz, clear_pending=True)


@router.get("/{business_id}", response_model=List[RecommendationOut])
def list_recommendations(
    business_id: int,
    include_completed: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_biz(business_id, db, current_user)
    q = db.query(Recommendation).filter(Recommendation.business_id == business_id)
    if not include_completed:
        q = q.filter(Recommendation.is_completed == False)
    return q.order_by(Recommendation.priority.asc(), Recommendation.created_at.desc()).all()


@router.patch("/{business_id}/{rec_id}/toggle", response_model=RecommendationOut)
def toggle(
    business_id: int,
    rec_id: int,
    payload: RecommendationToggle,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_biz(business_id, db, current_user)
    rec = db.query(Recommendation).filter(
        Recommendation.id == rec_id, Recommendation.business_id == business_id
    ).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recommendation not found.")
    return toggle_recommendation_completion(db, rec, payload.is_completed)


@router.get("/{business_id}/tasks", response_model=List[TaskOut])
def list_tasks(
    business_id: int,
    status: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_biz(business_id, db, current_user)
    q = db.query(Task).filter(Task.business_id == business_id)
    if status:
        q = q.filter(Task.status == status)
    return q.order_by(Task.priority.asc(), Task.created_at.desc()).all()


@router.patch("/{business_id}/tasks/{task_id}", response_model=TaskOut)
def update_task(
    business_id: int,
    task_id: int,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_biz(business_id, db, current_user)
    task = db.query(Task).filter(Task.id == task_id, Task.business_id == business_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    from datetime import datetime, timezone
    if payload.status is not None:
        task.status = payload.status
        if payload.status == "completed":
            task.completed_at = datetime.now(timezone.utc)
    if payload.priority is not None:
        task.priority = payload.priority
    db.commit()
    db.refresh(task)
    return task
