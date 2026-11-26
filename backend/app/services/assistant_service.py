from typing import Any, Dict, List
from sqlalchemy.orm import Session

from app.models.models import (
    AIConversation,
    Business,
    Competitor,
    Keyword,
    RankingHistory,
    Recommendation,
    SEOAudit,
)
from app.services.llm_client import generate_llm_text


def build_business_context(db: Session, business: Business) -> Dict[str, Any]:
    latest_audit = (
        db.query(SEOAudit)
        .filter(SEOAudit.business_id == business.id)
        .order_by(SEOAudit.created_at.desc())
        .first()
    )
    top_keywords = (
        db.query(Keyword)
        .filter(Keyword.business_id == business.id)
        .order_by(Keyword.opportunity_score.desc())
        .limit(8)
        .all()
    )
    competitors = (
        db.query(Competitor)
        .filter(Competitor.business_id == business.id)
        .order_by(Competitor.seo_score.desc())
        .limit(5)
        .all()
    )
    latest_grid = (
        db.query(RankingHistory)
        .filter(RankingHistory.business_id == business.id)
        .order_by(RankingHistory.recorded_at.desc())
        .first()
    )
    pending_recs = (
        db.query(Recommendation)
        .filter(Recommendation.business_id == business.id, Recommendation.is_completed == False)
        .limit(5)
        .all()
    )

    return {
        "business": {
            "name": business.name,
            "category": business.category,
            "city": business.city,
            "areas": business.target_service_areas,
            "overall_score": business.overall_seo_score,
            "website_score": business.website_seo_score,
            "gbp_score": business.gbp_health_score,
            "reviews": f"{business.review_count} ({business.average_rating}★)",
        },
        "latest_audit_issues": [
            {"check": f.check_name, "status": f.status, "details": f.details}
            for f in (latest_audit.findings if latest_audit else [])
            if f.status in ("fail", "warning")
        ][:6],
        "top_keywords": [
            {"keyword": k.keyword, "locality": k.target_locality, "opportunity": k.opportunity_score, "intent": k.search_intent}
            for k in top_keywords
        ],
        "competitors": [
            {"name": c.name, "seo_score": c.seo_score, "reviews": c.review_count, "rating": c.average_rating}
            for c in competitors
        ],
        "geo_grid": {
            "keyword": latest_grid.keyword,
            "avg_rank": latest_grid.average_rank,
            "visibility_pct": latest_grid.visibility_percentage,
            "best": latest_grid.best_location,
            "worst": latest_grid.worst_location,
        }
        if latest_grid
        else None,
        "pending_recommendations": [r.issue for r in pending_recs],
    }


def chat_with_seo_assistant(db: Session, business: Business, user_message: str) -> AIConversation:
    context = build_business_context(db, business)

    user_entry = AIConversation(
        business_id=business.id,
        role="user",
        message=user_message,
        context_used={},
        source_engine="user",
    )
    db.add(user_entry)
    db.flush()

    ai_reply = generate_llm_text(
        "You are Hyperlocal SEO Assistant, an expert AI advisor inside the Hyperlocal SEO Optimiser SaaS platform. "
        "Always ground your answer in the provided live business context (audit issues, geo-grid, keywords, competitors). "
        "Be specific, actionable, and concise using markdown.",
        f"Business Context:\n{context}\n\nUser Question: {user_message}",
    )

    source_engine = "openai" if ai_reply else "rule_based"
    if not ai_reply:
        ai_reply = _rule_based_assistant_reply(business, context, user_message)

    assistant_entry = AIConversation(
        business_id=business.id,
        role="assistant",
        message=ai_reply,
        context_used={
            "overall_score": business.overall_seo_score,
            "top_keywords_count": len(context["top_keywords"]),
            "issues_referenced": len(context["latest_audit_issues"]),
        },
        source_engine=source_engine,
    )
    db.add(assistant_entry)
    db.commit()
    db.refresh(assistant_entry)
    return assistant_entry


def _rule_based_assistant_reply(business: Business, ctx: Dict[str, Any], question: str) -> str:
    q = question.lower()
    areas = ", ".join((business.target_service_areas or [business.city])[:3])
    top_kws = ctx.get("top_keywords", [])
    issues = ctx.get("latest_audit_issues", [])
    comps = ctx.get("competitors", [])
    grid = ctx.get("geo_grid")

    if "keyword" in q:
        kw_list = "\n".join(
            f"- **{k['keyword']}** ({k['locality']}) — Opportunity Score: **{k['opportunity']}/100** ({k['intent']})"
            for k in top_kws[:5]
        ) or f"- Best {business.category.lower()} in {areas}"
        return (
            f"### Recommended Hyperlocal Keywords for {business.name}\n\n"
            f"Based on your Keyword Intelligence data, prioritise these neighbourhood opportunities first:\n\n"
            f"{kw_list}\n\n"
            f"**Next step:** Place your top 2 keywords in your H1, title tag, and build dedicated section copy for {areas}."
        )

    if "competitor" in q or "outrank" in q:
        if comps:
            leader = comps[0]
            return (
                f"### Why Competitors Rank & How {business.name} Can Beat Them\n\n"
                f"Your top tracked competitor **{leader['name']}** scores **{leader['seo_score']}/100** with "
                f"**{leader['reviews']} reviews ({leader['rating']}★)** vs your **{business.overall_seo_score}/100** and **{business.review_count} reviews**.\n\n"
                f"**3 Immediate Levers:**\n"
                f"1. Fix your top audit issue: *{issues[0]['check'] if issues else 'LocalBusiness schema & title local keywords'}*.\n"
                f"2. Build dedicated pages targeting {areas} where competitor overlap is weaker.\n"
                f"3. Increase monthly review velocity with post-service review links."
            )

    if "optimise" in q or "website" in q or "fix" in q or "audit" in q:
        issue_lines = "\n".join(
            f"- **{i['check']}** ({i['status'].upper()}): {i['details']}" for i in issues[:4]
        ) or "- No critical issues detected; focus on neighbourhood landing pages."
        return (
            f"### Priority Website SEO Fixes for {business.name}\n\n"
            f"Your Website SEO score is currently **{business.website_seo_score}/100** (Overall: **{business.overall_seo_score}/100**).\n\n"
            f"{issue_lines}\n\n"
            f"Head to the **Action Planner** to check off each fix and track your projected score gain."
        )

    # General local strategy reply
    grid_note = (
        f"On your latest Geo-Grid for *'{grid['keyword']}'*, your visibility is **{grid['visibility_pct']}%** "
        f"(strongest at **{grid['best']}**, weakest at **{grid['worst']}**).\n\n"
        if grid
        else ""
    )
    return (
        f"### Tailored Hyperlocal SEO Strategy for {business.name}\n\n"
        f"- **Current Health:** Overall Score **{business.overall_seo_score}/100** | Website **{business.website_seo_score}/100** | GBP **{business.gbp_health_score}/100**\n"
        f"{grid_note}"
        f"**Top 3 Priorities for {areas}:**\n"
        f"1. **Target High-Opportunity Keywords:** Focus on *{top_kws[0]['keyword'] if top_kws else f'Best {business.category} in {business.city}'}*.\n"
        f"2. **Resolve Audit Blockers:** Address *{issues[0]['check'] if issues else 'LocalBusiness Schema & Title Tag optimisation'}*.\n"
        f"3. **Strengthen Neighbourhood Signals:** Expand GBP photos ({business.gbp_photos_count} logged), weekly posts, and reviews ({business.review_count} total)."
    )


def generate_local_content(
    business: Business,
    content_type: str,
    target_locality: str = "",
    primary_keyword: str = "",
    tone: str = "persuasive",
) -> Dict[str, Any]:
    loc = target_locality.strip() or (business.target_service_areas[0] if business.target_service_areas else business.city)
    kw = primary_keyword.strip() or (business.primary_keywords[0] if business.primary_keywords else f"{business.category} in {loc}")

    ai_content = generate_llm_text(
        "You are a hyperlocal SEO copywriter. Write clean, conversion-focused markdown tailored to the exact locality.",
        (
            f"Generate '{content_type}' content for {business.name} ({business.category}) in {loc}, {business.city}. "
            f"Primary keyword: '{kw}'. Tone: {tone}. Phone: {business.phone}. Address: {business.address}."
        ),
    )
    if ai_content:
        return {"content_type": content_type, "locality": loc, "source_engine": "openai", "content": ai_content}

    if content_type == "landing_page":
        content = (
            f"# Trusted {business.category} in {loc}, {business.city} — {business.name}\n\n"
            f"Looking for reliable **{kw}** near **{loc}**? **{business.name}** delivers personalised, "
            f"high-standard {business.category.lower()} services just minutes from the heart of {loc}.\n\n"
            f"## Why {loc} Residents Choose {business.name}\n"
            f"- **Convenient Neighbourhood Access:** Located at {business.address or business.city}, easily reachable from {loc}.\n"
            f"- **Verified Local Reputation:** Rated **{business.average_rating or 4.7}★** across **{business.review_count or 42}+** local reviews.\n"
            f"- **Transparent Guidance & Same-Week Slots:** Clear plans with zero hidden surprises.\n\n"
            f"## Book Your Appointment Near {loc}\n"
            f"Call **{business.phone or 'our front desk'}** today or visit us in {business.city} to get started."
        )
    elif content_type == "blog_topics":
        content = (
            f"### Hyperlocal SEO Blog Topics for {loc}, {business.city}\n\n"
            f"1. **How to Choose the Best {business.category} Near {loc} (2026 Checklist)**\n"
            f"2. **5 Signs You Need a {business.category} Specialist in {business.city}**\n"
            f"3. **{kw.title()}: Transparent Pricing & What to Expect Locally**\n"
            f"4. **Why Residents of {loc} Trust {business.name} for Long-Term Care**\n"
            f"5. **Comparing Top {business.category} Options Around {loc} & Nearby Sectors**"
        )
    elif content_type == "meta_descriptions":
        content = (
            f"### Optimised Title & Meta Description Options ({loc})\n\n"
            f"**Option 1 (Transactional):**\n"
            f"- **Title:** {kw.title()} | {business.name} ({loc})\n"
            f"- **Meta:** Looking for {kw.lower()}? Visit {business.name} near {loc}, {business.city}. Rated {business.average_rating or 4.7}★. Book your appointment today.\n\n"
            f"**Option 2 (Trust & Convenience):**\n"
            f"- **Title:** Trusted {business.category} Near {loc}, {business.city} | {business.name}\n"
            f"- **Meta:** Top-rated {business.category.lower()} serving {loc} and {business.city}. Experienced specialists, transparent care & flexible timings. Call now!"
        )
    elif content_type == "faqs":
        content = (
            f"### Local FAQ Schema Content for {loc}\n\n"
            f"**Q: Where is {business.name} located relative to {loc}?**\n"
            f"A: We are located at {business.address or business.city}, offering quick access for residents and commuters from {loc}.\n\n"
            f"**Q: What services does {business.name} offer for '{kw}'?**\n"
            f"A: We provide complete {business.category.lower()} consultations, tailored treatments, and ongoing local support.\n\n"
            f"**Q: How do I book an appointment near {loc}?**\n"
            f"A: Call us directly at {business.phone or 'our booking line'} or submit a quick request on our website."
        )
    elif content_type == "service_descriptions":
        content = (
            f"### Local Service Copy: {kw.title()} in {loc}\n\n"
            f"At **{business.name}**, our **{kw.lower()}** service is built around the needs of {loc} residents. "
            f"Whether you need an urgent consultation or ongoing care in {business.city}, our team combines modern "
            f"expertise with friendly neighbourhood convenience."
        )
    else:  # gbp_post
        content = (
            f"📍 **Serving {loc} & {business.city}: {kw.title()}**\n\n"
            f"Need dependable {business.category.lower()} close to {loc}? Visit **{business.name}** for fast appointments, "
            f"experienced specialists, and {business.average_rating or 4.7}★ rated local care.\n\n"
            f"📞 Call {business.phone or 'us today'} to reserve your slot!"
        )

    return {"content_type": content_type, "locality": loc, "source_engine": "rule_based", "content": content}
