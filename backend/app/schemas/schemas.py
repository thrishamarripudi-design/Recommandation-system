"""
backend/app/schemas/
Pydantic v2 request/response models for all routes.
"""

from __future__ import annotations
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, field_validator


# ── Auth ──────────────────────────────────────────────────────────────────────
class SignupRequest(BaseModel):
    email: EmailStr
    username: str
    password: str
    full_name: Optional[str] = None

    @field_validator("username")
    @classmethod
    def username_alphanumeric(cls, v):
        if not v.replace("_", "").isalnum():
            raise ValueError("Username must be alphanumeric (underscores allowed)")
        return v.lower()


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    username: str


# ── User ──────────────────────────────────────────────────────────────────────
class UserProfile(BaseModel):
    id: int
    email: str
    username: str
    full_name: Optional[str]
    created_at: datetime
    reviewer_id: Optional[str]

    class Config:
        from_attributes = True


class InteractionCreate(BaseModel):
    product_id: str
    rating: Optional[float] = None
    is_not_interested: bool = False

    @field_validator("rating")
    @classmethod
    def validate_rating(cls, v):
        if v is not None and not (1 <= v <= 5):
            raise ValueError("Rating must be between 1 and 5")
        return v


# ── Product ───────────────────────────────────────────────────────────────────
class ProductOut(BaseModel):
    product_id: str
    product_title: Optional[str]
    brand: Optional[str]
    category: Optional[str]
    price: Optional[float]
    image_url: Optional[str]
    mean_rating: Optional[float]
    review_count: Optional[int]
    popularity_score: Optional[float]


class ProductListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: list[ProductOut]


# ── Recommendation ────────────────────────────────────────────────────────────
class RecommendedProduct(BaseModel):
    product_id: str
    product_title: Optional[str]
    brand: Optional[str]
    category: Optional[str]
    price: Optional[float]
    image_url: Optional[str]
    mean_rating: Optional[float]
    review_count: Optional[int]
    score: Optional[float]
    score_source: Optional[str]   # "hybrid" | "content" | "popularity"


class RecommendationResponse(BaseModel):
    user_id: Optional[str]
    top_n: int
    recommendations: list[RecommendedProduct]


# ── Payment ───────────────────────────────────────────────────────────────────
class OrderCreateRequest(BaseModel):
    product_id: str
    amount: float
    upi_vpa: Optional[str] = None   # UPI VPA like user@upi


class OrderResponse(BaseModel):
    order_ref: str
    gateway_order_id: str
    amount: float
    currency: str
    status: str
    is_sandbox: bool


class PaymentVerifyRequest(BaseModel):
    order_ref: str
    gateway_payment_id: Optional[str] = None
    gateway_order_id: Optional[str] = None
    upi_vpa: Optional[str] = None
    # In sandbox mode, caller can explicitly set success/failure
    simulate_status: Optional[str] = None   # "success" | "failed" | "pending"


class PaymentStatusResponse(BaseModel):
    order_ref: str
    status: str
    amount: float
    product_id: str
    product_title: Optional[str]
    created_at: datetime
    payment_status: Optional[str]


class TransactionHistoryResponse(BaseModel):
    total: int
    transactions: list[PaymentStatusResponse]
