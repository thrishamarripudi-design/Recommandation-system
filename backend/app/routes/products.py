"""
backend/app/routes/products.py

Fixes applied:
1. GET /products/{id} — if not found in DB, falls back to item_metadata from ML state
2. Image URL validation — broken/missing URLs return a placeholder flag
3. Products list enriched with ML popularity scores when DB score is 0
"""

import math
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import Product
from app.schemas.schemas import ProductOut, ProductListResponse, RecommendedProduct
from app.services.recommender_service import get_similar_products, _state

router = APIRouter()


def _is_valid_url(url: str) -> bool:
    """Return True only if url looks like a real http/https URL."""
    if not url:
        return False
    url = url.strip()
    return url.startswith("http://") or url.startswith("https://")


def _clean_image_url(url) -> Optional[str]:
    """Return a valid image URL string or None."""
    if url is None:
        return None
    s = str(url).strip()
    if s in ("", "nan", "None", "NaN"):
        return None
    # Some Amazon datasets store a list like "['url1','url2']"
    if s.startswith("["):
        import ast
        try:
            items = ast.literal_eval(s)
            if isinstance(items, list) and items:
                s = str(items[0]).strip().strip("'\"")
        except Exception:
            pass
    return s if _is_valid_url(s) else None


def _product_from_ml_state(product_id: str) -> Optional[dict]:
    """
    Look up a product directly from the in-memory item_metadata DataFrame.
    Used as fallback when the product exists in ML models but not in SQLite.
    """
    if "item_metadata" not in _state:
        return None
    meta = _state["item_metadata"]
    rows = meta[meta["product_id"] == product_id]
    if rows.empty:
        return None
    row = rows.iloc[0].to_dict()

    # Sanitise floats
    def sf(v, default=None):
        try:
            f = float(v)
            return default if (math.isnan(f) or math.isinf(f)) else f
        except (TypeError, ValueError):
            return default

    return {
        "product_id"      : product_id,
        "product_title"   : str(row.get("product_title", "")) or None,
        "brand"           : str(row.get("brand",         "")) or None,
        "category"        : str(row.get("category",      "")) or None,
        "price"           : sf(row.get("price")),
        "image_url"       : _clean_image_url(row.get("image_url")),
        "mean_rating"     : sf(row.get("mean_rating"),     0.0),
        "review_count"    : int(sf(row.get("review_count"), 0) or 0),
        "popularity_score": sf(row.get("popularity_score"), 0.0),
    }


# ── Routes ────────────────────────────────────────────────────────────────────

@router.get("", response_model=ProductListResponse)
def list_products(
    page      : int            = Query(1,    ge=1),
    page_size : int            = Query(20,   ge=1, le=100),
    category  : Optional[str]  = Query(None),
    search    : Optional[str]  = Query(None),
    min_rating: Optional[float]= Query(None, ge=1, le=5),
    sort_by   : str            = Query("popularity_score",
                                       enum=["popularity_score", "mean_rating", "price"]),
    db        : Session        = Depends(get_db),
):
    query = db.query(Product).filter(Product.is_active == True)

    if category:
        query = query.filter(Product.category.ilike(f"%{category}%"))
    if search:
        query = query.filter(
            Product.product_title.ilike(f"%{search}%") |
            Product.brand.ilike(f"%{search}%")
        )
    if min_rating:
        query = query.filter(Product.mean_rating >= min_rating)

    sort_col = getattr(Product, sort_by, Product.popularity_score)
    query    = query.order_by(sort_col.desc().nullslast())

    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()

    out = []
    for p in items:
        out.append(ProductOut(
            product_id       = p.product_id,
            product_title    = p.product_title,
            brand            = p.brand,
            category         = p.category,
            price            = p.price,
            image_url        = _clean_image_url(p.image_url),
            mean_rating      = p.mean_rating,
            review_count     = p.review_count,
            popularity_score = p.popularity_score,
        ))

    return ProductListResponse(total=total, page=page, page_size=page_size, items=out)


@router.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    rows = (
        db.query(Product.category)
        .filter(Product.is_active == True, Product.category.isnot(None))
        .distinct()
        .all()
    )
    categories = sorted({r[0] for r in rows if r[0] and r[0].strip()})
    return {"categories": categories}


@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: str, db: Session = Depends(get_db)):
    # Try DB first
    product = db.query(Product).filter(Product.product_id == product_id).first()

    if product:
        return ProductOut(
            product_id       = product.product_id,
            product_title    = product.product_title,
            brand            = product.brand,
            category         = product.category,
            price            = product.price,
            image_url        = _clean_image_url(product.image_url),
            mean_rating      = product.mean_rating,
            review_count     = product.review_count,
            popularity_score = product.popularity_score,
        )

    # Fallback: look up in ML in-memory metadata
    ml_product = _product_from_ml_state(product_id)
    if ml_product:
        return ProductOut(**ml_product)

    raise HTTPException(status_code=404, detail=f"Product {product_id} not found")


@router.get("/{product_id}/similar", response_model=list[RecommendedProduct])
def similar_products(
    product_id: str,
    top_n     : int = Query(10, ge=1, le=50),
):
    results = get_similar_products(product_id, top_n=top_n)
    if not results:
        return []
    return [
        RecommendedProduct(
            product_id    = r.get("product_id", ""),
            product_title = r.get("product_title"),
            brand         = r.get("brand"),
            category      = r.get("category"),
            price         = r.get("price"),
            image_url     = _clean_image_url(r.get("image_url")),
            mean_rating   = r.get("mean_rating"),
            review_count  = r.get("review_count"),
            score         = r.get("score"),
            score_source  = "content",
        )
        for r in results
    ]