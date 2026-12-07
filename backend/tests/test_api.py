import uuid
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_check():
    response = client.get("/api/v1/demo/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "Hyperlocal SEO" in data["app"]


def test_signup_and_business_crud():
    unique_email = f"tester_{uuid.uuid4().hex[:8]}@example.com"
    signup_res = client.post(
        "/api/v1/auth/signup",
        json={
            "email": unique_email,
            "full_name": "Deployment Tester",
            "company_name": "Test Agency",
            "password": "StrongPassword123!",
        },
    )
    assert signup_res.status_code == 201
    token = signup_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Profile update
    prof_res = client.patch(
        "/api/v1/auth/me",
        json={"full_name": "Deployment Tester Updated"},
        headers=headers,
    )
    assert prof_res.status_code == 200
    assert prof_res.json()["full_name"] == "Deployment Tester Updated"

    # Forgot password
    fp_res = client.post("/api/v1/auth/forgot-password", json={"email": unique_email})
    assert fp_res.status_code == 200

    # Create business
    biz_res = client.post(
        "/api/v1/businesses",
        json={
            "name": "Test Cafe Alpha",
            "category": "Cafe",
            "city": "Greater Noida",
            "target_service_areas": ["Alpha 1", "Pari Chowk"],
            "primary_keywords": ["specialty coffee", "cafe"],
        },
        headers=headers,
    )
    assert biz_res.status_code == 201
    biz_id = biz_res.json()["id"]

    # Add location
    loc_res = client.post(
        f"/api/v1/businesses/{biz_id}/locations",
        json={
            "name": "Main Branch",
            "locality": "Alpha 1",
            "city": "Greater Noida",
            "latitude": 28.4744,
            "longitude": 77.5040,
            "is_primary": True,
        },
        headers=headers,
    )
    assert loc_res.status_code == 201

    # Run audit
    audit_res = client.post(f"/api/v1/audits/{biz_id}/run", json={}, headers=headers)
    assert audit_res.status_code == 200
    assert audit_res.json()["overall_score"] > 0

    # Delete business
    del_res = client.delete(f"/api/v1/businesses/{biz_id}", headers=headers)
    assert del_res.status_code == 204


def test_full_demo_workflow_all_modules():
    seed_res = client.post("/api/v1/demo/seed")
    assert seed_res.status_code == 200

    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "demo@hyperlocalseo.ai", "password": "DemoUser123!"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    biz_res = client.get("/api/v1/businesses", headers=headers)
    assert biz_res.status_code == 200
    biz_id = biz_res.json()[0]["id"]

    # Dashboard summary
    dash_res = client.get(f"/api/v1/demo/dashboard/{biz_id}", headers=headers)
    assert dash_res.status_code == 200

    # Geo-Grid scan & history
    geo_res = client.post(
        f"/api/v1/geogrid/{biz_id}/scan",
        json={"keyword": "dentist in Alpha 1", "radius_km": 4.0, "grid_size": 5},
        headers=headers,
    )
    assert geo_res.status_code == 200
    assert len(geo_res.json()["points"]) == 25

    # Keywords generate, list, clusters
    kw_res = client.post(
        f"/api/v1/keywords/{biz_id}/generate",
        json={
            "category": "Dentist",
            "city": "Greater Noida",
            "neighbourhoods": ["Alpha 1", "Pari Chowk"],
            "seed_keywords": ["dentist", "implants"],
            "use_ai": False,
        },
        headers=headers,
    )
    assert kw_res.status_code == 200
    assert len(kw_res.json()["keywords"]) > 0
    assert len(client.get(f"/api/v1/keywords/{biz_id}/clusters", headers=headers).json()) > 0

    # Recommendations & tasks
    recs = client.get(f"/api/v1/recommendations/{biz_id}?include_completed=true", headers=headers).json()
    assert len(recs) > 0
    rec_id = recs[0]["id"]
    toggle_res = client.patch(
        f"/api/v1/recommendations/{biz_id}/{rec_id}/toggle",
        json={"is_completed": True},
        headers=headers,
    )
    assert toggle_res.status_code == 200
    assert toggle_res.json()["is_completed"] is True

    # Competitors add, comparison, delete
    comp_add = client.post(
        f"/api/v1/competitors/{biz_id}",
        json={"name": "Temp Test Clinic", "locality": "Delta 1", "review_count": 20, "average_rating": 4.1},
        headers=headers,
    )
    assert comp_add.status_code == 201
    comp_id = comp_add.json()["id"]
    comp_report = client.get(f"/api/v1/competitors/{biz_id}/comparison", headers=headers)
    assert comp_report.status_code == 200
    assert client.delete(f"/api/v1/competitors/{biz_id}/{comp_id}", headers=headers).status_code == 204

    # GBP Optimiser all 5 actions
    for act in ["description", "categories", "services", "review_response", "post"]:
        gbp_res = client.post(
            f"/api/v1/gbp/{biz_id}/generate",
            json={"action": act, "tone": "professional"},
            headers=headers,
        )
        assert gbp_res.status_code == 200
        assert len(gbp_res.json()["content"]) > 20

    # AI Assistant chat & history
    chat_res = client.post(
        f"/api/v1/assistant/{biz_id}/chat",
        json={"message": "What is our local visibility?"},
        headers=headers,
    )
    assert chat_res.status_code == 200
    assert len(client.get(f"/api/v1/assistant/{biz_id}/history", headers=headers).json()) >= 2

    # Local Content Generator all 6 types
    for ctype in ["landing_page", "blog_topics", "meta_descriptions", "faqs", "service_descriptions", "gbp_post"]:
        c_res = client.post(
            f"/api/v1/content/{biz_id}/generate",
            json={"content_type": ctype, "target_locality": "Alpha 1"},
            headers=headers,
        )
        assert c_res.status_code == 200
        assert len(c_res.json()["content"]) > 20

    # Reports create & PDF download
    report_res = client.post(f"/api/v1/reports/{biz_id}", json={"title": "Deployment Verification Report"}, headers=headers)
    assert report_res.status_code == 201
    report_id = report_res.json()["id"]
    pdf_res = client.get(f"/api/v1/reports/{biz_id}/{report_id}/pdf", headers=headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert len(pdf_res.content) > 1000


def test_cors_custom_domain_and_vercel():
    for origin in [
        "https://www.hyperlocaloptimiser.website",
        "https://hyperlocaloptimiser.website",
        "https://hyperlocal-seo-optimiser.vercel.app",
    ]:
        res = client.get("/api/v1/demo/health", headers={"Origin": origin})
        assert res.status_code == 200
        assert res.headers.get("access-control-allow-origin") == origin
