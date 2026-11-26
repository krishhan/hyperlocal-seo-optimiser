from typing import List
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.session import get_db
from app.models.models import AIConversation, Business, Report, User
from app.schemas.schemas import (
    AIChatRequest,
    AIConversationOut,
    ContentGenerateRequest,
    ReportCreateRequest,
    ReportOut,
)
from app.services.assistant_service import chat_with_seo_assistant, generate_local_content
from app.services.report_service import build_report_pdf, create_report_record

router = APIRouter(tags=["AI Assistant, Content & Reports"])


def _get_biz(business_id: int, db: Session, user: User) -> Business:
    biz = db.query(Business).filter(Business.id == business_id, Business.owner_id == user.id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found.")
    return biz


# --- AI SEO Assistant ---
@router.post("/assistant/{business_id}/chat", response_model=AIConversationOut)
def chat(
    business_id: int,
    payload: AIChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    biz = _get_biz(business_id, db, current_user)
    return chat_with_seo_assistant(db, biz, payload.message)


@router.get("/assistant/{business_id}/history", response_model=List[AIConversationOut])
def conversation_history(
    business_id: int,
    limit: int = 40,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_biz(business_id, db, current_user)
    return (
        db.query(AIConversation)
        .filter(AIConversation.business_id == business_id)
        .order_by(AIConversation.created_at.asc())
        .limit(limit)
        .all()
    )


@router.delete("/assistant/{business_id}/history", status_code=204)
def clear_history(
    business_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_biz(business_id, db, current_user)
    db.query(AIConversation).filter(AIConversation.business_id == business_id).delete()
    db.commit()


# --- Local Content Generator ---
@router.post("/content/{business_id}/generate")
def generate_content(
    business_id: int,
    payload: ContentGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    biz = _get_biz(business_id, db, current_user)
    return generate_local_content(
        business=biz,
        content_type=payload.content_type,
        target_locality=payload.target_locality,
        primary_keyword=payload.primary_keyword,
        tone=payload.tone,
    )


# --- Reports ---
@router.post("/reports/{business_id}", response_model=ReportOut, status_code=201)
def create_report(
    business_id: int,
    payload: ReportCreateRequest = ReportCreateRequest(),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    biz = _get_biz(business_id, db, current_user)
    return create_report_record(db, biz, title=payload.title, report_type=payload.report_type)


@router.get("/reports/{business_id}", response_model=List[ReportOut])
def list_reports(
    business_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_biz(business_id, db, current_user)
    return db.query(Report).filter(Report.business_id == business_id).order_by(Report.created_at.desc()).all()


@router.get("/reports/{business_id}/{report_id}/pdf")
def download_pdf(
    business_id: int,
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    biz = _get_biz(business_id, db, current_user)
    report = db.query(Report).filter(Report.id == report_id, Report.business_id == business_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    pdf_bytes = build_report_pdf(db, biz, report)
    filename = f"hyperlocal_seo_report_{business_id}_{report_id}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
