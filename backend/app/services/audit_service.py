from typing import Any, Dict, List, Tuple
from urllib.parse import urlparse
import httpx
from bs4 import BeautifulSoup
from sqlalchemy.orm import Session

from app.models.models import AuditFinding, Business, DEFAULT_SCORING_WEIGHTS, SEOAudit


def normalize_weights(raw_weights: Dict[str, Any] | None) -> Dict[str, float]:
    weights = dict(DEFAULT_SCORING_WEIGHTS)
    if raw_weights:
        for key in weights:
            if key in raw_weights and raw_weights[key] is not None:
                weights[key] = float(raw_weights[key])
    total = sum(weights.values())
    if total <= 0:
        return dict(DEFAULT_SCORING_WEIGHTS)
    return {k: round((v / total) * 100.0, 2) for k, v in weights.items()}


def fetch_and_parse_html(url: str) -> Tuple[str, Dict[str, Any]]:
    if not url or not url.strip():
        return "manual_input", {}
    target = url.strip()
    if not target.startswith(("http://", "https://")):
        target = f"https://{target}"

    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        ),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    }
    try:
        ssl_verified = True
        try:
            with httpx.Client(timeout=12.0, follow_redirects=True, headers=headers) as client:
                resp = client.get(target)
        except httpx.ConnectError as ssl_exc:
            if "certificate" in str(ssl_exc).lower() or "ssl" in str(ssl_exc).lower():
                ssl_verified = False
                with httpx.Client(timeout=12.0, follow_redirects=True, headers=headers, verify=False) as client:
                    resp = client.get(target)
            else:
                raise
        if resp.status_code >= 400:
            return "unreachable_fallback", {"status_code": resp.status_code, "url": str(resp.url)}
        soup = BeautifulSoup(resp.text, "lxml")
        title_tag = soup.find("title")
        title = title_tag.get_text(strip=True) if title_tag else ""
        meta_desc_tag = soup.find("meta", attrs={"name": lambda x: x and x.lower() == "description"})
        meta_desc = meta_desc_tag.get("content", "").strip() if meta_desc_tag else ""
        viewport_tag = soup.find("meta", attrs={"name": lambda x: x and x.lower() == "viewport"})
        canonical_tag = soup.find("link", attrs={"rel": lambda x: x and "canonical" in [r.lower() for r in (x if isinstance(x, list) else [x])]})

        h1_tags = [h.get_text(" ", strip=True) for h in soup.find_all("h1")]
        h2_tags = [h.get_text(" ", strip=True) for h in soup.find_all("h2")]
        imgs = soup.find_all("img")
        imgs_missing_alt = sum(1 for img in imgs if not img.get("alt") or not str(img.get("alt")).strip())

        parsed_domain = urlparse(str(resp.url)).netloc.lower()
        links = soup.find_all("a", href=True)
        internal_links = 0
        external_links = 0
        for a in links:
            href = a["href"].strip()
            if href.startswith("/") or parsed_domain in href.lower():
                internal_links += 1
            elif href.startswith("http"):
                external_links += 1

        schema_scripts = soup.find_all("script", attrs={"type": "application/ld+json"})
        schema_text = " ".join(s.get_text(" ", strip=True) for s in schema_scripts)
        has_local_business_schema = any(
            term in schema_text.lower()
            for term in ["localbusiness", "dentist", "restaurant", "healthclub", "medicalclinic", "store", "organization"]
        )

        body_text = soup.get_text(" ", strip=True)
        word_count = len(body_text.split())

        return "live_html", {
            "final_url": str(resp.url),
            "status_code": resp.status_code,
            "is_https": str(resp.url).startswith("https://"),
            "ssl_verified": ssl_verified,
            "title": title,
            "title_length": len(title),
            "meta_description": meta_desc,
            "meta_description_length": len(meta_desc),
            "has_viewport": viewport_tag is not None,
            "has_canonical": canonical_tag is not None,
            "h1_count": len(h1_tags),
            "h1_texts": h1_tags[:3],
            "h2_count": len(h2_tags),
            "total_images": len(imgs),
            "images_missing_alt": imgs_missing_alt,
            "internal_links": internal_links,
            "external_links": external_links,
            "has_schema": len(schema_scripts) > 0,
            "has_local_business_schema": has_local_business_schema,
            "word_count": word_count,
            "body_text_sample": body_text[:4000].lower(),
        }
    except Exception as exc:
        return "unreachable_fallback", {"error": str(exc), "url": target}


def run_business_seo_audit(db: Session, business: Business, override_url: str | None = None) -> SEOAudit:
    target_url = override_url if override_url is not None else business.website_url
    fetch_status, metrics = fetch_and_parse_html(target_url)

    city_lower = (business.city or "").lower()
    areas_lower = [a.lower() for a in (business.target_service_areas or []) if a]
    keywords_lower = [k.lower() for k in (business.primary_keywords or []) if k]
    phone_digits = "".join(ch for ch in (business.phone or "") if ch.isdigit())

    findings_data: List[Dict[str, Any]] = []

    if fetch_status == "live_html":
        title = metrics.get("title", "")
        title_len = metrics.get("title_length", 0)
        meta_desc = metrics.get("meta_description", "")
        meta_len = metrics.get("meta_description_length", 0)
        body_sample = metrics.get("body_text_sample", "")
        is_https = metrics.get("is_https", False)
        has_viewport = metrics.get("has_viewport", False)
        has_canonical = metrics.get("has_canonical", False)
        h1_count = metrics.get("h1_count", 0)
        h1_text = " ".join(metrics.get("h1_texts", [])).lower()
        total_imgs = metrics.get("total_images", 0)
        missing_alt = metrics.get("images_missing_alt", 0)
        internal_links = metrics.get("internal_links", 0)
        has_local_schema = metrics.get("has_local_business_schema", False)
        word_count = metrics.get("word_count", 0)

        # 1. Technical SEO checks
        tech_points = 0
        ssl_verified = metrics.get("ssl_verified", True)
        if is_https and ssl_verified:
            tech_points += 25
            findings_data.append({
                "category": "Technical SEO",
                "check_name": "HTTPS SSL Security",
                "status": "pass",
                "verification_type": "automated_html",
                "details": "Website resolves over HTTPS with a valid SSL certificate chain.",
                "current_value": metrics.get("final_url", target_url),
                "recommended_value": "HTTPS enabled",
                "impact_score": 8,
            })
        elif is_https:
            tech_points += 15
            findings_data.append({
                "category": "Technical SEO",
                "check_name": "HTTPS SSL Security",
                "status": "warning",
                "verification_type": "automated_html",
                "details": "Site responds on HTTPS, but SSL intermediate certificate chain failed verification.",
                "current_value": metrics.get("final_url", target_url),
                "recommended_value": "Install full intermediate SSL certificate chain",
                "impact_score": 8,
            })
        else:
            findings_data.append({
                "category": "Technical SEO",
                "check_name": "HTTPS SSL Security",
                "status": "fail",
                "verification_type": "automated_html",
                "details": "Site is not served over HTTPS, hurting local trust and search rankings.",
                "current_value": metrics.get("final_url", target_url),
                "recommended_value": "Enforce HTTPS with SSL certificate",
                "impact_score": 9,
            })

        if has_viewport:
            tech_points += 20
            findings_data.append({
                "category": "Technical SEO",
                "check_name": "Mobile Viewport Meta Tag",
                "status": "pass",
                "verification_type": "automated_html",
                "details": "Responsive viewport meta tag detected in HTML <head>.",
                "current_value": "Present",
                "recommended_value": "width=device-width, initial-scale=1",
                "impact_score": 7,
            })
        else:
            findings_data.append({
                "category": "Technical SEO",
                "check_name": "Mobile Viewport Meta Tag",
                "status": "fail",
                "verification_type": "automated_html",
                "details": "Missing viewport meta tag. Over 75% of local searches occur on mobile.",
                "current_value": "Missing",
                "recommended_value": "<meta name='viewport' content='width=device-width, initial-scale=1'>",
                "impact_score": 9,
            })

        if has_canonical:
            tech_points += 15
        findings_data.append({
            "category": "Technical SEO",
            "check_name": "Canonical URL Tag",
            "status": "pass" if has_canonical else "warning",
            "verification_type": "automated_html",
            "details": "Canonical tag helps prevent duplicate location-page indexing issues." if has_canonical else "No rel=canonical link tag detected on homepage.",
            "current_value": "Present" if has_canonical else "Missing",
            "recommended_value": "Self-referencing canonical URL",
            "impact_score": 5,
        })

        if has_local_schema:
            tech_points += 25
            findings_data.append({
                "category": "Technical SEO",
                "check_name": "LocalBusiness JSON-LD Schema",
                "status": "pass",
                "verification_type": "automated_html",
                "details": "Structured LocalBusiness JSON-LD markup detected.",
                "current_value": "Detected",
                "recommended_value": "LocalBusiness / Category-specific JSON-LD with NAP & GeoCoordinates",
                "impact_score": 9,
            })
        else:
            findings_data.append({
                "category": "Technical SEO",
                "check_name": "LocalBusiness JSON-LD Schema",
                "status": "fail",
                "verification_type": "automated_html",
                "details": "No LocalBusiness schema markup found. Search engines rely on schema for local entity verification.",
                "current_value": "Not detected",
                "recommended_value": "Add JSON-LD LocalBusiness schema with address, phone, openingHours, and geo coordinates.",
                "impact_score": 9,
            })

        if total_imgs == 0 or missing_alt == 0:
            tech_points += 15
            alt_status = "pass"
        elif missing_alt <= 3:
            tech_points += 8
            alt_status = "warning"
        else:
            alt_status = "fail"
        findings_data.append({
            "category": "Technical SEO",
            "check_name": "Image Alt Attributes",
            "status": alt_status,
            "verification_type": "automated_html",
            "details": f"{missing_alt} of {total_imgs} images are missing descriptive alt attributes.",
            "current_value": f"{missing_alt} missing alt tags",
            "recommended_value": "Descriptive alt text including service & locality where natural",
            "impact_score": 6,
        })

        technical_score = min(100.0, float(tech_points))

        # 2. Local Keyword & Meta checks
        kw_points = 0
        title_has_city = city_lower in title.lower() if city_lower else False
        title_has_area = any(a in title.lower() for a in areas_lower)
        title_has_kw = any(k in title.lower() for k in keywords_lower)

        if 30 <= title_len <= 65 and (title_has_city or title_has_area):
            kw_points += 35
            title_status = "pass"
            title_detail = "Homepage title is well-sized and includes target location signals."
        elif title_len > 0:
            kw_points += 15 if (title_has_city or title_has_kw) else 8
            title_status = "warning"
            title_detail = "Homepage title should combine primary service + city/neighbourhood within 50–60 characters."
        else:
            title_status = "fail"
            title_detail = "Homepage <title> tag is missing."

        findings_data.append({
            "category": "Local Keyword Optimisation",
            "check_name": "Homepage Title Tag & Local Intent",
            "status": title_status,
            "verification_type": "automated_html",
            "details": title_detail,
            "current_value": title or "Missing",
            "recommended_value": f"{business.category} in {business.city} | {business.name}",
            "impact_score": 10,
        })

        meta_has_local = city_lower in meta_desc.lower() or any(a in meta_desc.lower() for a in areas_lower)
        if 110 <= meta_len <= 165 and meta_has_local:
            kw_points += 30
            meta_status = "pass"
        elif meta_len > 0:
            kw_points += 14
            meta_status = "warning"
        else:
            meta_status = "fail"

        findings_data.append({
            "category": "Local Keyword Optimisation",
            "check_name": "Meta Description Local Relevance",
            "status": meta_status,
            "verification_type": "automated_html",
            "details": "Meta description includes local area terms and optimal length." if meta_status == "pass" else "Meta description is missing, too short/long, or lacks neighbourhood keywords.",
            "current_value": meta_desc[:140] or "Missing",
            "recommended_value": f"Trusted {business.category} serving {business.city} and {', '.join(business.target_service_areas[:2]) or 'nearby areas'}. Book today.",
            "impact_score": 8,
        })

        if h1_count == 1 and (city_lower in h1_text or any(k in h1_text for k in keywords_lower)):
            kw_points += 20
            h1_status = "pass"
        elif h1_count >= 1:
            kw_points += 10
            h1_status = "warning"
        else:
            h1_status = "fail"
        findings_data.append({
            "category": "Local Keyword Optimisation",
            "check_name": "H1 Heading Structure",
            "status": h1_status,
            "verification_type": "automated_html",
            "details": f"Found {h1_count} H1 tag(s). Best practice is one clear H1 with primary service and locality.",
            "current_value": ", ".join(metrics.get("h1_texts", [])) or "No H1 found",
            "recommended_value": f"Top-Rated {business.category} in {business.city}",
            "impact_score": 8,
        })

        area_mentions = sum(1 for a in areas_lower if a in body_sample)
        if area_mentions >= 2 or (city_lower and city_lower in body_sample):
            kw_points += 15
            area_status = "pass" if area_mentions >= 2 else "warning"
        else:
            area_status = "fail"
        findings_data.append({
            "category": "Local Keyword Optimisation",
            "check_name": "Neighbourhood & Service Area Mentions",
            "status": area_status,
            "verification_type": "automated_html",
            "details": f"Detected {area_mentions} of {len(areas_lower)} target service areas in visible homepage copy.",
            "current_value": f"{area_mentions} target localities mentioned",
            "recommended_value": "Create dedicated sections or landing pages for each target neighbourhood.",
            "impact_score": 9,
        })
        local_keyword_score = min(100.0, float(kw_points))

        # 3. Content & Internal Linking
        content_points = 0
        if word_count >= 600:
            content_points += 55
            wc_status = "pass"
        elif word_count >= 250:
            content_points += 35
            wc_status = "warning"
        else:
            content_points += 15
            wc_status = "fail"
        findings_data.append({
            "category": "Content Optimisation",
            "check_name": "Homepage Content Depth",
            "status": wc_status,
            "verification_type": "automated_html",
            "details": f"Extracted {word_count} words on page. Local service pages perform strongest at 600+ words.",
            "current_value": f"{word_count} words",
            "recommended_value": "600–1,000 words covering services, locality landmarks, and FAQs",
            "impact_score": 7,
        })

        if internal_links >= 8:
            content_points += 45
            il_status = "pass"
        elif internal_links >= 3:
            content_points += 25
            il_status = "warning"
        else:
            content_points += 10
            il_status = "fail"
        findings_data.append({
            "category": "Content Optimisation",
            "check_name": "Internal Linking Architecture",
            "status": il_status,
            "verification_type": "automated_html",
            "details": f"Found {internal_links} internal links to service/location pages.",
            "current_value": f"{internal_links} internal links",
            "recommended_value": "Link to key service pages and neighbourhood landing pages",
            "impact_score": 6,
        })
        content_score = min(100.0, float(content_points))

        # NAP citation on page
        nap_hits = 0
        if business.name.lower() in body_sample:
            nap_hits += 1
        if city_lower and city_lower in body_sample:
            nap_hits += 1
        if phone_digits and phone_digits[-6:] in "".join(ch for ch in body_sample if ch.isdigit()):
            nap_hits += 1
        citation_score = round((nap_hits / 3.0) * 100.0, 1)
        findings_data.append({
            "category": "Citation Consistency",
            "check_name": "On-Page NAP (Name, Address, Phone) Presence",
            "status": "pass" if nap_hits == 3 else ("warning" if nap_hits >= 1 else "fail"),
            "verification_type": "automated_html",
            "details": f"Matched {nap_hits}/3 NAP elements in homepage text.",
            "current_value": f"{nap_hits}/3 matched",
            "recommended_value": "Display consistent Name, Full Address, and Click-to-Call Phone in footer & header",
            "impact_score": 8,
        })
    else:
        # Honest fallback evaluation when URL wasn't provided or couldn't be fetched
        reason = "No website URL submitted" if fetch_status == "manual_input" else f"Live URL fetch unavailable ({metrics.get('error', metrics.get('status_code', 'network blocked'))})"
        findings_data.append({
            "category": "Technical SEO",
            "check_name": "Live HTML Crawl Status",
            "status": "manual_verification",
            "verification_type": "manual",
            "details": f"{reason}. Baseline profile & heuristic audit generated; submit an accessible public URL for live HTML inspection.",
            "current_value": target_url or "No URL provided",
            "recommended_value": "Publicly accessible HTTPS website URL",
            "impact_score": 8,
        })
        has_url = bool(target_url and target_url.strip())
        is_https_str = (target_url or "").strip().startswith("https://")
        technical_score = 58.0 if is_https_str else (44.0 if has_url else 25.0)
        local_keyword_score = 62.0 if (business.primary_keywords and business.target_service_areas) else 38.0
        content_score = 54.0 if has_url else 30.0
        citation_score = 72.0 if (business.address and business.phone) else 40.0

        findings_data.extend([
            {
                "category": "Local Keyword Optimisation",
                "check_name": "Title Tag & Meta Description Local Targeting",
                "status": "warning",
                "verification_type": "manual",
                "details": "Verify homepage <title> and meta description contain primary service and neighbourhood names.",
                "current_value": "Pending live HTML verification",
                "recommended_value": f"{business.category} in {business.city} | {business.name}",
                "impact_score": 9,
            },
            {
                "category": "Technical SEO",
                "check_name": "LocalBusiness Schema Markup",
                "status": "warning",
                "verification_type": "manual",
                "details": "Ensure JSON-LD LocalBusiness schema includes GeoCoordinates, openingHours, and sameAs links.",
                "current_value": "Unverified",
                "recommended_value": "Valid JSON-LD LocalBusiness schema",
                "impact_score": 8,
            },
            {
                "category": "Citation Consistency",
                "check_name": "NAP Completeness Check",
                "status": "pass" if (business.address and business.phone) else "fail",
                "verification_type": "manual",
                "details": "Business Name, Address, and Phone must match identically across website and directories.",
                "current_value": f"{business.address or 'Missing address'} | {business.phone or 'Missing phone'}",
                "recommended_value": "Complete standardized NAP on website footer & directories",
                "impact_score": 8,
            },
        ])

    # Checks explicitly requiring live browser / external tools (honest distinction per prompt)
    findings_data.extend([
        {
            "category": "Technical SEO",
            "check_name": "Core Web Vitals & Mobile Layout Rendering",
            "status": "manual_verification",
            "verification_type": "browser_required",
            "details": "LCP, INP, CLS, and mobile tap-target spacing require a headless browser / Lighthouse run rather than static HTML parsing.",
            "current_value": "Requires Lighthouse / Live Browser",
            "recommended_value": "LCP < 2.5s, CLS < 0.1, mobile-friendly tap targets",
            "impact_score": 7,
        },
        {
            "category": "Citation Consistency",
            "check_name": "External Directory & Map Pack Citations",
            "status": "manual_verification",
            "verification_type": "external_service",
            "details": "Cross-checking Apple Maps, Bing Places, Justdial, Sulekha, and industry directories requires external directory APIs or manual audit.",
            "current_value": "Manual / External API verification",
            "recommended_value": "100% matching NAP across top 15 local directories",
            "impact_score": 6,
        },
    ])

    # 4. GBP Completeness Score
    checklist = business.gbp_checklist or {}
    checklist_keys = [
        "verified_listing",
        "primary_category_set",
        "hours_updated",
        "description_optimised",
        "services_listed",
        "photos_uploaded",
        "qa_seeded",
        "weekly_posts",
    ]
    completed_checks = sum(1 for k in checklist_keys if checklist.get(k))
    gbp_base = (completed_checks / len(checklist_keys)) * 70.0
    if business.gbp_description and len(business.gbp_description) >= 120:
        gbp_base += 15.0
    if business.gbp_photos_count >= 10:
        gbp_base += 15.0
    elif business.gbp_photos_count >= 3:
        gbp_base += 8.0
    gbp_score = round(min(100.0, max(20.0, gbp_base)), 1)

    findings_data.append({
        "category": "Google Business Profile",
        "check_name": "Google Business Profile Completeness",
        "status": "pass" if gbp_score >= 75 else ("warning" if gbp_score >= 50 else "fail"),
        "verification_type": "manual",
        "details": f"{completed_checks}/{len(checklist_keys)} GBP checklist items completed; {business.gbp_photos_count} photos logged.",
        "current_value": f"{gbp_score}% complete",
        "recommended_value": "Complete all 8 GBP profile signals & upload 10+ geo-relevant photos",
        "impact_score": 9,
    })

    # 5. Reviews & Reputation Score
    rev_count = business.review_count or 0
    avg_rating = business.average_rating or 0.0
    rating_component = (min(avg_rating, 5.0) / 5.0) * 55.0
    volume_component = min(45.0, (rev_count / 80.0) * 45.0)
    reviews_score = round(min(100.0, max(15.0, rating_component + volume_component)), 1)

    findings_data.append({
        "category": "Reviews & Reputation",
        "check_name": "Review Volume & Average Star Rating",
        "status": "pass" if (rev_count >= 40 and avg_rating >= 4.3) else ("warning" if rev_count >= 15 else "fail"),
        "verification_type": "manual",
        "details": f"{rev_count} reviews with {avg_rating:.1f}★ average rating.",
        "current_value": f"{rev_count} reviews ({avg_rating:.1f}★)",
        "recommended_value": "50+ local reviews with 4.5+★ and 100% owner responses",
        "impact_score": 8,
    })

    # 6. Local Competition Score
    competitors = business.competitors or []
    if competitors:
        avg_comp_score = sum(c.seo_score for c in competitors) / len(competitors)
        prelim_self = (technical_score + local_keyword_score + gbp_score) / 3.0
        comp_score = round(min(100.0, max(25.0, 60.0 + (prelim_self - avg_comp_score) * 0.8)), 1)
    else:
        comp_score = 62.0

    # Weighted Overall SEO Score (configurable weights)
    weights = normalize_weights(business.scoring_weights)
    overall_score = round(
        (technical_score * weights["technical_seo"] / 100.0)
        + (local_keyword_score * weights["local_keyword_optimisation"] / 100.0)
        + (gbp_score * weights["business_profile_optimisation"] / 100.0)
        + (content_score * weights["content_optimisation"] / 100.0)
        + (reviews_score * weights["reviews_and_reputation"] / 100.0)
        + (citation_score * weights["citation_consistency"] / 100.0)
        + (comp_score * weights["local_competition"] / 100.0),
        1,
    )

    website_seo_score = round((technical_score * 0.4 + local_keyword_score * 0.35 + content_score * 0.25), 1)

    audit = SEOAudit(
        business_id=business.id,
        audited_url=target_url or "",
        fetch_status=fetch_status,
        overall_score=overall_score,
        technical_score=round(technical_score, 1),
        local_keyword_score=round(local_keyword_score, 1),
        gbp_score=round(gbp_score, 1),
        content_score=round(content_score, 1),
        reviews_score=round(reviews_score, 1),
        citation_score=round(citation_score, 1),
        competition_score=round(comp_score, 1),
        weights_used=weights,
        raw_metrics=metrics,
        summary=(
            f"Overall Hyperlocal SEO Score: {overall_score}/100 "
            f"({'Live HTML inspected' if fetch_status == 'live_html' else 'Heuristic & profile audit'}). "
            f"Website SEO {website_seo_score}/100, GBP Health {gbp_score}/100."
        ),
    )
    db.add(audit)
    db.flush()

    for item in findings_data:
        db.add(AuditFinding(audit_id=audit.id, **item))

    business.overall_seo_score = overall_score
    business.website_seo_score = website_seo_score
    business.gbp_health_score = gbp_score
    if override_url is not None:
        business.website_url = override_url

    db.commit()
    db.refresh(audit)
    return audit
