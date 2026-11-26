import hashlib
from typing import Any, Dict, List
from sqlalchemy.orm import Session

from app.models.models import Business, Keyword, KeywordCluster
from app.services.llm_client import generate_llm_json


INTENT_WEIGHTS = {
    "Transactional": 95.0,
    "Commercial": 86.0,
    "Local Navigation": 90.0,
    "Informational": 62.0,
}

MODIFIER_PATTERNS = [
    ("best {seed} in {loc}", "Commercial", 1.15),
    ("{seed} near {loc}", "Local Navigation", 1.25),
    ("top {seed} {loc}", "Commercial", 1.0),
    ("affordable {seed} in {loc}", "Transactional", 0.9),
    ("{seed} open now {loc}", "Local Navigation", 0.85),
    ("book {seed} in {loc}", "Transactional", 0.75),
    ("{category} in {loc}", "Local Navigation", 1.3),
    ("trusted {category} near {loc}", "Commercial", 0.85),
    ("emergency {category} {loc}", "Transactional", 0.7),
    ("{seed} prices in {loc}", "Commercial", 0.8),
    ("how to choose {category} in {loc}", "Informational", 0.6),
]


def score_keyword_opportunity(
    location_relevance: float,
    intent: str,
    difficulty: float,
    competition_level: str,
) -> float:
    intent_score = INTENT_WEIGHTS.get(intent, 75.0)
    comp_bonus = {"Low": 92.0, "Medium": 68.0, "High": 40.0}.get(competition_level, 65.0)
    ease_score = max(10.0, 100.0 - difficulty)
    opportunity = (
        location_relevance * 0.35
        + intent_score * 0.25
        + ease_score * 0.25
        + comp_bonus * 0.15
    )
    return round(min(99.0, max(15.0, opportunity)), 1)


def _deterministic_metrics(keyword_text: str, locality: str, city: str, intent: str, vol_mult: float) -> Dict[str, Any]:
    digest = hashlib.md5(keyword_text.lower().encode("utf-8")).hexdigest()
    base_vol = 60 + (int(digest[:3], 16) % 540)
    est_volume = max(20, int(round(base_vol * vol_mult / 10.0) * 10))
    kd = round(14.0 + (int(digest[3:6], 16) % 58), 1)
    if kd < 32:
        comp = "Low"
    elif kd < 54:
        comp = "Medium"
    else:
        comp = "High"

    is_neighbourhood = locality.lower() != city.lower()
    relevance = 94.0 if is_neighbourhood else 82.0
    opp = score_keyword_opportunity(relevance, intent, kd, comp)

    rationale = (
        f"Targets hyperlocal '{locality}' intent ({intent}). "
        f"Simulated competition is {comp.lower()} (KD {kd}), yielding a {opp}/100 Opportunity Score "
        f"for immediate neighbourhood visibility gains."
    )
    return {
        "estimated_volume": est_volume,
        "keyword_difficulty": kd,
        "competition_level": comp,
        "relevance_score": relevance,
        "opportunity_score": opp,
        "rationale": rationale,
    }


def generate_hyperlocal_keywords(
    db: Session,
    business: Business,
    category: str,
    city: str,
    neighbourhoods: List[str],
    seed_keywords: List[str],
    use_ai: bool = True,
) -> Dict[str, Any]:
    locs = [n.strip() for n in neighbourhoods if n and n.strip()]
    if not locs:
        locs = list(business.target_service_areas or []) or [city]
    if city not in locs:
        locs.append(city)

    seeds = [s.strip() for s in seed_keywords if s and s.strip()]
    if not seeds:
        seeds = list(business.primary_keywords or []) or [category]

    candidates: Dict[str, Dict[str, Any]] = {}

    for loc in locs[:6]:
        for seed in seeds[:4]:
            for pattern, intent, mult in MODIFIER_PATTERNS[:8]:
                kw_text = pattern.format(seed=seed.lower(), category=category.lower(), loc=loc)
                if kw_text in candidates:
                    continue
                metrics = _deterministic_metrics(kw_text, loc, city, intent, mult)
                candidates[kw_text] = {
                    "keyword": kw_text,
                    "target_locality": loc,
                    "search_intent": intent,
                    **metrics,
                }

    # Optional AI enrichment when API key is present
    if use_ai:
        ai_res = generate_llm_json(
            "You are a hyperlocal SEO strategist. Return JSON with key 'keywords': list of objects with "
            "keyword, target_locality, search_intent (Transactional|Commercial|Local Navigation|Informational), rationale.",
            f"Generate 6 additional high-converting hyperlocal keywords for a {category} in {city} targeting {', '.join(locs[:5])} and seeds {', '.join(seeds[:4])}.",
        )
        if ai_res and isinstance(ai_res.get("keywords"), list):
            for item in ai_res["keywords"][:8]:
                kw_text = str(item.get("keyword", "")).strip()
                loc = str(item.get("target_locality", locs[0])).strip() or locs[0]
                intent = str(item.get("search_intent", "Commercial")).strip()
                if intent not in INTENT_WEIGHTS:
                    intent = "Commercial"
                if kw_text and kw_text.lower() not in candidates:
                    metrics = _deterministic_metrics(kw_text, loc, city, intent, 1.05)
                    if item.get("rationale"):
                        metrics["rationale"] = str(item["rationale"])
                    candidates[kw_text.lower()] = {
                        "keyword": kw_text,
                        "target_locality": loc,
                        "search_intent": intent,
                        **metrics,
                    }

    # Group into clusters by locality + primary intent
    existing_kws = {
        k.keyword.lower(): k
        for k in db.query(Keyword).filter(Keyword.business_id == business.id).all()
    }

    clusters_map: Dict[str, KeywordCluster] = {}
    saved_keywords: List[Keyword] = []

    sorted_items = sorted(candidates.values(), key=lambda x: x["opportunity_score"], reverse=True)[:36]

    for item in sorted_items:
        loc = item["target_locality"]
        intent = item["search_intent"]
        cluster_key = f"{loc} — {intent}"
        if cluster_key not in clusters_map:
            cluster = KeywordCluster(
                business_id=business.id,
                name=cluster_key,
                intent=intent,
                target_locality=loc,
                avg_opportunity_score=item["opportunity_score"],
                keyword_count=0,
                description=f"Hyperlocal {intent.lower()} search queries targeting {loc}.",
            )
            db.add(cluster)
            db.flush()
            clusters_map[cluster_key] = cluster

        cluster = clusters_map[cluster_key]
        kw_lower = item["keyword"].lower()
        if kw_lower in existing_kws:
            kw_obj = existing_kws[kw_lower]
            kw_obj.cluster_id = cluster.id
            kw_obj.opportunity_score = item["opportunity_score"]
            kw_obj.rationale = item["rationale"]
        else:
            rank_digest = int(hashlib.md5(kw_lower.encode("utf-8")).hexdigest()[:2], 16)
            kw_obj = Keyword(
                business_id=business.id,
                cluster_id=cluster.id,
                keyword=item["keyword"],
                target_locality=loc,
                search_intent=intent,
                estimated_volume=item["estimated_volume"],
                keyword_difficulty=item["keyword_difficulty"],
                competition_level=item["competition_level"],
                relevance_score=item["relevance_score"],
                opportunity_score=item["opportunity_score"],
                rationale=item["rationale"],
                is_simulated=True,
                is_tracked=True,
                current_rank=1 + (rank_digest % 18),
            )
            db.add(kw_obj)
            existing_kws[kw_lower] = kw_obj

        saved_keywords.append(kw_obj)

    db.flush()
    for c_key, cluster in clusters_map.items():
        c_kws = [k for k in saved_keywords if k.cluster_id == cluster.id]
        cluster.keyword_count = len(c_kws)
        if c_kws:
            cluster.avg_opportunity_score = round(sum(k.opportunity_score for k in c_kws) / len(c_kws), 1)

    db.commit()
    return {
        "keywords": saved_keywords,
        "clusters": list(clusters_map.values()),
    }
