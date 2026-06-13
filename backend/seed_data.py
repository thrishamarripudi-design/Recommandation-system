"""
backend/seed_data.py  (updated)

Reads item_metadata.csv and seeds the SQLite products table.
Correctly extracts image URLs from Amazon's list format.

Usage:
    python seed_data.py                 # Import all products
    python seed_data.py --limit 5000    # Import first 5000
    python seed_data.py --reset         # Wipe table then re-import all
"""

import sys
import ast
import math
import re
import argparse
import numpy as np
import pandas as pd
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from app.database import SessionLocal, engine, Base
from app.models.models import Product

PROCESSED_DIR = Path("../processed")


# ── Sanitisation helpers ──────────────────────────────────────────────────────

def safe_float(val):
    try:
        f = float(val)
        return None if (math.isnan(f) or math.isinf(f)) else f
    except (TypeError, ValueError):
        return None

def safe_int(val, default=0):
    try:
        f = float(val)
        return default if (math.isnan(f) or math.isinf(f)) else int(f)
    except (TypeError, ValueError):
        return default

def safe_str(val, max_len=None):
    if val is None or (isinstance(val, float) and math.isnan(val)):
        return None
    s = str(val).strip()
    if s in ("", "nan", "None", "NaN"):
        return None
    return s[:max_len] if max_len else s

def extract_image_url(raw):
    """Extract first valid URL from Amazon's image_url column (handles list strings)."""
    if raw is None or (isinstance(raw, float)):
        return None
    s = str(raw).strip()
    if s in ("", "nan", "None", "NaN", "null", "[]"):
        return None
    # Python/JSON list format: "['url1','url2']"
    if s.startswith("["):
        try:
            items = ast.literal_eval(s)
            if isinstance(items, list) and items:
                s = str(items[0]).strip().strip("'\" ")
        except (ValueError, SyntaxError):
            match = re.search(r'https?://[^\s\'">,\]]+', s)
            s = match.group(0) if match else ""
    s = s.strip("'\" ")
    if not s.startswith("http://") and not s.startswith("https://"):
        return None
    s = re.sub(r'[,;"\'\]>]+$', '', s).strip()
    return s or None


# ── Main seeding function ─────────────────────────────────────────────────────

def seed_products(limit=None, reset=False):
    meta_path = PROCESSED_DIR / "item_metadata.csv"
    pop_path  = PROCESSED_DIR / "popularity_baseline.csv"

    if not meta_path.exists():
        print(f"ERROR: {meta_path} not found. Run notebooks 1-3 first.")
        sys.exit(1)

    print(f"Loading {meta_path}...")
    meta = pd.read_csv(meta_path, low_memory=False)
    meta = meta.replace([np.inf, -np.inf], np.nan)
    print(f"  Raw rows: {len(meta):,}")

    # Merge popularity scores
    if pop_path.exists():
        pop  = pd.read_csv(pop_path)[["product_id","popularity_score","train_mean_rating","train_review_count"]]
        pop  = pop.replace([np.inf, -np.inf], np.nan)
        meta = meta.merge(pop, on="product_id", how="left")

    # Ensure required columns exist
    for col, default in [("mean_rating",0.0),("review_count",0),("popularity_score",0.0),("image_url",None)]:
        if col not in meta.columns:
            meta[col] = default

    # Use train stats as fallback
    if meta["mean_rating"].isna().all() and "train_mean_rating" in meta.columns:
        meta["mean_rating"] = meta["train_mean_rating"]
    if meta["review_count"].isna().all() and "train_review_count" in meta.columns:
        meta["review_count"] = meta["train_review_count"]

    if limit:
        meta = meta.head(limit)

    print(f"  Products to process: {len(meta):,}")

    # Create tables
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        if reset:
            deleted = db.query(Product).delete()
            db.commit()
            print(f"  Reset: deleted {deleted:,} existing rows.")

        existing_ids = {r[0] for r in db.query(Product.product_id).all()}
        print(f"  Already in DB: {len(existing_ids):,}")

        new_products = []
        skipped = 0
        images_found = 0

        for _, row in meta.iterrows():
            pid = safe_str(row.get("product_id"))
            if not pid or pid in existing_ids:
                skipped += 1
                continue

            img = extract_image_url(row.get("image_url"))
            if img:
                images_found += 1

            new_products.append(Product(
                product_id       = pid,
                product_title    = safe_str(row.get("product_title"), max_len=500),
                brand            = safe_str(row.get("brand"),         max_len=200),
                category         = safe_str(row.get("category"),      max_len=200),
                price            = safe_float(row.get("price")),
                image_url        = img,
                mean_rating      = safe_float(row.get("mean_rating"))      or 0.0,
                review_count     = safe_int(row.get("review_count"),   0),
                popularity_score = safe_float(row.get("popularity_score")) or 0.0,
            ))

            if len(new_products) >= 500:
                db.bulk_save_objects(new_products)
                db.commit()
                existing_ids.update(p.product_id for p in new_products)
                print(f"  Batch inserted. Running total: {len(existing_ids):,}")
                new_products = []

        if new_products:
            db.bulk_save_objects(new_products)
            db.commit()

        final_count = db.query(Product).count()
        print(f"\n✅ Seed complete.")
        print(f"   Total in DB     : {final_count:,}")
        print(f"   Skipped         : {skipped:,}")
        print(f"   With image URL  : {images_found:,}")

        if images_found == 0:
            print("\n⚠️  No image URLs found. Check your dataset:")
            print("   - Column may be named 'imageURL', 'imUrl', or 'images'")
            print("   - Run: python seed_data.py --reset  after fixing Notebook 1 RENAME_MAP")

    except Exception as e:
        db.rollback()
        print(f"ERROR: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=None)
    parser.add_argument("--reset", action="store_true")
    args = parser.parse_args()
    seed_products(limit=args.limit, reset=args.reset)