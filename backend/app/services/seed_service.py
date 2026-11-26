from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.models import (
    AIConversation,
    Business,
    BusinessLocation,
    Competitor,
    DEFAULT_SCORING_WEIGHTS,
    User,
)
from app.services.audit_service import run_business_seo_audit
from app.services.geogrid_service import run_geogrid_scan
from app.services.keyword_service import generate_hyperlocal_keywords
from app.services.recommendation_service import generate_action_plan, toggle_recommendation_completion
from app.services.report_service import create_report_record


DEMO_EMAIL = "demo@hyperlocalseo.ai"
DEMO_PASSWORD = "DemoUser123!"


def seed_demo_data(db: Session) -> User:
    existing = db.query(User).filter(User.email == DEMO_EMAIL).first()
    if existing:
        return existing

    demo_user = User(
        email=DEMO_EMAIL,
        full_name="Aarav Sharma",
        company_name="Apex Local Growth Group",
        hashed_password=hash_password(DEMO_PASSWORD),
        role="owner",
        is_demo=True,
    )
    db.add(demo_user)
    db.flush()

    # Business 1: Apex Dental Studio (Greater Noida - directly reflects prompt examples!)
    dental = Business(
        owner_id=demo_user.id,
        name="Apex Dental Studio",
        website_url="",
        category="Dentist & Implant Clinic",
        address="Shop 14, Alpha Commercial Belt, Alpha 1",
        city="Greater Noida",
        state="Uttar Pradesh",
        postal_code="201310",
        phone="+91-98100-44210",
        latitude=28.4744,
        longitude=77.5040,
        target_service_areas=["Pari Chowk", "Alpha 1", "Beta 1", "Knowledge Park", "Delta 1"],
        primary_keywords=["dentist", "dental implants", "root canal specialist", "teeth whitening"],
        scoring_weights=dict(DEFAULT_SCORING_WEIGHTS),
        gbp_description=(
            "Apex Dental Studio is a modern family & cosmetic dentistry clinic in Alpha 1, Greater Noida, "
            "serving Pari Chowk, Beta 1, Delta 1, and Knowledge Park with painless dental implants and orthodontics."
        ),
        gbp_primary_category="Dentist",
        gbp_secondary_categories=["Dental Implants Periodontist", "Cosmetic Dentist", "Emergency Dental Service"],
        gbp_services=["Dental Implants", "Painless Root Canal", "Clear Aligners", "Teeth Whitening", "Kids Dentistry"],
        gbp_checklist={
            "verified_listing": True,
            "primary_category_set": True,
            "hours_updated": True,
            "description_optimised": True,
            "services_listed": True,
            "photos_uploaded": False,
            "qa_seeded": False,
            "weekly_posts": True,
        },
        gbp_photos_count=7,
        review_count=64,
        average_rating=4.7,
        is_demo_data=True,
    )
    db.add(dental)
    db.flush()

    locs = [
        BusinessLocation(business_id=dental.id, name="Alpha 1 Main Clinic", locality="Alpha 1", city="Greater Noida", latitude=28.4744, longitude=77.5040, is_primary=True, nap_consistent=True),
        BusinessLocation(business_id=dental.id, name="Pari Chowk Service Zone", locality="Pari Chowk", city="Greater Noida", latitude=28.4652, longitude=77.5126, is_primary=False, nap_consistent=True),
        BusinessLocation(business_id=dental.id, name="Knowledge Park Zone", locality="Knowledge Park", city="Greater Noida", latitude=28.4601, longitude=77.4922, is_primary=False, nap_consistent=False),
    ]
    db.add_all(locs)

    comps = [
        Competitor(
            business_id=dental.id,
            name="Clove Dental Greater Noida",
            website_url="https://clovedental.in",
            category="Dentist",
            locality="Pari Chowk",
            seo_score=81.5,
            keyword_overlap=68.0,
            review_count=142,
            average_rating=4.8,
            strengths=["High review velocity near Pari Chowk", "Strong LocalBusiness schema & branch landing pages"],
            weaknesses=["Generic multi-city templates", "Slower response to 3-star reviews"],
            ai_comparison_notes="Leads Pari Chowk Map Pack primarily due to 142 local reviews and dedicated clinic subpages.",
            is_simulated=True,
        ),
        Competitor(
            business_id=dental.id,
            name="SmileCraft Orthodontic Care",
            website_url="https://smilecraft.example.com",
            category="Dentist",
            locality="Beta 1",
            seo_score=69.0,
            keyword_overlap=54.0,
            review_count=49,
            average_rating=4.5,
            strengths=["Active weekly GBP posts", "Strong aligner keyword targeting"],
            weaknesses=["Fewer total reviews than Apex Dental Studio", "Missing Knowledge Park content"],
            ai_comparison_notes="Direct competitor in Beta 1; easily overtaken with dedicated Beta 1 & Delta 1 landing pages.",
            is_simulated=True,
        ),
        Competitor(
            business_id=dental.id,
            name="NoidaCare Dental & Implant",
            website_url="",
            category="Dentist",
            locality="Delta 1",
            seo_score=58.5,
            keyword_overlap=41.0,
            review_count=28,
            average_rating=4.2,
            strengths=["Convenient parking near Delta 1 metro"],
            weaknesses=["No dedicated website", "Outdated GBP photos"],
            ai_comparison_notes="Low digital authority; target Delta 1 keywords to capture immediate market share.",
            is_simulated=True,
        ),
    ]
    db.add_all(comps)
    db.commit()

    # Run audit, geo-grid scans, keyword intelligence, action plan, and report for Dental clinic
    run_business_seo_audit(db, dental)
    run_geogrid_scan(db, dental, keyword="dentist near Pari Chowk", radius_km=4.0, grid_size=5)
    run_geogrid_scan(db, dental, keyword="dental implants in Alpha 1", radius_km=5.0, grid_size=5)
    generate_hyperlocal_keywords(
        db,
        dental,
        category="Dentist",
        city="Greater Noida",
        neighbourhoods=["Pari Chowk", "Alpha 1", "Beta 1", "Knowledge Park", "Delta 1"],
        seed_keywords=["dentist", "dental implants", "root canal"],
        use_ai=False,
    )
    recs = generate_action_plan(db, dental, clear_pending=True)
    if recs:
        toggle_recommendation_completion(db, recs[-1], True)
    create_report_record(db, dental, title="Apex Dental Studio — Baseline Hyperlocal Audit")

    db.add_all([
        AIConversation(
            business_id=dental.id,
            role="user",
            message="Which neighbourhood gives us the fastest ranking win right now?",
            source_engine="user",
        ),
        AIConversation(
            business_id=dental.id,
            role="assistant",
            message=(
                "### Fastest Neighbourhood Wins for Apex Dental Studio\n\n"
                "1. **Alpha 1 & Beta 1**: You already have strong proximity from your Alpha 1 HQ, and SmileCraft has only 49 reviews.\n"
                "2. **Knowledge Park**: High student/faculty search volume for affordable dental checkups and teeth whitening with low local competition.\n\n"
                "Focus on adding **LocalBusiness JSON-LD schema** and creating a dedicated **Knowledge Park Dental Care** page first."
            ),
            context_used={"overall_score": dental.overall_seo_score},
            source_engine="rule_based",
        ),
    ])

    # Business 2: IronPulse Fitness (second demo profile for multi-business switching)
    gym = Business(
        owner_id=demo_user.id,
        name="IronPulse Fitness Club",
        website_url="",
        category="Gym & Fitness Centre",
        address="Plot 22, Gamma 1 Market",
        city="Greater Noida",
        state="Uttar Pradesh",
        postal_code="201308",
        phone="+91-98112-88320",
        latitude=28.4810,
        longitude=77.5105,
        target_service_areas=["Alpha 1", "Pari Chowk", "Knowledge Park", "Beta 1", "Gamma 1"],
        primary_keywords=["gym", "personal trainer", "fitness centre", "women's gym"],
        scoring_weights=dict(DEFAULT_SCORING_WEIGHTS),
        gbp_description="Strength training, functional fitness, and certified personal trainers in Greater Noida.",
        gbp_primary_category="Gym",
        gbp_secondary_categories=["Fitness Center", "Personal Trainer"],
        gbp_services=["Personal Training", "Strength & Conditioning", "Group HIIT Classes", "Nutrition Coaching"],
        gbp_checklist={
            "verified_listing": True,
            "primary_category_set": True,
            "hours_updated": True,
            "description_optimised": False,
            "services_listed": True,
            "photos_uploaded": True,
            "qa_seeded": False,
            "weekly_posts": False,
        },
        gbp_photos_count=12,
        review_count=88,
        average_rating=4.6,
        is_demo_data=True,
    )
    db.add(gym)
    db.commit()

    run_business_seo_audit(db, gym)
    run_geogrid_scan(db, gym, keyword="best gym in Alpha 1", radius_km=4.0, grid_size=5)
    generate_hyperlocal_keywords(
        db,
        gym,
        category="Gym",
        city="Greater Noida",
        neighbourhoods=["Alpha 1", "Pari Chowk", "Knowledge Park", "Beta 1"],
        seed_keywords=["gym", "fitness centre", "personal trainer"],
        use_ai=False,
    )
    generate_action_plan(db, gym, clear_pending=True)

    db.commit()
    return demo_user
