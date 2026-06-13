"""
backend/app/routes/users.py
User profile and interaction (rating/feedback) endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth.jwt_handler import get_current_user
from app.database import get_db
from app.models.models import User, UserInteraction
from app.schemas.schemas import UserProfile, InteractionCreate

router = APIRouter()


@router.get("/me", response_model=UserProfile)
def get_profile(current_user: User = Depends(get_current_user)):
    return UserProfile.model_validate(current_user)


@router.post("/me/interactions", status_code=201)
def record_interaction(
    payload: InteractionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Record a product rating or 'not interested' signal from the user."""
    interaction = UserInteraction(
        user_id=current_user.id,
        product_id=payload.product_id,
        rating=payload.rating,
        is_not_interested=payload.is_not_interested,
    )
    db.add(interaction)
    db.commit()
    return {"message": "Interaction recorded", "product_id": payload.product_id}


@router.get("/me/interactions")
def get_interactions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = db.query(UserInteraction).filter(
        UserInteraction.user_id == current_user.id
    ).order_by(UserInteraction.created_at.desc()).limit(100).all()
    return [
        {
            "product_id": r.product_id,
            "rating": r.rating,
            "is_not_interested": r.is_not_interested,
            "created_at": r.created_at,
        }
        for r in rows
    ]
