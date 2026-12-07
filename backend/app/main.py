from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.database.session import Base, engine
from app.api import auth, businesses, audits, geogrid, keywords, recommendations, competitors, assistant, demo

settings = get_settings()

# Create all tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    description="AI-Powered Hyperlocal SEO Intelligence & Business Growth Platform API",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=r"https://(.*\.vercel\.app|(www\.)?hyperlocaloptimiser\.website)",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
prefix = settings.API_V1_PREFIX
app.include_router(auth.router, prefix=prefix)
app.include_router(businesses.router, prefix=prefix)
app.include_router(audits.router, prefix=prefix)
app.include_router(geogrid.router, prefix=prefix)
app.include_router(keywords.router, prefix=prefix)
app.include_router(recommendations.router, prefix=prefix)
app.include_router(competitors.router, prefix=prefix)
app.include_router(assistant.router, prefix=prefix)
app.include_router(demo.router, prefix=prefix)


@app.get("/")
def root():
    return {
        "app": settings.APP_NAME,
        "tagline": "Own Your Neighbourhood. Dominate Local Search.",
        "api_docs": "/api/docs",
        "health": "/api/v1/demo/health",
    }
