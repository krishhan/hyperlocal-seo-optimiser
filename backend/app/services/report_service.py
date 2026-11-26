from io import BytesIO
from datetime import datetime, timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from app.models.models import (
    Business,
    Competitor,
    Keyword,
    RankingHistory,
    Recommendation,
    Report,
    SEOAudit,
)


def create_report_record(db: Session, business: Business, title: str | None = None, report_type: str = "comprehensive_seo") -> Report:
    latest_audit = (
        db.query(SEOAudit)
        .filter(SEOAudit.business_id == business.id)
        .order_by(SEOAudit.created_at.desc())
        .first()
    )
    latest_grid = (
        db.query(RankingHistory)
        .filter(RankingHistory.business_id == business.id)
        .order_by(RankingHistory.recorded_at.desc())
        .first()
    )
    kw_count = db.query(Keyword).filter(Keyword.business_id == business.id).count()
    comp_count = db.query(Competitor).filter(Competitor.business_id == business.id).count()
    rec_total = db.query(Recommendation).filter(Recommendation.business_id == business.id).count()
    rec_done = db.query(Recommendation).filter(Recommendation.business_id == business.id, Recommendation.is_completed == True).count()

    snapshot = {
        "business_name": business.name,
        "city": business.city,
        "overall_seo_score": business.overall_seo_score,
        "website_seo_score": business.website_seo_score,
        "gbp_health_score": business.gbp_health_score,
        "audit_date": latest_audit.created_at.isoformat() if latest_audit else None,
        "geo_grid_visibility": latest_grid.visibility_percentage if latest_grid else None,
        "geo_grid_keyword": latest_grid.keyword if latest_grid else None,
        "keywords_tracked": kw_count,
        "competitors_tracked": comp_count,
        "recommendations_completed": f"{rec_done}/{rec_total}",
    }

    report = Report(
        business_id=business.id,
        title=title or f"{business.name} — Hyperlocal SEO Intelligence Report",
        report_type=report_type,
        overall_score=business.overall_seo_score,
        summary_snapshot=snapshot,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


def build_report_pdf(db: Session, business: Business, report: Report) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Heading1"],
        fontSize=20,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=6,
    )
    subtitle_style = ParagraphStyle(
        "ReportSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#475569"),
        spaceAfter=14,
    )
    section_style = ParagraphStyle(
        "SectionHeader",
        parent=styles["Heading2"],
        fontSize=13,
        textColor=colors.HexColor("#4F46E5"),
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "BodyTextCustom",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#1E293B"),
    )

    elements = []
    elements.append(Paragraph("Hyperlocal SEO Optimiser — Executive SEO Report", title_style))
    elements.append(
        Paragraph(
            f"Business: <b>{business.name}</b> ({business.category}) | City: {business.city} | "
            f"Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}",
            subtitle_style,
        )
    )

    # 1. Score Summary Table
    elements.append(Paragraph("1. Overall Local SEO Performance", section_style))
    score_rows = [
        ["Metric", "Score / Value", "Notes"],
        ["Overall Local SEO Score", f"{business.overall_seo_score:.1f} / 100", "Weighted 7-factor hyperlocal score"],
        ["Website SEO Score", f"{business.website_seo_score:.1f} / 100", "Technical, local keywords & content"],
        ["Google Business Profile Health", f"{business.gbp_health_score:.1f} / 100", f"{business.gbp_photos_count} photos logged"],
        ["Customer Reputation", f"{business.average_rating:.1f} ★ ({business.review_count} reviews)", "Review volume & rating"],
    ]
    t1 = Table(score_rows, colWidths=[60 * mm, 45 * mm, 68 * mm])
    t1.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E293B")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(t1)
    elements.append(Spacer(1, 8))

    # 2. Latest Technical & Local SEO Audit
    latest_audit = (
        db.query(SEOAudit)
        .filter(SEOAudit.business_id == business.id)
        .order_by(SEOAudit.created_at.desc())
        .first()
    )
    elements.append(Paragraph("2. Technical & Local SEO Audit Breakdown", section_style))
    if latest_audit:
        audit_rows = [
            ["Category", "Score", "Category", "Score"],
            ["Technical SEO", f"{latest_audit.technical_score}/100", "Local Keywords", f"{latest_audit.local_keyword_score}/100"],
            ["GBP Optimisation", f"{latest_audit.gbp_score}/100", "Content Depth", f"{latest_audit.content_score}/100"],
            ["Reviews", f"{latest_audit.reviews_score}/100", "Citation / NAP", f"{latest_audit.citation_score}/100"],
        ]
        t2 = Table(audit_rows, colWidths=[45 * mm, 40 * mm, 48 * mm, 40 * mm])
        t2.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#334155")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("PADDING", (0, 0), (-1, -1), 5),
        ]))
        elements.append(t2)
    else:
        elements.append(Paragraph("No SEO audit run recorded yet.", body_style))

    # 3. Geo-Grid Visibility Summary
    latest_grid = (
        db.query(RankingHistory)
        .filter(RankingHistory.business_id == business.id)
        .order_by(RankingHistory.recorded_at.desc())
        .first()
    )
    elements.append(Paragraph("3. Geo-Grid Local Visibility (Simulated Demo Data)", section_style))
    if latest_grid:
        elements.append(
            Paragraph(
                f"Keyword: <b>{latest_grid.keyword}</b> | Grid: {latest_grid.grid_size}x{latest_grid.grid_size} "
                f"({latest_grid.radius_km} km radius) | Avg Rank: <b>#{latest_grid.average_rank}</b> | "
                f"Visibility: <b>{latest_grid.visibility_percentage}%</b><br/>"
                f"Best Point: {latest_grid.best_location} (#{latest_grid.best_rank}) | "
                f"Weakest Point: {latest_grid.worst_location} (#{latest_grid.worst_rank})<br/>"
                f"Distribution: Top 3 ({latest_grid.top3_count}), Rank 4-10 ({latest_grid.top10_count}), "
                f"Rank 11-20 ({latest_grid.rank_11_20_count}), 21+/Not Found ({latest_grid.not_found_count}).",
                body_style,
            )
        )
    else:
        elements.append(Paragraph("No Geo-Grid scans recorded yet.", body_style))

    # 4. Top Hyperlocal Keywords
    top_kws = (
        db.query(Keyword)
        .filter(Keyword.business_id == business.id)
        .order_by(Keyword.opportunity_score.desc())
        .limit(8)
        .all()
    )
    elements.append(Paragraph("4. Top Neighbourhood Keyword Opportunities (Simulated Estimates)", section_style))
    if top_kws:
        kw_rows = [["Keyword", "Locality", "Intent", "Est. Vol", "Opportunity"]]
        for k in top_kws:
            kw_rows.append([
                k.keyword[:38],
                k.target_locality[:18],
                k.search_intent[:16],
                str(k.estimated_volume),
                f"{k.opportunity_score}/100",
            ])
        t3 = Table(kw_rows, colWidths=[64 * mm, 34 * mm, 32 * mm, 20 * mm, 23 * mm])
        t3.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E293B")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTSIZE", (0, 0), (-1, -1), 8.5),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ("PADDING", (0, 0), (-1, -1), 5),
        ]))
        elements.append(t3)

    # 5. Competitor Comparison
    competitors = db.query(Competitor).filter(Competitor.business_id == business.id).all()
    elements.append(Paragraph("5. Local Competitor Landscape", section_style))
    if competitors:
        comp_rows = [["Competitor", "Locality", "SEO Score", "Reviews", "Overlap"]]
        for c in competitors[:6]:
            comp_rows.append([
                c.name[:32],
                c.locality[:22],
                f"{c.seo_score}/100",
                f"{c.review_count} ({c.average_rating}★)",
                f"{c.keyword_overlap}%",
            ])
        t4 = Table(comp_rows, colWidths=[58 * mm, 36 * mm, 26 * mm, 30 * mm, 23 * mm])
        t4.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#334155")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTSIZE", (0, 0), (-1, -1), 8.5),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("PADDING", (0, 0), (-1, -1), 5),
        ]))
        elements.append(t4)

    # 6. AI Action Plan Recommendations
    recs = (
        db.query(Recommendation)
        .filter(Recommendation.business_id == business.id)
        .order_by(Recommendation.is_completed.asc(), Recommendation.id.asc())
        .limit(8)
        .all()
    )
    elements.append(Paragraph("6. Prioritised AI SEO Action Plan", section_style))
    for idx, r in enumerate(recs, 1):
        status_label = "DONE" if r.is_completed else r.priority.upper()
        elements.append(
            Paragraph(
                f"<b>{idx}. [{status_label}] {r.issue}</b><br/>"
                f"Solution: {r.suggested_solution} <i>(Expected Impact: {r.expected_impact})</i>",
                body_style,
            )
        )
        elements.append(Spacer(1, 4))

    doc.build(elements)
    return buffer.getvalue()
