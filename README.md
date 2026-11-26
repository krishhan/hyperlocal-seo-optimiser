# Hyperlocal SEO Optimiser
### AI-Powered Local Search Intelligence & Business Growth Platform

> **Tagline:** Own Your Neighbourhood. Dominate Local Search.

Hyperlocal SEO Optimiser is a production-quality SaaS platform designed for local businesses (clinics, gyms, restaurants, salons, retail, educational institutions, real estate) and digital marketing agencies. Unlike traditional SEO tools that aggregate performance across entire cities or countries, Hyperlocal SEO Optimiser pinpoints local search opportunities down to specific localities, commercial belts, sectors, and streets.

---

## 🌟 The Three Core Unique Selling Propositions (USPs)

### 1. Geo-Grid Local Rank Tracking (Local Visibility Heatmap)
- **Problem Solved:** Ranking #1 in your city does not mean nearby customers find you. Google Maps displays different results every 500 meters.
- **Implementation:** An interactive spatial grid and matrix visualization (3×3, 5×5, 7×7) showing exact rank positions at coordinates around your business.
- **Colour Tiers:**
  - 🟢 **Green (Rank 1–3):** Map Pack dominance
  - 🟡 **Yellow (Rank 4–10):** Map Pack contender
  - 🟠 **Orange (Rank 11–20):** Near page 1
  - 🔴 **Red (Rank 21+ or not found):** Invisible to nearby searches
- **Analytics:** Average rank, visibility percentage (Share of Local Voice), best-performing locality, weakest opportunity zone, and competitor rank comparison.
- **Modular SERP Architecture:** Includes an algorithmically realistic, distance-decay simulated SERP provider that can be seamlessly swapped with live SERP APIs (e.g. DataForSEO, SerpAPI) without modifying application code.

### 2. AI-Powered SEO Recommendation Engine & Action Planner
- **Problem Solved:** Businesses receive long, generic SEO checklists without prioritization or local context.
- **Implementation:** Recommendations are synthesized directly from actual audit findings and business parameters.
- **Weighted 7-Factor Hyperlocal Scoring (0–100):**
  - Technical SEO (20%)
  - Local Keyword Optimisation (20%)
  - Google Business Profile Completeness (20%)
  - Content Depth & Locality (15%)
  - Reviews & Reputation (10%)
  - Citation / NAP Consistency (10%)
  - Local Competition Gap (5%)
- **Action Planner:** Task-based checklist where each recommendation includes identified issue, why it matters locally, step-by-step solution, expected score gain, priority level (Critical, High, Medium, Low), and effort required.
- **Dual Engine:** Powered by OpenAI GPT-4o with an automatic intelligent rule-based fallback when no API key is provided.

### 3. Hyperlocal Keyword Intelligence (Neighbourhood Opportunity Finder)
- **Problem Solved:** Local businesses target generic high-difficulty city keywords instead of high-converting neighbourhood queries.
- **Implementation:** Multiplies business category and seed services against specific neighbourhoods and transactional modifiers (e.g. "dental implants in Alpha 1", "best gym near Pari Chowk", "emergency root canal Knowledge Park").
- **Metrics Calculated:**
  - Estimated Search Volume
  - Keyword Difficulty (KD)
  - Competition Level (Low / Medium / High)
  - Search Intent (Transactional, Commercial, Local Navigation, Informational)
  - **Keyword Opportunity Score (0–100):** Weighted combination of location relevance, intent conversion rate, competition ease, and difficulty.

---

## 🛠️ Complete Feature Suite

1. **Live HTML Crawl & Technical Audit:** Automated inspection of `<title>`, meta descriptions, `<h1>` hierarchy, LocalBusiness JSON-LD schema, mobile viewport, image alt tags, internal links, and NAP on-page consistency. Clearly distinguishes checks requiring live headless browsers or external services.
2. **Competitor Gap Analysis:** Head-to-head benchmarking against local competitors with automated strengths/weaknesses and AI gap analysis.
3. **Google Business Profile (GBP) Optimiser:** Generates 700-char SEO descriptions, primary/secondary categories, service menus, review responses, and weekly post templates.
4. **AI Local SEO Assistant:** Context-aware chatbot with direct access to your audit findings, geo-grid heatmap data, and tracked keywords.
5. **Downloadable PDF Reports:** Professional ReportLab-generated multi-page executive summaries ready for stakeholders and clients.
6. **Multi-Business & Multi-Location Management:** Support for multiple businesses with separate audit histories and custom scoring weights.

---

## 🏗️ Technology Architecture

### Backend (`/backend`)
- **FastAPI:** High-performance async REST API with automatic OpenAPI documentation.
- **SQLAlchemy 2.0 ORM:** Declarative models with relationships, foreign keys, and cascading deletes.
- **SQLite / PostgreSQL:** SQLite for rapid local zero-dependency development; PostgreSQL ready via connection string in `.env`.
- **Pydantic v2:** Strict request validation and typed schema serialization.
- **JWT & Passlib/Bcrypt:** Secure authentication and token handling.
- **BeautifulSoup4 & HTTPX:** Fast live HTML scraping and header inspection.
- **ReportLab:** Vector PDF report compiler.
- **OpenAI Client:** Direct integration with GPT-4o / GPT-4o-mini with offline fallback.

### Frontend (`/frontend`)
- **Next.js 16 (App Router):** Fast SSR and client component architecture.
- **React 19 & TypeScript:** Full type safety across API services and UI models.
- **Tailwind CSS:** Modern dark SaaS theme inspired by Linear, Stripe, and Ahrefs.
- **Recharts & Lucide React:** Smooth analytics cards and icons.
- **Framer Motion:** Micro-interactions and polished states.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Python 3.11+
- Node.js 18+ and npm

### 2. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Create and activate virtual environment
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run database setup & seed demo data
python -c "from app.database.session import Base, engine, SessionLocal; Base.metadata.create_all(bind=engine); from app.services.seed_service import seed_demo_data; db=SessionLocal(); seed_demo_data(db); db.close()"

# Start FastAPI server
uvicorn app.main:app --reload --port 8000
```
- API Docs: `http://localhost:8000/api/docs`
- Health Check: `http://localhost:8000/api/v1/demo/health`

### 3. Frontend Setup
```bash
# In a new terminal, navigate to frontend
cd frontend

# Install dependencies
npm install

# Start Next.js development server
npm run dev
```
- Web Application: `http://localhost:3000`

---

## 🔐 Demo Credentials
The database comes pre-seeded with realistic local businesses (e.g. Apex Dental Studio in Greater Noida, IronPulse Fitness Club):
- **Email:** `demo@hyperlocalseo.ai`
- **Password:** `DemoUser123!`
- Or simply click **"🎯 Continue with Demo Account"** on the login page!

---

## 📂 Project Directory Structure

```
hyperlocal_seo_optimiser/
├── backend/
│   ├── app/
│   │   ├── api/             # FastAPI endpoint routers (auth, businesses, audits, geogrid, etc.)
│   │   ├── core/            # Config, security, JWT auth
│   │   ├── database/        # Database session and Base
│   │   ├── models/          # SQLAlchemy DB models (14 models)
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── services/        # Audit crawler, Geo-Grid engine, Keyword engine, AI/PDF services
│   │   └── main.py          # Application entrypoint
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/             # Next.js App Router (Landing, Auth, Dashboard, 10 views)
│   │   ├── components/      # UI components (GeoGridMap, Sidebar)
│   │   ├── hooks/           # Auth and Business contexts
│   │   └── services/        # Frontend API client
│   ├── package.json
│   └── tailwind.config.ts
├── .env.example
└── README.md
```

---

## 📜 License & Portfolio Usage
Built for portfolio demonstration, full-stack technical evaluation, and university capstone presentations.
