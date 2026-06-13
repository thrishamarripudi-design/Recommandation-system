"""
backend/app/utils/image_utils.py

Shared image URL extraction utility used by both:
  - recommender_service.py  (ML inference layer)
  - seed_data.py            (DB seeding)
  - route_products.py       (API layer)

Amazon datasets store image URLs in several formats:
  1. Plain string : "https://images-na.ssl-images-amazon.com/images/..."
  2. Python list  : "['https://...', 'https://...']"
  3. JSON array   : '["https://..."]'
  4. Empty / NaN  : "", "nan", "None", NaN (float)
"""

import ast
import math
import re


def extract_image_url(raw) -> str | None:
    """
    Extract the first valid HTTP/HTTPS URL from any Amazon image_url format.
    Returns a clean URL string or None.
    """
    if raw is None:
        return None

    # Handle float NaN
    if isinstance(raw, float):
        return None

    s = str(raw).strip()

    # Obvious non-values
    if s in ("", "nan", "None", "NaN", "null", "[]"):
        return None

    # ── Format 1: Python / JSON list string ──────────────────────────────────
    if s.startswith("["):
        # Try ast.literal_eval first (handles single-quoted Python lists)
        try:
            items = ast.literal_eval(s)
            if isinstance(items, list) and items:
                s = str(items[0]).strip().strip("'\" ")
        except (ValueError, SyntaxError):
            # Fallback: grab first URL with regex
            match = re.search(r'https?://[^\s\'">,\]]+', s)
            s = match.group(0) if match else ""

    # ── Format 2: Bare URL ────────────────────────────────────────────────────
    # Strip stray quotes and whitespace
    s = s.strip("'\" ")

    if not s.startswith("http://") and not s.startswith("https://"):
        return None

    # Remove trailing punctuation that sometimes sticks
    s = re.sub(r'[,;"\'\]>]+$', '', s).strip()

    return s if s else None


def clean_image_column(series):
    """
    Apply extract_image_url to a pandas Series.
    Returns a Series of clean URL strings or None.
    """
    import pandas as pd
    return series.apply(extract_image_url)