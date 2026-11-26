from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database.session import Base


def utcnow():
    return datetime.now(timezone.utc)


DEFAULT_SCORING_WEIGHTS = {
    "technical_seo": 20,
    "local_keyword_optimisation": 20,
    "business_profile_optimisation": 20,
    "content_optimisation": 15,
    "reviews_and_reputation": 10,
    "citation_consistency": 10,
    "local_competition": 5,
}


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    company_name = Column(String(255), default="")
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), default="owner")
    is_active = Column(Boolean, default=True)
    is_demo = Column(Boolean, default=False)
    reset_token = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    businesses = relationship("Business", back_populates="owner", cascade="all, delete-orphan")


class Business(Base):
    __tablename__ = "businesses"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    website_url = Column(String(500), default="")
    category = Column(String(120), nullable=False)
    address = Column(String(500), default="")
    city = Column(String(120), nullable=False)
    state = Column(String(120), default="")
    postal_code = Column(String(30), default="")
    phone = Column(String(50), default="")
    latitude = Column(Float, default=28.4744)
    longitude = Column(Float, default=77.5040)
    target_service_areas = Column(JSON, default=list)
    primary_keywords = Column(JSON, default=list)
    scoring_weights = Column(JSON, default=lambda: dict(DEFAULT_SCORING_WEIGHTS))

    # Google Business Profile & Reputation snapshot (manual/demo unless API connected)
    gbp_description = Column(Text, default="")
    gbp_primary_category = Column(String(120), default="")
    gbp_secondary_categories = Column(JSON, default=list)
    gbp_services = Column(JSON, default=list)
    gbp_checklist = Column(JSON, default=dict)
    gbp_photos_count = Column(Integer, default=0)
    review_count = Column(Integer, default=0)
    average_rating = Column(Float, default=0.0)
    overall_seo_score = Column(Float, default=0.0)
    website_seo_score = Column(Float, default=0.0)
    gbp_health_score = Column(Float, default=0.0)
    is_demo_data = Column(Boolean, default=True)

    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    owner = relationship("User", back_populates="businesses")
    locations = relationship("BusinessLocation", back_populates="business", cascade="all, delete-orphan")
    audits = relationship("SEOAudit", back_populates="business", cascade="all, delete-orphan")
    keyword_clusters = relationship("KeywordCluster", back_populates="business", cascade="all, delete-orphan")
    keywords = relationship("Keyword", back_populates="business", cascade="all, delete-orphan")
    competitors = relationship("Competitor", back_populates="business", cascade="all, delete-orphan")
    ranking_history = relationship("RankingHistory", back_populates="business", cascade="all, delete-orphan")
    geo_grid_points = relationship("GeoGridPoint", back_populates="business", cascade="all, delete-orphan")
    recommendations = relationship("Recommendation", back_populates="business", cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="business", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="business", cascade="all, delete-orphan")
    ai_conversations = relationship("AIConversation", back_populates="business", cascade="all, delete-orphan")


class BusinessLocation(Base):
    __tablename__ = "business_locations"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(200), nullable=False)
    locality = Column(String(200), nullable=False)
    city = Column(String(120), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    is_primary = Column(Boolean, default=False)
    nap_consistent = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    business = relationship("Business", back_populates="locations")


class SEOAudit(Base):
    __tablename__ = "seo_audits"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    audited_url = Column(String(500), default="")
    fetch_status = Column(String(60), default="simulated")  # live_html | unreachable_fallback | manual_input
    overall_score = Column(Float, default=0.0)
    technical_score = Column(Float, default=0.0)
    local_keyword_score = Column(Float, default=0.0)
    gbp_score = Column(Float, default=0.0)
    content_score = Column(Float, default=0.0)
    reviews_score = Column(Float, default=0.0)
    citation_score = Column(Float, default=0.0)
    competition_score = Column(Float, default=0.0)
    weights_used = Column(JSON, default=dict)
    raw_metrics = Column(JSON, default=dict)
    summary = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow)

    business = relationship("Business", back_populates="audits")
    findings = relationship("AuditFinding", back_populates="audit", cascade="all, delete-orphan")
    recommendations = relationship("Recommendation", back_populates="audit")


class AuditFinding(Base):
    __tablename__ = "audit_findings"

    id = Column(Integer, primary_key=True, index=True)
    audit_id = Column(Integer, ForeignKey("seo_audits.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(80), nullable=False)
    check_name = Column(String(200), nullable=False)
    status = Column(String(40), nullable=False)  # pass | warning | fail | manual_verification
    verification_type = Column(String(40), default="automated_html")  # automated_html | browser_required | external_service | manual
    details = Column(Text, default="")
    current_value = Column(Text, default="")
    recommended_value = Column(Text, default="")
    impact_score = Column(Integer, default=5)

    audit = relationship("SEOAudit", back_populates="findings")


class KeywordCluster(Base):
    __tablename__ = "keyword_clusters"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(200), nullable=False)
    intent = Column(String(60), default="Transactional")
    target_locality = Column(String(120), default="")
    avg_opportunity_score = Column(Float, default=0.0)
    keyword_count = Column(Integer, default=0)
    description = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow)

    business = relationship("Business", back_populates="keyword_clusters")
    keywords = relationship("Keyword", back_populates="cluster")


class Keyword(Base):
    __tablename__ = "keywords"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    cluster_id = Column(Integer, ForeignKey("keyword_clusters.id", ondelete="SET NULL"), nullable=True)
    keyword = Column(String(255), nullable=False, index=True)
    target_locality = Column(String(120), nullable=False)
    search_intent = Column(String(60), default="Transactional")  # Transactional | Commercial | Local Navigation | Informational
    estimated_volume = Column(Integer, default=100)
    keyword_difficulty = Column(Float, default=30.0)
    competition_level = Column(String(30), default="Medium")  # Low | Medium | High
    relevance_score = Column(Float, default=80.0)
    opportunity_score = Column(Float, default=75.0)
    rationale = Column(Text, default="")
    is_simulated = Column(Boolean, default=True)
    is_tracked = Column(Boolean, default=True)
    current_rank = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    business = relationship("Business", back_populates="keywords")
    cluster = relationship("KeywordCluster", back_populates="keywords")


class Competitor(Base):
    __tablename__ = "competitors"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    website_url = Column(String(500), default="")
    category = Column(String(120), default="")
    locality = Column(String(120), default="")
    seo_score = Column(Float, default=65.0)
    keyword_overlap = Column(Float, default=45.0)
    review_count = Column(Integer, default=0)
    average_rating = Column(Float, default=4.0)
    strengths = Column(JSON, default=list)
    weaknesses = Column(JSON, default=list)
    ai_comparison_notes = Column(Text, default="")
    is_simulated = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    business = relationship("Business", back_populates="competitors")


class RankingHistory(Base):
    __tablename__ = "ranking_history"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    keyword = Column(String(255), nullable=False)
    center_lat = Column(Float, nullable=False)
    center_lng = Column(Float, nullable=False)
    radius_km = Column(Float, default=5.0)
    grid_size = Column(Integer, default=5)
    average_rank = Column(Float, default=10.0)
    best_rank = Column(Integer, default=1)
    best_location = Column(String(200), default="")
    worst_rank = Column(Integer, default=25)
    worst_location = Column(String(200), default="")
    visibility_percentage = Column(Float, default=50.0)
    top3_count = Column(Integer, default=0)
    top10_count = Column(Integer, default=0)
    rank_11_20_count = Column(Integer, default=0)
    not_found_count = Column(Integer, default=0)
    data_source = Column(String(60), default="simulated_demo")  # simulated_demo | serp_api
    recorded_at = Column(DateTime(timezone=True), default=utcnow)

    business = relationship("Business", back_populates="ranking_history")
    points = relationship("GeoGridPoint", back_populates="ranking_run", cascade="all, delete-orphan")


class GeoGridPoint(Base):
    __tablename__ = "geo_grid_points"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    ranking_history_id = Column(Integer, ForeignKey("ranking_history.id", ondelete="CASCADE"), nullable=False, index=True)
    grid_row = Column(Integer, nullable=False)
    grid_col = Column(Integer, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    locality_label = Column(String(200), default="")
    keyword = Column(String(255), nullable=False)
    rank_position = Column(Integer, nullable=False)  # 1..20 or 21+ / 99 for not found
    rank_tier = Column(String(20), nullable=False)  # green | yellow | orange | red
    top_competitor = Column(String(200), default="")
    is_simulated = Column(Boolean, default=True)

    business = relationship("Business", back_populates="geo_grid_points")
    ranking_run = relationship("RankingHistory", back_populates="points")


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    audit_id = Column(Integer, ForeignKey("seo_audits.id", ondelete="SET NULL"), nullable=True)
    category = Column(String(80), nullable=False)
    issue = Column(String(300), nullable=False)
    why_it_matters = Column(Text, nullable=False)
    suggested_solution = Column(Text, nullable=False)
    expected_impact = Column(String(255), nullable=False)
    priority = Column(String(20), default="High")  # Critical | High | Medium | Low
    effort = Column(String(30), default="Medium")  # Low | Medium | High
    estimated_score_gain = Column(Float, default=3.0)
    source_engine = Column(String(40), default="rule_based")  # openai | rule_based
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    business = relationship("Business", back_populates="recommendations")
    audit = relationship("SEOAudit", back_populates="recommendations")
    tasks = relationship("Task", back_populates="recommendation", cascade="all, delete-orphan")


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    recommendation_id = Column(Integer, ForeignKey("recommendations.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, default="")
    status = Column(String(30), default="pending")  # pending | in_progress | completed
    priority = Column(String(20), default="Medium")
    due_label = Column(String(60), default="This Week")
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    business = relationship("Business", back_populates="tasks")
    recommendation = relationship("Recommendation", back_populates="tasks")


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    report_type = Column(String(60), default="comprehensive_seo")
    overall_score = Column(Float, default=0.0)
    summary_snapshot = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    business = relationship("Business", back_populates="reports")


class AIConversation(Base):
    __tablename__ = "ai_conversations"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(20), nullable=False)  # user | assistant
    message = Column(Text, nullable=False)
    context_used = Column(JSON, default=dict)
    source_engine = Column(String(40), default="rule_based")
    created_at = Column(DateTime(timezone=True), default=utcnow)

    business = relationship("Business", back_populates="ai_conversations")
