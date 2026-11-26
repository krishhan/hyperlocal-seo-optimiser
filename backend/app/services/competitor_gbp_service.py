import hashlib
from typing import Any, Dict, List
from sqlalchemy.orm import Session

from app.models.models import Business, Competitor
from app.services.llm_client import generate_llm_text


def create_competitor_with_analysis(
    db: Session,
    business: Business,
    name: str,
    website_url: str,
    category: str,
    locality: str,
    review_count: int,
    average_rating: float,
) -> Competitor:
    digest = hashlib.md5(f"{name}:{locality}".lower().encode("utf-8")).hexdigest()
    base_seo = 55.0 + (int(digest[:2], 16) % 32)
    if review_count > 60:
        base_seo = min(92.0, base_seo + 8.0)
    if website_url.startswith("https://"):
        base_seo = min(94.0, base_seo + 4.0)
    overlap = round(35.0 + (int(digest[2:4], 16) % 48), 1)

    strengths = []
    weaknesses = []
    if review_count >= (business.review_count or 0):
        strengths.append(f"Higher review volume ({review_count} reviews vs your {business.review_count})")
    else:
        weaknesses.append(f"Lower review count ({review_count} vs your {business.review_count})")

    if average_rating >= 4.4:
        strengths.append(f"Strong customer rating ({average_rating:.1f}★)")
    else:
        weaknesses.append(f"Room to beat their {average_rating:.1f}★ reputation score")

    if locality:
        strengths.append(f"Established local footprint in {locality}")
    if not website_url:
        weaknesses.append("Weak or missing dedicated website domain")
    else:
        weaknesses.append("Limited neighbourhood-specific landing pages observed (simulated benchmark)")

    notes = (
        f"{name} holds an estimated {base_seo:.1f}/100 SEO score with {overlap:.0f}% local keyword overlap in "
        f"{locality or business.city}. Focus on outperforming them in hyperlocal landing pages and review velocity."
    )

    comp = Competitor(
        business_id=business.id,
        name=name,
        website_url=website_url,
        category=category or business.category,
        locality=locality or business.city,
        seo_score=round(base_seo, 1),
        keyword_overlap=overlap,
        review_count=review_count,
        average_rating=average_rating,
        strengths=strengths,
        weaknesses=weaknesses,
        ai_comparison_notes=notes,
        is_simulated=True,
    )
    db.add(comp)
    db.commit()
    db.refresh(comp)
    return comp


def generate_competitor_comparison_report(business: Business, competitors: List[Competitor]) -> Dict[str, Any]:
    if not competitors:
        return {
            "source_engine": "rule_based",
            "report": "Add at least one local competitor to generate a head-to-head hyperlocal comparison report.",
        }

    comp_lines = [
        f"- {c.name} ({c.locality}): SEO {c.seo_score}/100, {c.review_count} reviews ({c.average_rating}★), {c.keyword_overlap}% keyword overlap"
        for c in competitors
    ]
    ai_text = generate_llm_text(
        "You are a hyperlocal competitive SEO analyst. Provide a structured, concise comparison report with: "
        "1) Executive Summary, 2) Why Top Competitors Rank, 3) Quick Wins to Overtake Them.",
        (
            f"My Business: {business.name} ({business.category}) in {business.city}, "
            f"Overall SEO Score: {business.overall_seo_score}/100, Reviews: {business.review_count} ({business.average_rating}★), "
            f"Target Areas: {', '.join(business.target_service_areas or [])}.\n"
            f"Competitors:\n" + "\n".join(comp_lines)
        ),
    )
    if ai_text:
        return {"source_engine": "openai", "report": ai_text}

    leader = max(competitors, key=lambda c: c.seo_score)
    avg_comp_reviews = round(sum(c.review_count for c in competitors) / len(competitors))
    areas = ", ".join((business.target_service_areas or [business.city])[:3])
    report = (
        f"### Competitive Gap Analysis for {business.name}\n\n"
        f"**1. Market Benchmark**\n"
        f"- Your Overall Local SEO Score is **{business.overall_seo_score}/100** compared to local leader **{leader.name}** at **{leader.seo_score}/100**.\n"
        f"- Local competitors average **{avg_comp_reviews} reviews**, while your profile has **{business.review_count} reviews**.\n\n"
        f"**2. Why Competitors Capture Map Pack Clicks**\n"
        f"- Competitors with higher review velocity and neighbourhood-anchored pages win 'near me' queries in {areas}.\n\n"
        f"**3. 30-Day Action Plan to Overtake {leader.name}**\n"
        f"- Publish dedicated service + locality pages for {areas} with LocalBusiness JSON-LD schema.\n"
        f"- Run a consistent review acquisition workflow to surpass {max(avg_comp_reviews + 10, business.review_count + 15)} reviews.\n"
        f"- Post weekly Google Business Profile updates featuring local offers and neighbourhood landmarks."
    )
    return {"source_engine": "rule_based", "report": report}


def generate_gbp_asset(
    business: Business,
    action: str,
    tone: str = "professional",
    review_text: str | None = None,
    reviewer_name: str | None = None,
    rating: int | None = 5,
    post_topic: str | None = None,
) -> Dict[str, Any]:
    areas = ", ".join((business.target_service_areas or [business.city])[:4])
    services = ", ".join((business.gbp_services or business.primary_keywords or [business.category])[:5])

    prompt_map = {
        "description": f"Write a 700-character Google Business Profile description for {business.name}, a {business.category} in {business.city} serving {areas}. Services: {services}. Tone: {tone}.",
        "categories": f"Suggest 1 primary and 5 secondary Google Business Profile categories for {business.name} ({business.category}). Return a clean bullet list.",
        "services": f"Suggest 8 high-intent Google Business Profile services with short descriptions for {business.name} ({business.category}) in {business.city}.",
        "review_response": f"Write a warm, {tone} owner response to a {rating}-star review from {reviewer_name or 'a customer'}: '{review_text or 'Great service!'}'. Naturally mention {business.name} and {business.city}.",
        "post": f"Write an engaging Google Business Profile update post (150-220 words) with CTA for {business.name} in {business.city} about: {post_topic or f'Special {business.category} care in {areas}'}.",
    }

    ai_out = generate_llm_text(
        "You are a Google Business Profile optimisation specialist. Follow Google GBP guidelines (no keyword stuffing).",
        prompt_map.get(action, prompt_map["description"]),
    )
    if ai_out:
        return {"action": action, "source_engine": "openai", "content": ai_out}

    # Intelligent structured fallback
    if action == "description":
        content = (
            f"{business.name} is a trusted {business.category} located in {business.city}, proudly serving "
            f"{areas}. We specialise in {services}, delivering reliable, patient- and customer-first experiences "
            f"backed by modern standards and transparent pricing. Conveniently accessible from major local landmarks "
            f"in {business.city}, our team is dedicated to helping local residents and families with prompt, "
            f"personalised service. Visit us at {business.address or business.city} or call {business.phone or 'our desk'} to book today."
        )
    elif action == "categories":
        content = (
            f"**Primary Category:** {business.category}\n"
            f"**Recommended Secondary Categories:**\n"
            f"- Local {business.category} Specialist\n"
            f"- Emergency {business.category} Service\n"
            f"- Family {business.category} Care\n"
            f"- {business.category} Consultant\n"
            f"- Wellness & Local Care Centre"
        )
    elif action == "services":
        base_kw = business.primary_keywords or [business.category]
        items = [
            f"1. **Comprehensive {business.category} Consultation** — Detailed local assessment and personalised roadmap.",
            f"2. **Express {base_kw[0].title()}** — Fast-turnaround local appointments for {areas} residents.",
            f"3. **Premium Care Package** — End-to-end solution with transparent local pricing.",
            f"4. **Same-Day Local Support** — Priority slots for nearby walk-ins in {business.city}.",
            f"5. **Preventive & Maintenance Plan** — Ongoing checkups tailored for families and professionals.",
        ]
        content = "\n".join(items)
    elif action == "review_response":
        name = reviewer_name or "Valued Customer"
        if (rating or 5) >= 4:
            content = (
                f"Thank you so much, {name}, for sharing your kind feedback! We're thrilled you had a great experience "
                f"with {business.name} in {business.city}. Our team works hard to serve our {areas.split(',')[0]} "
                f"community with care and consistency. We look forward to welcoming you again soon!"
            )
        else:
            content = (
                f"Thank you for your candid feedback, {name}. At {business.name} in {business.city}, we take every "
                f"experience seriously and are sorry we fell short of expectations. Please reach us directly at "
                f"{business.phone or 'our support desk'} so our manager can make this right immediately."
            )
    else:
        topic = post_topic or f"Dedicated {business.category} Appointments in {areas}"
        content = (
            f"**{topic}**\n\n"
            f"Looking for reliable {business.category.lower()} near {areas}? {business.name} in {business.city} "
            f"now offers flexible weekday and weekend slots with transparent local care.\n\n"
            f"📍 Visit us: {business.address or business.city}\n"
            f"📞 Call to book: {business.phone or 'Tap Call Now'}\n\n"
            f"Book your visit today and experience trusted neighbourhood service!"
        )

    return {"action": action, "source_engine": "rule_based", "content": content}
