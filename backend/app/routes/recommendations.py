"""
backend/app/routes/recommendations.py
Personalised and popular recommendation endpoints.
"""

from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth.jwt_handler import get_current_user
from app.models.models import User
from app.schemas.schemas import RecommendationResponse, RecommendedProduct
from app.services.recommender_service import get_user_recommendations, get_popular_products

router = APIRouter()


@router.get("/me", response_model=RecommendationResponse)
def my_recommendations(
    top_n: int = Query(10, ge=1, le=50),
    alpha: Optional[float] = Query(None, ge=0.0, le=1.0),
    current_user: User = Depends(get_current_user),
):
    """
    Personalised hybrid recommendations for the authenticated user.
    Uses their reviewer_id to look up the CF model; falls back to popularity.
    """
    # Map app user → Amazon reviewer_id used in CF training
    reviewer_id = current_user.reviewer_id or f"app_user_{current_user.id}"
    raw_recs = get_user_recommendations(reviewer_id, top_n=top_n, alpha=alpha)

    return RecommendationResponse(
        user_id=str(current_user.id),
        top_n=top_n,
        recommendations=[
            RecommendedProduct(
                product_id=r.get("product_id", ""),
                product_title=r.get("product_title"),
                brand=r.get("brand"),
                category=r.get("category"),
                price=r.get("price"),
                image_url=r.get("image_url") or None,
                mean_rating=r.get("mean_rating"),
                review_count=r.get("review_count"),
                score=r.get("score") or r.get("hybrid_score") or r.get("popularity_score"),
                score_source=r.get("score_source", "hybrid"),
            )
            for r in raw_recs
        ],
    )


@router.get("/popular", response_model=RecommendationResponse)
def popular_products(
    top_n: int = Query(10, ge=1, le=50),
    category: Optional[str] = Query(None),
):
    raw = get_popular_products(top_n=top_n, category=category)
    return RecommendationResponse(
        user_id=None,
        top_n=top_n,
        recommendations=[
            RecommendedProduct(
                product_id=r.get("product_id", ""),
                product_title=r.get("product_title"),
                brand=r.get("brand"),
                category=r.get("category"),
                price=r.get("price"),
                image_url=r.get("image_url") or None,
                mean_rating=r.get("mean_rating"),
                review_count=r.get("review_count"),
                score=r.get("score") or r.get("popularity_score"),
                score_source="popularity",
            )
            for r in raw
        ],
    )
