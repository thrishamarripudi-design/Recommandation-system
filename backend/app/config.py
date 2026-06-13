"""
backend/app/config.py
Centralised settings loaded from environment variables / .env file.
"""

import os
from pathlib import Path
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # App
    APP_NAME: str = "RecommendationEngine"
    SECRET_KEY: str = "change-me-in-production-use-a-long-random-string"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # Database
    DATABASE_URL: str = "sqlite:///./rec_engine.db"

    # CORS — add your frontend URL
    ALLOWED_ORIGINS: list[str] = ["http://localhost:5173", "http://localhost:3000"]

    # Model paths (relative to where uvicorn is launched)
    MODELS_DIR: str = "../models"
    PROCESSED_DIR: str = "../processed"

    # Payment
    PAYMENT_MODE: str = "sandbox"       # "sandbox" | "live"
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
