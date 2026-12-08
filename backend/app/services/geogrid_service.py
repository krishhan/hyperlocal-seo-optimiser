import hashlib
import math
from abc import ABC, abstractmethod
from typing import List, Optional, Tuple
import httpx
from sqlalchemy.orm import Session

from app.models.models import Business, GeoGridPoint, RankingHistory


CITY_COORDINATES_FALLBACK = {
    "bengaluru": (12.9716, 77.5946),
    "bangalore": (12.9716, 77.5946),
    "new delhi": (28.6139, 77.2090),
    "delhi": (28.6139, 77.2090),
    "mumbai": (19.0760, 72.8777),
    "greater noida": (28.4744, 77.5040),
    "noida": (28.5355, 77.3910),
    "gurgaon": (28.4595, 77.0266),
    "gurugram": (28.4595, 77.0266),
    "hyderabad": (17.3850, 78.4867),
    "chennai": (13.0827, 80.2707),
    "pune": (18.5204, 73.8567),
    "kolkata": (22.5726, 88.3639),
    "jaipur": (26.9124, 75.7873),
    "ahmedabad": (23.0225, 72.5714),
    "chandigarh": (30.7333, 76.7794),
    "lucknow": (26.8467, 80.9462),
    "indore": (22.7196, 75.8577),
    "kochi": (9.9312, 76.2673),
    "london": (51.5074, -0.1278),
    "new york": (40.7128, -74.0060),
    "san francisco": (37.7749, -122.4194),
}


def geocode_location(city: str, address: str = "", state: str = "") -> Optional[Tuple[float, float]]:
    """Best-effort OpenStreetMap Nominatim geocoding with known-city sanity guard."""
    city_clean = (city or "").strip()
    city_key = city_clean.lower()
    fallback_coords = CITY_COORDINATES_FALLBACK.get(city_key)
    if not fallback_coords:
        for known, coords in CITY_COORDINATES_FALLBACK.items():
            if known in city_key or known in (address or "").lower():
                fallback_coords = coords
                break

    queries = []
    if address and address.strip() and city_clean:
        queries.append(f"{address.strip()}, {city_clean}")
    if city_clean:
        queries.append(f"{city_clean}, {state.strip()}" if state and state.strip() else city_clean)
        if state and state.strip():
            queries.append(city_clean)

    headers = {"User-Agent": "HyperlocalSEOOptimiser/1.0 (+https://www.hyperlocaloptimiser.website)"}
    for query in queries:
        try:
            resp = httpx.get(
                "https://nominatim.openstreetmap.org/search",
                params={"q": query, "format": "json", "limit": 1},
                headers=headers,
                timeout=4.5,
            )
            if resp.status_code == 200:
                results = resp.json()
                if results:
                    lat = round(float(results[0]["lat"]), 6)
                    lng = round(float(results[0]["lon"]), 6)
                    # Reject bogus far-away village matches (e.g. stale state causing wrong region)
                    if fallback_coords and haversine_km(lat, lng, fallback_coords[0], fallback_coords[1]) > 80.0:
                        continue
                    return lat, lng
        except Exception:
            continue

    return fallback_coords


class RankProvider(ABC):
    """Modular rank provider interface allowing drop-in swap to live SERP APIs."""

    provider_name: str = "abstract"

    @abstractmethod
    def fetch_point_rank(
        self,
        business: Business,
        keyword: str,
        lat: float,
        lng: float,
        distance_km: float,
        grid_row: int,
        grid_col: int,
    ) -> Tuple[int, str]:
        """Return (rank_position, top_competitor_name)."""


class SimulatedLocalRankProvider(RankProvider):
    """
    Deterministic, distance-aware simulated local rank provider for demo/development.
    Always tagged as simulated_demo so simulated positions are never misrepresented as live Google data.
    """

    provider_name = "simulated_demo"

    def fetch_point_rank(
        self,
        business: Business,
        keyword: str,
        lat: float,
        lng: float,
        distance_km: float,
        grid_row: int,
        grid_col: int,
    ) -> Tuple[int, str]:
        seed_str = f"{business.id}:{keyword.lower().strip()}:{grid_row}:{grid_col}:{round(lat, 3)}:{round(lng, 3)}"
        digest = hashlib.sha256(seed_str.encode("utf-8")).hexdigest()
        noise = (int(digest[:4], 16) % 9) - 4  # -4 to +4

        # Higher SEO score improves baseline proximity ranking
        seo_bonus = max(-3, min(4, int((business.overall_seo_score - 65.0) / 8.0)))
        kw_match = any(k.lower() in keyword.lower() for k in (business.primary_keywords or []))
        match_bonus = -1 if kw_match else 2

        base_rank = 1 + int(distance_km * 2.6) - seo_bonus + match_bonus + noise
        rank = max(1, min(25, base_rank))

        competitors = [c.name for c in (business.competitors or [])]
        if not competitors:
            competitors = [
                f"Apex {business.category} Hub",
                f"MetroCare {business.category}",
                f"Prime {business.city} {business.category}",
            ]
        comp_idx = int(digest[4:8], 16) % len(competitors)
        top_comp = competitors[comp_idx] if rank > 1 else business.name
        return rank, top_comp


def classify_rank_tier(rank: int) -> str:
    if rank <= 3:
        return "green"
    if rank <= 10:
        return "yellow"
    if rank <= 20:
        return "orange"
    return "red"


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    )
    return 2 * r * math.asin(math.sqrt(a))


def assign_locality_label(
    row: int,
    col: int,
    grid_size: int,
    service_areas: List[str],
    city: str,
) -> str:
    center = grid_size // 2
    if row == center and col == center:
        return f"Business HQ ({service_areas[0]})" if service_areas else f"Business HQ ({city})"

    if service_areas:
        idx = (row * grid_size + col) % len(service_areas)
        area = service_areas[idx]
        ns = "North" if row < center else ("South" if row > center else "Central")
        ew = "West" if col < center else ("East" if col > center else "")
        sector = f"{ns} {ew}".strip()
        return f"{area} ({sector})"

    ns = "North" if row < center else ("South" if row > center else "Central")
    ew = "West" if col < center else ("East" if col > center else "")
    return f"{city} {ns} {ew}".strip()


def run_geogrid_scan(
    db: Session,
    business: Business,
    keyword: str,
    radius_km: float = 5.0,
    grid_size: int = 5,
    center_lat: float | None = None,
    center_lng: float | None = None,
    provider: RankProvider | None = None,
) -> RankingHistory:
    rank_provider = provider or SimulatedLocalRankProvider()
    if center_lat is not None and center_lng is not None:
        c_lat, c_lng = center_lat, center_lng
    else:
        # If business still holds default Greater Noida coordinates despite being in another city, geocode it
        is_default_noida = (
            abs((business.latitude or 0) - 28.4744) < 0.02
            and abs((business.longitude or 0) - 77.5040) < 0.02
        )
        if is_default_noida and "noida" not in (business.city or "").lower():
            coords = geocode_location(business.city, business.address, business.state)
            if coords:
                business.latitude, business.longitude = coords
        c_lat = business.latitude or 28.4744
        c_lng = business.longitude or 77.5040

    # Approximate degree deltas per km
    lat_deg_per_km = 1.0 / 111.32
    lng_deg_per_km = 1.0 / (111.32 * max(0.2, math.cos(math.radians(c_lat))))

    half = (grid_size - 1) / 2.0
    step_km = (radius_km * 2.0) / max(1, grid_size - 1)

    points_payload = []
    ranks = []

    for r in range(grid_size):
        for c in range(grid_size):
            dy_km = (half - r) * step_km
            dx_km = (c - half) * step_km
            pt_lat = round(c_lat + dy_km * lat_deg_per_km, 6)
            pt_lng = round(c_lng + dx_km * lng_deg_per_km, 6)
            dist = haversine_km(c_lat, c_lng, pt_lat, pt_lng)

            rank_pos, top_comp = rank_provider.fetch_point_rank(
                business=business,
                keyword=keyword,
                lat=pt_lat,
                lng=pt_lng,
                distance_km=dist,
                grid_row=r,
                grid_col=c,
            )
            tier = classify_rank_tier(rank_pos)
            locality_label = assign_locality_label(
                r, c, grid_size, business.target_service_areas or [], business.city
            )

            ranks.append(rank_pos)
            points_payload.append({
                "grid_row": r,
                "grid_col": c,
                "latitude": pt_lat,
                "longitude": pt_lng,
                "locality_label": locality_label,
                "keyword": keyword,
                "rank_position": rank_pos,
                "rank_tier": tier,
                "top_competitor": top_comp,
                "is_simulated": rank_provider.provider_name == "simulated_demo",
            })

    total_pts = len(points_payload)
    avg_rank = round(sum(ranks) / max(1, total_pts), 2)
    best_pt = min(points_payload, key=lambda p: p["rank_position"])
    worst_pt = max(points_payload, key=lambda p: p["rank_position"])

    top3_count = sum(1 for p in points_payload if p["rank_position"] <= 3)
    top10_count = sum(1 for p in points_payload if 4 <= p["rank_position"] <= 10)
    rank_11_20_count = sum(1 for p in points_payload if 11 <= p["rank_position"] <= 20)
    not_found_count = sum(1 for p in points_payload if p["rank_position"] > 20)

    # Weighted Share of Local Voice visibility %
    visibility_pts = sum(max(0.0, (21 - min(21, p["rank_position"])) / 20.0) for p in points_payload)
    visibility_pct = round((visibility_pts / max(1, total_pts)) * 100.0, 1)

    run = RankingHistory(
        business_id=business.id,
        keyword=keyword,
        center_lat=c_lat,
        center_lng=c_lng,
        radius_km=radius_km,
        grid_size=grid_size,
        average_rank=avg_rank,
        best_rank=best_pt["rank_position"],
        best_location=best_pt["locality_label"],
        worst_rank=worst_pt["rank_position"],
        worst_location=worst_pt["locality_label"],
        visibility_percentage=visibility_pct,
        top3_count=top3_count,
        top10_count=top10_count,
        rank_11_20_count=rank_11_20_count,
        not_found_count=not_found_count,
        data_source=rank_provider.provider_name,
    )
    db.add(run)
    db.flush()

    for pt in points_payload:
        db.add(
            GeoGridPoint(
                business_id=business.id,
                ranking_history_id=run.id,
                **pt,
            )
        )

    db.commit()
    db.refresh(run)
    return run
