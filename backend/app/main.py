"""
backend/app/main.py
FastAPI application entry point. Loads ML models at startup.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine, Base
from app.routes import auth, products, recommendations, users, payments
from app.services.recommender_service import load_all_models


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load ML artifacts once at startup
    load_all_models(
        models_dir=settings.MODELS_DIR,
        processed_dir=settings.PROCESSED_DIR
    )
    # Create DB tables
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="E-Commerce Recommendation Engine",
    version="1.0.0",
    description="Amazon-style hybrid recommender with UPI payment support",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,            prefix="/api/auth",            tags=["auth"])
app.include_router(users.router,           prefix="/api/users",           tags=["users"])
app.include_router(products.router,        prefix="/api/products",        tags=["products"])
app.include_router(recommendations.router, prefix="/api/recommendations", tags=["recommendations"])
app.include_router(payments.router,        prefix="/api/payments",        tags=["payments"])


@app.get("/health")
def health_check():
    return {"status": "ok", "version": "1.0.0"}
