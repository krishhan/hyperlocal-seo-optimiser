from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field


# --- Auth & User ---
class UserSignup(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=120)
    company_name: str = ""
    password: str = Field(..., min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    token: str
    new_password: str = Field(..., min_length=6, max_length=128)


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=120)
    company_name: Optional[str] = None


class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    company_name: str
    role: str
    is_demo: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- Business & Locations ---
class ScoringWeights(BaseModel):
    technical_seo: float = Field(20, ge=0, le=100)
    local_keyword_optimisation: float = Field(20, ge=0, le=100)
    business_profile_optimisation: float = Field(20, ge=0, le=100)
    content_optimisation: float = Field(15, ge=0, le=100)
    reviews_and_reputation: float = Field(10, ge=0, le=100)
    citation_consistency: float = Field(10, ge=0, le=100)
    local_competition: float = Field(5, ge=0, le=100)


class BusinessLocationCreate(BaseModel):
    name: str
    locality: str
    city: str
    latitude: float
    longitude: float
    is_primary: bool = False
    nap_consistent: bool = True


class BusinessLocationOut(BusinessLocationCreate):
    id: int
    business_id: int
    created_at: datetime

    model_config = {"from_attributes": True}


class BusinessCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    website_url: str = ""
    category: str = Field(..., min_length=2, max_length=120)
    address: str = ""
    city: str = Field(..., min_length=2, max_length=120)
    state: str = ""
    postal_code: str = ""
    phone: str = ""
    latitude: float = 28.4744
    longitude: float = 77.5040
    target_service_areas: List[str] = Field(default_factory=list)
    primary_keywords: List[str] = Field(default_factory=list)


class BusinessUpdate(BaseModel):
    name: Optional[str] = None
    website_url: Optional[str] = None
    category: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    phone: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    target_service_areas: Optional[List[str]] = None
    primary_keywords: Optional[List[str]] = None
    scoring_weights: Optional[ScoringWeights] = None
    gbp_description: Optional[str] = None
    gbp_primary_category: Optional[str] = None
    gbp_secondary_categories: Optional[List[str]] = None
    gbp_services: Optional[List[str]] = None
    gbp_checklist: Optional[Dict[str, bool]] = None
    gbp_photos_count: Optional[int] = None
    review_count: Optional[int] = None
    average_rating: Optional[float] = None


class BusinessOut(BaseModel):
    id: int
    owner_id: int
    name: str
    website_url: str
    category: str
    address: str
    city: str
    state: str
    postal_code: str
    phone: str
    latitude: float
    longitude: float
    target_service_areas: List[str]
    primary_keywords: List[str]
    scoring_weights: Dict[str, Any]
    gbp_description: str
    gbp_primary_category: str
    gbp_secondary_categories: List[str]
    gbp_services: List[str]
    gbp_checklist: Dict[str, bool]
    gbp_photos_count: int
    review_count: int
    average_rating: float
    overall_seo_score: float
    website_seo_score: float
    gbp_health_score: float
    is_demo_data: bool
    created_at: datetime
    updated_at: datetime
    locations: List[BusinessLocationOut] = Field(default_factory=list)

    model_config = {"from_attributes": True}


# --- SEO Audit ---
class AuditRunRequest(BaseModel):
    business_id: Optional[int] = None
    name: Optional[str] = None
    website_url: Optional[str] = None
    category: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    phone: Optional[str] = None
    target_service_areas: Optional[List[str]] = None
    primary_keywords: Optional[List[str]] = None


class AuditFindingOut(BaseModel):
    id: int
    category: str
    check_name: str
    status: str
    verification_type: str
    details: str
    current_value: str
    recommended_value: str
    impact_score: int

    model_config = {"from_attributes": True}


class SEOAuditOut(BaseModel):
    id: int
    business_id: int
    audited_url: str
    fetch_status: str
    overall_score: float
    technical_score: float
    local_keyword_score: float
    gbp_score: float
    content_score: float
    reviews_score: float
    citation_score: float
    competition_score: float
    weights_used: Dict[str, Any]
    raw_metrics: Dict[str, Any]
    summary: str
    created_at: datetime
    findings: List[AuditFindingOut] = Field(default_factory=list)

    model_config = {"from_attributes": True}


# --- Geo-Grid Rank Tracking (USP 1) ---
class GeoGridRunRequest(BaseModel):
    keyword: str = Field(..., min_length=2, max_length=255)
    radius_km: float = Field(5.0, ge=1.0, le=25.0)
    grid_size: int = Field(5, ge=3, le=7)
    center_lat: Optional[float] = None
    center_lng: Optional[float] = None
    location_name: Optional[str] = None


class GeoGridPointOut(BaseModel):
    id: int
    grid_row: int
    grid_col: int
    latitude: float
    longitude: float
    locality_label: str
    keyword: str
    rank_position: int
    rank_tier: str
    top_competitor: str
    is_simulated: bool

    model_config = {"from_attributes": True}


class RankingHistoryOut(BaseModel):
    id: int
    business_id: int
    keyword: str
    center_lat: float
    center_lng: float
    radius_km: float
    grid_size: int
    average_rank: float
    best_rank: int
    best_location: str
    worst_rank: int
    worst_location: str
    visibility_percentage: float
    top3_count: int
    top10_count: int
    rank_11_20_count: int
    not_found_count: int
    data_source: str
    recorded_at: datetime
    points: List[GeoGridPointOut] = Field(default_factory=list)

    model_config = {"from_attributes": True}


# --- Keyword Intelligence (USP 3) ---
class KeywordGenerateRequest(BaseModel):
    category: str = Field(..., min_length=2)
    city: str = Field(..., min_length=2)
    neighbourhoods: List[str] = Field(default_factory=list)
    seed_keywords: List[str] = Field(default_factory=list)
    use_ai: bool = True


class KeywordOut(BaseModel):
    id: int
    business_id: int
    cluster_id: Optional[int] = None
    keyword: str
    target_locality: str
    search_intent: str
    estimated_volume: int
    keyword_difficulty: float
    competition_level: str
    relevance_score: float
    opportunity_score: float
    rationale: str
    is_simulated: bool
    is_tracked: bool
    current_rank: Optional[int] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class KeywordClusterOut(BaseModel):
    id: int
    business_id: int
    name: str
    intent: str
    target_locality: str
    avg_opportunity_score: float
    keyword_count: int
    description: str
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Recommendations & Action Planner (USP 2) ---
class RecommendationOut(BaseModel):
    id: int
    business_id: int
    audit_id: Optional[int] = None
    category: str
    issue: str
    why_it_matters: str
    suggested_solution: str
    expected_impact: str
    priority: str
    effort: str
    estimated_score_gain: float
    source_engine: str
    is_completed: bool
    completed_at: Optional[datetime] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class RecommendationToggle(BaseModel):
    is_completed: bool


class TaskOut(BaseModel):
    id: int
    business_id: int
    recommendation_id: Optional[int] = None
    title: str
    description: str
    status: str
    priority: str
    due_label: str
    completed_at: Optional[datetime] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class TaskUpdate(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None


# --- Competitors ---
class CompetitorCreate(BaseModel):
    name: str = Field(..., min_length=2)
    website_url: str = ""
    category: str = ""
    locality: str = ""
    review_count: int = Field(0, ge=0)
    average_rating: float = Field(4.2, ge=0.0, le=5.0)


class CompetitorOut(BaseModel):
    id: int
    business_id: int
    name: str
    website_url: str
    category: str
    locality: str
    seo_score: float
    keyword_overlap: float
    review_count: int
    average_rating: float
    strengths: List[str]
    weaknesses: List[str]
    ai_comparison_notes: str
    is_simulated: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# --- GBP Optimiser ---
class GBPGenerateRequest(BaseModel):
    action: str  # description | categories | services | review_response | post
    tone: str = "professional"
    review_text: Optional[str] = None
    reviewer_name: Optional[str] = None
    rating: Optional[int] = 5
    post_topic: Optional[str] = None


# --- AI Assistant & Local Content Generator ---
class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)


class AIConversationOut(BaseModel):
    id: int
    business_id: int
    role: str
    message: str
    context_used: Dict[str, Any]
    source_engine: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ContentGenerateRequest(BaseModel):
    content_type: str  # landing_page | blog_topics | meta_descriptions | faqs | service_descriptions | gbp_post
    target_locality: str = ""
    primary_keyword: str = ""
    tone: str = "persuasive"


# --- Reports ---
class ReportCreateRequest(BaseModel):
    title: Optional[str] = None
    report_type: str = "comprehensive_seo"


class ReportOut(BaseModel):
    id: int
    business_id: int
    title: str
    report_type: str
    overall_score: float
    summary_snapshot: Dict[str, Any]
    created_at: datetime

    model_config = {"from_attributes": True}
