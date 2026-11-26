from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.models.models import (
    AuditFinding,
    Business,
    Recommendation,
    SEOAudit,
    Task,
)
from app.services.llm_client import generate_llm_json


def _rule_based_recommendations(
    business: Business,
    audit: Optional[SEOAudit],
    findings: List[AuditFinding],
) -> List[Dict[str, Any]]:
    recs: List[Dict[str, Any]] = []
    areas = business.target_service_areas or [business.city]
    area_str = ", ".join(areas[:3])

    for f in findings:
        if f.status not in ("fail", "warning"):
            continue
        check_lower = f.check_name.lower()
        if "title" in check_lower:
            recs.append({
                "category": "Local Keyword Optimisation",
                "issue": "Missing or sub-optimal location-specific keywords in homepage title tag",
                "why_it_matters": f.details or "Search engines weigh the <title> tag heavily for hyperlocal intent matching.",
                "suggested_solution": f"Update homepage <title> to: '{business.category} in {areas[0]}, {business.city} | {business.name}'.",
                "expected_impact": "Higher CTR and stronger relevance for neighbourhood-level searches.",
                "priority": "Critical" if f.status == "fail" else "High",
                "effort": "Low",
                "estimated_score_gain": 6.5,
            })
        elif "meta description" in check_lower:
            recs.append({
                "category": "Local Keyword Optimisation",
                "issue": "Meta description lacks clear neighbourhood targeting or optimal length",
                "why_it_matters": "A compelling local meta description boosts organic click-through rates from map-adjacent SERPs.",
                "suggested_solution": f"Write a 140–155 char description mentioning {business.category}, {area_str}, and a clear CTA.",
                "expected_impact": "+12–18% organic search click-through rate.",
                "priority": "High",
                "effort": "Low",
                "estimated_score_gain": 4.0,
            })
        elif "schema" in check_lower:
            recs.append({
                "category": "Technical SEO",
                "issue": "Missing LocalBusiness JSON-LD structured data markup",
                "why_it_matters": "Structured data explicitly links your business entity, address, service areas, and geo-coordinates for Google.",
                "suggested_solution": f"Embed JSON-LD LocalBusiness schema in <head> with exact NAP, latitude {business.latitude}, longitude {business.longitude}, and areaServed ({area_str}).",
                "expected_impact": "Stronger entity trust and eligibility for rich local results.",
                "priority": "Critical",
                "effort": "Medium",
                "estimated_score_gain": 7.0,
            })
        elif "viewport" in check_lower:
            recs.append({
                "category": "Technical SEO",
                "issue": "Missing mobile viewport meta configuration",
                "why_it_matters": "Most 'near me' searches happen on smartphones; non-responsive pages get demoted in mobile-first indexing.",
                "suggested_solution": "Add <meta name='viewport' content='width=device-width, initial-scale=1'> and test mobile tap targets.",
                "expected_impact": "Improved mobile usability and lower bounce rate.",
                "priority": "Critical",
                "effort": "Low",
                "estimated_score_gain": 5.5,
            })
        elif "neighbourhood" in check_lower or "service area" in check_lower:
            recs.append({
                "category": "Content Optimisation",
                "issue": f"Under-represented neighbourhood keywords for {area_str}",
                "why_it_matters": "Ranking in surrounding sectors requires dedicated hyperlocal landing pages or structured service-area sections.",
                "suggested_solution": f"Create dedicated local landing pages for {', '.join(areas[:4])} featuring directions, landmarks, and neighbourhood testimonials.",
                "expected_impact": "Expands green 1–3 rank radius across neighbouring sectors on the Geo-Grid.",
                "priority": "High",
                "effort": "High",
                "estimated_score_gain": 8.0,
            })
        elif "content depth" in check_lower:
            recs.append({
                "category": "Content Optimisation",
                "issue": "Thin homepage/service page copy below 600 words",
                "why_it_matters": "Thin pages struggle to capture long-tail local intent and neighbourhood modifiers.",
                "suggested_solution": f"Expand core service copy to 700+ words with FAQs, local pricing guidance, and neighbourhood trust proof.",
                "expected_impact": "Ranks for 3x more hyperlocal long-tail variations.",
                "priority": "Medium",
                "effort": "Medium",
                "estimated_score_gain": 4.5,
            })
        elif "nap" in check_lower:
            recs.append({
                "category": "Citation Consistency",
                "issue": "Incomplete or inconsistent NAP (Name, Address, Phone) signals",
                "why_it_matters": "Inconsistent address or phone formatting weakens local pack confidence.",
                "suggested_solution": f"Standardize '{business.name} | {business.address}, {business.city} | {business.phone}' in your footer and all directories.",
                "expected_impact": "Higher local map pack stability across nearby grid points.",
                "priority": "High",
                "effort": "Low",
                "estimated_score_gain": 5.0,
            })
        elif "google business profile" in check_lower:
            recs.append({
                "category": "Google Business Profile",
                "issue": "Google Business Profile completeness is below optimal threshold",
                "why_it_matters": "GBP signals account for one of the largest local pack ranking factors.",
                "suggested_solution": "Complete secondary categories, add 10+ geo-relevant photos, publish weekly GBP posts, and populate Q&A.",
                "expected_impact": "+20–35% increase in Map Pack calls and direction requests.",
                "priority": "High",
                "effort": "Medium",
                "estimated_score_gain": 6.0,
            })
        elif "review" in check_lower:
            recs.append({
                "category": "Reviews & Reputation",
                "issue": f"Review velocity and volume ({business.review_count} reviews) trail top local leaders",
                "why_it_matters": "Fresh, keyword-rich local customer reviews improve both Map Pack rankings and conversion.",
                "suggested_solution": "Launch an automated post-visit WhatsApp/SMS review link campaign targeting 8–10 new reviews per month and reply to all reviews.",
                "expected_impact": "Boosts Map Pack prominence and local conversion rate.",
                "priority": "Medium",
                "effort": "Medium",
                "estimated_score_gain": 4.5,
            })
        elif "alt" in check_lower:
            recs.append({
                "category": "Technical SEO",
                "issue": "Images missing descriptive alt attributes",
                "why_it_matters": "Alt attributes improve accessibility and reinforce local service context in Google Image & local search.",
                "suggested_solution": f"Add concise alt text describing each photo with natural {business.category} and {business.city} context.",
                "expected_impact": "Improved accessibility score and image search visibility.",
                "priority": "Low",
                "effort": "Low",
                "estimated_score_gain": 2.0,
            })

    if not recs:
        recs.append({
            "category": "Content Optimisation",
            "issue": f"Expand hyperlocal authority across {area_str}",
            "why_it_matters": "Continuous local content and GBP updates keep competitors from overtaking top-3 grid positions.",
            "suggested_solution": f"Publish monthly neighbourhood case studies and weekly GBP updates mentioning {area_str}.",
            "expected_impact": "Sustains top-3 Geo-Grid coverage.",
            "priority": "Medium",
            "effort": "Medium",
            "estimated_score_gain": 3.5,
        })

    # Deduplicate by issue title
    seen = set()
    unique_recs = []
    for r in recs:
        if r["issue"] not in seen:
            seen.add(r["issue"])
            unique_recs.append(r)
    return unique_recs[:10]


def generate_action_plan(db: Session, business: Business, clear_pending: bool = True) -> List[Recommendation]:
    latest_audit = (
        db.query(SEOAudit)
        .filter(SEOAudit.business_id == business.id)
        .order_by(SEOAudit.created_at.desc())
        .first()
    )
    findings = latest_audit.findings if latest_audit else []

    if clear_pending:
        pending_recs = (
            db.query(Recommendation)
            .filter(Recommendation.business_id == business.id, Recommendation.is_completed == False)
            .all()
        )
        for pr in pending_recs:
            db.delete(pr)
        db.flush()

    source_engine = "rule_based"
    rec_items: List[Dict[str, Any]] = []

    findings_summary = [
        {
            "category": f.category,
            "check_name": f.check_name,
            "status": f.status,
            "details": f.details,
            "current_value": f.current_value,
        }
        for f in findings
        if f.status in ("fail", "warning")
    ]

    ai_payload = generate_llm_json(
        "You are a senior hyperlocal SEO architect. Given real audit findings and business profile data, "
        "return JSON with key 'recommendations': array of 6-8 objects with keys: "
        "category, issue, why_it_matters, suggested_solution, expected_impact, priority (Critical|High|Medium|Low), "
        "effort (Low|Medium|High), estimated_score_gain (number 1-10).",
        (
            f"Business: {business.name} ({business.category}) in {business.city}. "
            f"Service areas: {business.target_service_areas}. Primary keywords: {business.primary_keywords}. "
            f"Current scores: Overall={business.overall_seo_score}, Website={business.website_seo_score}, GBP={business.gbp_health_score}. "
            f"Audit findings needing attention: {findings_summary}"
        ),
    )

    if ai_payload and isinstance(ai_payload.get("recommendations"), list) and len(ai_payload["recommendations"]) >= 3:
        source_engine = "openai"
        for item in ai_payload["recommendations"][:8]:
            prio = str(item.get("priority", "High"))
            if prio not in ("Critical", "High", "Medium", "Low"):
                prio = "High"
            eff = str(item.get("effort", "Medium"))
            if eff not in ("Low", "Medium", "High"):
                eff = "Medium"
            rec_items.append({
                "category": str(item.get("category", "Local SEO")),
                "issue": str(item.get("issue", "Optimise local signal"))[:290],
                "why_it_matters": str(item.get("why_it_matters", "Improves local search ranking factors.")),
                "suggested_solution": str(item.get("suggested_solution", "Implement recommended SEO fix.")),
                "expected_impact": str(item.get("expected_impact", "Improved neighbourhood ranking visibility."))[:250],
                "priority": prio,
                "effort": eff,
                "estimated_score_gain": float(item.get("estimated_score_gain", 4.0)),
            })
    else:
        rec_items = _rule_based_recommendations(business, latest_audit, findings)

    created: List[Recommendation] = []
    for idx, item in enumerate(rec_items):
        rec = Recommendation(
            business_id=business.id,
            audit_id=latest_audit.id if latest_audit else None,
            source_engine=source_engine,
            **item,
        )
        db.add(rec)
        db.flush()

        due_label = "Immediate" if item["priority"] == "Critical" else ("This Week" if item["priority"] == "High" else "This Month")
        task = Task(
            business_id=business.id,
            recommendation_id=rec.id,
            title=item["issue"][:250],
            description=item["suggested_solution"],
            status="pending",
            priority=item["priority"],
            due_label=due_label,
        )
        db.add(task)
        created.append(rec)

    db.commit()
    for r in created:
        db.refresh(r)
    return created


def toggle_recommendation_completion(
    db: Session,
    rec: Recommendation,
    is_completed: bool,
) -> Recommendation:
    rec.is_completed = is_completed
    rec.completed_at = datetime.now(timezone.utc) if is_completed else None
    for t in rec.tasks:
        t.status = "completed" if is_completed else "pending"
        t.completed_at = rec.completed_at
    db.commit()
    db.refresh(rec)
    return rec
