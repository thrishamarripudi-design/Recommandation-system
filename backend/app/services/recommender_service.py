"""
backend/app/services/recommender_service.py
Inference service layer for the hybrid recommendation engine.
Loaded once at FastAPI startup via load_all_models().

Fix applied: All float values are sanitised before JSON serialisation.
NaN / inf / -inf → None so FastAPI never crashes with
"ValueError: Out of range float values are not JSON compliant".
"""

import json
import math
import pickle
import logging
import numpy as np
import pandas as pd
import scipy.sparse as sp
from pathlib import Path
from sklearn.metrics.pairwise import linear_kernel

logger = logging.getLogger(__name__)

_state = {}


# ── Float sanitisation ────────────────────────────────────────────────────────

def _safe_float(value):
    """Convert a value to float, returning None for NaN / inf / non-numeric."""
    try:
        f = float(value)
        if math.isnan(f) or math.isinf(f):
            return None
        return f
    except (TypeError, ValueError):
        return None


def _sanitise_record(record: dict) -> dict:
    """
    Walk every value in a dict and replace any NaN / inf float with None.
    This prevents json.dumps from raising ValueError.
    """
    clean = {}
    for k, v in record.items():
        if isinstance(v, float):
            clean[k] = _safe_float(v)
        elif isinstance(v, (np.floating, np.integer)):
            # numpy scalar — convert to native Python type
            native = v.item()
            if isinstance(native, float) and (math.isnan(native) or math.isinf(native)):
                clean[k] = None
            else:
                clean[k] = native
        elif v is None or isinstance(v, (int, str, bool)):
            clean[k] = v
        else:
            # Fallback for anything else
            clean[k] = v
    return clean


def _sanitise_list(records: list) -> list:
    return [_sanitise_record(r) for r in records]


# ── Model loading ─────────────────────────────────────────────────────────────

def load_all_models(models_dir: str = "models", processed_dir: str = "processed"):
    global _state
    m = Path(models_dir)
    p = Path(processed_dir)

    logger.info("Loading recommendation models...")

    with open(m / "best_collab_model.pkl", "rb") as f:
        bundle = pickle.load(f)
    _state["collab_model"] = bundle["model"]
    _state["collab_name"]  = bundle["model_name"]
    _state["trainset"]     = bundle["model"].trainset

    with open(m / "tfidf_vectorizer.pkl", "rb") as f:
        tvec = pickle.load(f)
    _state["tfidf"]       = tvec["vectorizer"]
    _state["product_ids"] = tvec["product_ids"]
    _state["pid_to_idx"]  = tvec["pid_to_idx"]

    sim = sp.load_npz(m / "item_similarity_matrix.npz")
    _state["sim_matrix"] = sim if sim.shape[0] > 1 else None

    with open(m / "hybrid_config.json") as f:
        _state["config"] = json.load(f)

    # Load metadata and clean NaN values immediately on load
    item_meta = pd.read_csv(p / "item_metadata.csv")
    item_meta["combined_text"] = item_meta["combined_text"].fillna("unknown product")
    item_meta["image_url"]     = item_meta["image_url"].fillna("").astype(str)
    item_meta["product_title"] = item_meta["product_title"].fillna("").astype(str)
    item_meta["brand"]         = item_meta["brand"].fillna("").astype(str)
    item_meta["category"]      = item_meta["category"].fillna("").astype(str)

    # Replace inf / -inf with NaN then fill with sensible defaults
    item_meta = item_meta.replace([np.inf, -np.inf], np.nan)
    item_meta["mean_rating"]     = item_meta["mean_rating"].fillna(0.0)
    item_meta["review_count"]    = item_meta["review_count"].fillna(0).astype(int)
    item_meta["popularity_score"]= item_meta["popularity_score"].fillna(0.0) if "popularity_score" in item_meta.columns else 0.0
    item_meta["price"]           = item_meta["price"].where(pd.notna(item_meta["price"]), other=None)

    _state["item_metadata"] = item_meta
    _state["tfidf_matrix"]  = _state["tfidf"].transform(item_meta["combined_text"].tolist())

    interactions = pd.read_csv(p / "cleaned_interactions.csv")
    _state["user_seen"] = (
        interactions[interactions["split"] == "train"]
        .groupby("user_id")["product_id"].apply(set).to_dict()
    )
    _state["interactions"] = interactions

    pop = pd.read_csv(p / "popularity_baseline.csv")
    pop = pop.replace([np.inf, -np.inf], np.nan)
    pop["popularity_score"]    = pop["popularity_score"].fillna(0.0)
    pop["train_mean_rating"]   = pop["train_mean_rating"].fillna(0.0)
    pop["train_review_count"]  = pop["train_review_count"].fillna(0).astype(int)
    _state["popularity_base"]  = pop

    logger.info(f"Loaded {len(_state['product_ids']):,} products | model={_state['collab_name']}")


# ── Enrichment helper ─────────────────────────────────────────────────────────

def _enrich(pids: list, scores: dict = None) -> list:
    """
    Join product_ids with metadata columns and return sanitised list of dicts.
    scores dict maps product_id -> float score.
    """
    meta = _state["item_metadata"]
    cols = ["product_id", "product_title", "brand", "category",
            "price", "image_url", "mean_rating", "review_count"]
    # Only keep cols that exist
    cols = [c for c in cols if c in meta.columns]

    df = meta[meta["product_id"].isin(pids)][cols].copy()

    if scores:
        df["score"] = df["product_id"].map(scores)
        df["score"] = pd.to_numeric(df["score"], errors="coerce").fillna(0.0)
        df = df.sort_values("score", ascending=False)

    # Final NaN sweep before converting to dict
    df = df.replace([np.inf, -np.inf], np.nan)
    df["mean_rating"]  = df["mean_rating"].fillna(0.0)
    df["review_count"] = df["review_count"].fillna(0).astype(int)
    df["image_url"]    = df["image_url"].fillna("").astype(str)
    df["product_title"]= df["product_title"].fillna("").astype(str)
    df["brand"]        = df["brand"].fillna("").astype(str)
    df["category"]     = df["category"].fillna("").astype(str)

    records = df.to_dict(orient="records")
    return _sanitise_list(records)


# ── Public inference functions ────────────────────────────────────────────────

def get_popular_products(top_n: int = 10, category: str = None) -> list:
    df = _state["popularity_base"].copy()

    if category:
        cat_pids = _state["item_metadata"][
            _state["item_metadata"]["category"].str.contains(category, case=False, na=False)
        ]["product_id"].tolist()
        df = df[df["product_id"].isin(cat_pids)]

    top_pids  = df.head(top_n)["product_id"].tolist()
    score_map = dict(zip(df["product_id"], df["popularity_score"].fillna(0.0)))

    result = _enrich(top_pids, score_map)
    for r in result:
        r["score_source"] = "popularity"
    return result


def get_similar_products(product_id: str, top_n: int = 10) -> list:
    pid_to_idx   = _state["pid_to_idx"]
    product_ids  = _state["product_ids"]
    tfidf_matrix = _state["tfidf_matrix"]
    sim_matrix   = _state["sim_matrix"]

    if product_id not in pid_to_idx:
        logger.warning(f"Unknown product_id for similarity: {product_id}")
        return []

    idx = pid_to_idx[product_id]

    if sim_matrix is not None:
        row = np.asarray(sim_matrix[idx].todense()).flatten()
    else:
        row = linear_kernel(tfidf_matrix[idx], tfidf_matrix).flatten()

    row[idx] = 0.0
    # Replace any NaN/inf in similarity row
    row = np.nan_to_num(row, nan=0.0, posinf=0.0, neginf=0.0)

    top_idx  = np.argsort(row)[::-1][:top_n]
    top_pids = [product_ids[i] for i in top_idx]
    scores   = {product_ids[i]: float(row[i]) for i in top_idx}

    result = _enrich(top_pids, scores)
    for r in result:
        r["score_source"] = "content"
    return result


def get_user_recommendations(
    user_id: str,
    top_n: int = 10,
    alpha: float = None,
    n_candidates: int = 200
) -> list:
    if alpha is None:
        alpha = _state["config"]["default_alpha"]

    product_ids  = _state["product_ids"]
    pid_to_idx   = _state["pid_to_idx"]
    tfidf_matrix = _state["tfidf_matrix"]
    collab_model = _state["collab_model"]
    trainset     = _state["trainset"]
    interactions = _state["interactions"]

    seen       = _state["user_seen"].get(user_id, set())
    candidates = [pid for pid in product_ids if pid not in seen]

    # Check if user exists in CF model
    try:
        trainset.to_inner_uid(user_id)
        user_known = True
    except ValueError:
        user_known = False

    if not user_known or len(candidates) < top_n:
        logger.info(f"Popularity fallback for user={user_id}")
        return get_popular_products(top_n=top_n)

    # Sample candidates for speed
    if len(candidates) > n_candidates:
        np.random.seed(42)
        candidates = list(np.random.choice(candidates, n_candidates, replace=False))

    # CF scores — clamp to valid float
    cf_scores = {}
    for pid in candidates:
        try:
            est = collab_model.predict(user_id, pid).est
            cf_scores[pid] = est if (est is not None and not math.isnan(est) and not math.isinf(est)) else 3.0
        except Exception:
            cf_scores[pid] = 3.0

    # Content scores from user's top-3 rated items
    anchors = (
        interactions[
            (interactions["user_id"] == user_id) &
            (interactions["split"] == "train")
        ].nlargest(3, "rating")["product_id"].tolist()
    )

    content_scores = {pid: 0.0 for pid in candidates}
    for anchor in anchors:
        if anchor not in pid_to_idx:
            continue
        sim_row = linear_kernel(tfidf_matrix[pid_to_idx[anchor]], tfidf_matrix).flatten()
        sim_row = np.nan_to_num(sim_row, nan=0.0, posinf=0.0, neginf=0.0)
        for pid in candidates:
            if pid in pid_to_idx:
                content_scores[pid] += float(sim_row[pid_to_idx[pid]])

    if anchors:
        for pid in content_scores:
            content_scores[pid] /= len(anchors)

    # Normalise both arrays to [0, 1]
    cf_arr  = np.array([cf_scores[p]      for p in candidates], dtype=float)
    c_arr   = np.array([content_scores[p] for p in candidates], dtype=float)

    cf_arr  = np.nan_to_num(cf_arr,  nan=0.0, posinf=0.0, neginf=0.0)
    c_arr   = np.nan_to_num(c_arr,   nan=0.0, posinf=0.0, neginf=0.0)

    cf_min, cf_max = cf_arr.min(), cf_arr.max()
    c_min,  c_max  = c_arr.min(),  c_arr.max()

    cf_n = (cf_arr - cf_min) / (cf_max - cf_min + 1e-9)
    c_n  = (c_arr  - c_min)  / (c_max  - c_min  + 1e-9)

    hybrid = alpha * cf_n + (1.0 - alpha) * c_n
    hybrid = np.nan_to_num(hybrid, nan=0.0, posinf=0.0, neginf=0.0)

    top_idx  = np.argsort(hybrid)[::-1][:top_n]
    top_pids = [candidates[i] for i in top_idx]
    scores   = {candidates[i]: float(hybrid[i]) for i in top_idx}

    result = _enrich(top_pids, scores)
    for r in result:
        r["score_source"] = "hybrid"
    return result