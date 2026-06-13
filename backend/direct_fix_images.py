"""
direct_fix_images.py
====================
STANDALONE script — no FastAPI imports needed.
Directly patches SQLite database AND item_metadata.csv.

Run from your backend/ folder:
    cd backend
    python direct_fix_images.py

That's it. Then restart uvicorn.
"""

import re
import csv
import sys
import math
import sqlite3
import hashlib
import pandas as pd
from pathlib import Path
from urllib.parse import quote

# ── CONFIG — edit these if your paths are different ──────────────────────────
DB_PATH        = Path("rec_engine.db")           # SQLite DB file
META_CSV_PATH  = Path("../processed/item_metadata.csv")

# ── Search term builder ───────────────────────────────────────────────────────
OVERRIDES = {
    "kindle paperwhite" : "kindle paperwhite ereader",
    "kindle fire"       : "amazon fire tablet",
    "kindle"            : "kindle ereader reading",
    "echo dot"          : "amazon echo dot speaker",
    "echo show"         : "amazon echo show display",
    "echo"              : "amazon echo smart speaker",
    "fire tv"           : "streaming stick tv",
    "fire hd"           : "amazon fire tablet",
    "ipad pro"          : "apple ipad pro tablet",
    "ipad air"          : "apple ipad tablet",
    "ipad"              : "apple ipad tablet",
    "iphone"            : "apple iphone smartphone",
    "macbook pro"       : "apple macbook laptop",
    "macbook"           : "laptop computer apple",
    "airpods"           : "apple airpods earbuds",
    "galaxy tab"        : "samsung galaxy tablet",
    "galaxy"            : "samsung galaxy smartphone",
    "headphone"         : "over ear headphones music",
    "earphone"          : "in ear earphones",
    "earbud"            : "wireless earbuds",
    "bluetooth speaker" : "portable bluetooth speaker",
    "soundbar"          : "home theater soundbar",
    "speaker"           : "bluetooth speaker audio",
    "laptop"            : "laptop computer notebook",
    "notebook"          : "laptop notebook computer",
    "chromebook"        : "chromebook laptop",
    "desktop"           : "desktop computer tower",
    "monitor"           : "computer monitor display",
    "keyboard"          : "mechanical keyboard typing",
    "mouse"             : "wireless computer mouse",
    "webcam"            : "webcam video camera",
    "printer"           : "office inkjet printer",
    "scanner"           : "document scanner office",
    "router"            : "wifi router networking",
    "modem"             : "cable modem internet",
    "hard drive"        : "external hard drive storage",
    "ssd"               : "solid state drive storage",
    "flash drive"       : "usb flash drive",
    "memory card"       : "sd memory card",
    "charger"           : "phone charger usb cable",
    "power bank"        : "portable battery bank",
    "camera"            : "digital camera photography",
    "gopro"             : "action camera adventure",
    "drone"             : "drone quadcopter flying",
    "smartwatch"        : "smartwatch fitness wearable",
    "fitness tracker"   : "fitness tracker band health",
    "smart tv"          : "smart television 4k",
    "television"        : "flat screen television",
    "projector"         : "home projector cinema",
    "gaming"            : "gaming setup controller",
    "playstation"       : "playstation gaming console",
    "xbox"              : "xbox gaming console",
    "nintendo"          : "nintendo switch gaming",
    "microphone"        : "studio microphone recording",
    "tripod"            : "camera tripod photography",
    "case"              : "phone protective case",
    "screen protector"  : "phone screen protector",
    "cable"             : "charging cable usb",
    "hub"               : "usb hub multiport",
    "adapter"           : "usb adapter connector",
}

STOP_WORDS = {
    "with","and","the","for","from","inch","pack","set","new","best","top",
    "pro","plus","max","ultra","series","edition","version","model","type",
    "black","white","silver","gold","blue","red","gray","grey","green",
    "amazon","google","apple","samsung","sony","lg","hp","dell","asus",
    "acer","lenovo","microsoft","logitech","anker","bose","jbl","beats",
    "gen","gb","tb","mb","ghz","mhz","watt","hz","inch","cm","mm",
    "pack","count","piece","lot","bundle","kit","set","pair","unit",
}


def get_search_term(title: str, category: str) -> str:
    tl = str(title or "").lower().strip()
    cl = str(category or "").lower().strip()

    # Check overrides — longest match first
    for trigger, term in sorted(OVERRIDES.items(), key=lambda x: -len(x[0])):
        if trigger in tl:
            return term

    # Extract keywords from title
    words    = re.sub(r'[^a-z0-9 ]', ' ', tl).split()
    keywords = [w for w in words if len(w) > 2 and w not in STOP_WORDS][:4]

    # Pad with category words if needed
    if len(keywords) < 2:
        cwords = [w for w in re.sub(r'[^a-z ]', ' ', cl).split()
                  if len(w) > 2 and w not in STOP_WORDS]
        keywords = (cwords + keywords)[:4]

    return " ".join(keywords) if keywords else "product technology"


def make_image_url(product_id: str, title: str, category: str) -> str:
    term = get_search_term(title, category)
    # Unique sig from product_id hash → different photo per product
    sig  = int(hashlib.md5(str(product_id).encode()).hexdigest(), 16) % 10_000_000
    return f"https://source.unsplash.com/400x300/?{quote(term)}&sig={sig}"


# ── STEP 1: Update item_metadata.csv ─────────────────────────────────────────

print("=" * 60)
print("STEP 1 — Updating item_metadata.csv")
print("=" * 60)

if not META_CSV_PATH.exists():
    print(f"ERROR: {META_CSV_PATH} not found")
    sys.exit(1)

meta = pd.read_csv(META_CSV_PATH)
print(f"Loaded {len(meta)} rows from {META_CSV_PATH}")

urls = []
for _, row in meta.iterrows():
    pid   = str(row.get("product_id", ""))
    title = str(row.get("product_title", ""))
    cat   = str(row.get("category", ""))
    urls.append(make_image_url(pid, title, cat))

meta["image_url"] = urls
meta.to_csv(META_CSV_PATH, index=False)

print(f"\nAssigned {len(urls)} unique image URLs")
print(f"\nSample:")
for _, row in meta[["product_id","product_title","category","image_url"]].head(8).iterrows():
    term = get_search_term(str(row["product_title"]), str(row["category"]))
    print(f"  [{str(row['category'])[:15]:15s}] {str(row['product_title'])[:40]:40s}")
    print(f"    search='{term}'")
    print(f"    url   ={row['image_url']}")

print(f"\n✅ item_metadata.csv updated")


# ── STEP 2: Update SQLite database directly ───────────────────────────────────

print()
print("=" * 60)
print("STEP 2 — Updating SQLite database directly")
print("=" * 60)

# Find the DB file
db_path = None
search_paths = [
    Path("rec_engine.db"),
    Path("./rec_engine.db"),
    Path("../backend/rec_engine.db"),
    Path("rec_engine.sqlite"),
    Path("database.db"),
]
for p in search_paths:
    if p.exists():
        db_path = p
        break

if db_path is None:
    # Search current directory and parent
    for p in list(Path(".").glob("*.db")) + list(Path("..").glob("*.db")):
        db_path = p
        break

if db_path is None:
    print("ERROR: Could not find SQLite database file (.db)")
    print("Searched:", [str(p) for p in search_paths])
    print("\nitem_metadata.csv has been updated.")
    print("Run: python seed_data.py --reset    to reload the database")
    sys.exit(0)

print(f"Found database: {db_path}")

conn = sqlite3.connect(db_path)
cur  = conn.cursor()

# Check what table/column names exist
cur.execute("SELECT name FROM sqlite_master WHERE type='table'")
tables = [r[0] for r in cur.fetchall()]
print(f"Tables: {tables}")

# Find the products table
products_table = None
for t in tables:
    if "product" in t.lower():
        products_table = t
        break
if products_table is None and tables:
    products_table = tables[0]

print(f"Using table: {products_table}")

# Show columns
cur.execute(f"PRAGMA table_info({products_table})")
cols = [r[1] for r in cur.fetchall()]
print(f"Columns: {cols}")

# Check current state
cur.execute(f"SELECT COUNT(*) FROM {products_table}")
total = cur.fetchone()[0]
cur.execute(f"SELECT COUNT(*) FROM {products_table} WHERE image_url IS NOT NULL AND image_url != ''")
has_img_before = cur.fetchone()[0]
print(f"\nRows in DB       : {total}")
print(f"With image (now) : {has_img_before}")

# Build product_id → image_url map from CSV
img_map = dict(zip(
    meta["product_id"].astype(str),
    meta["image_url"].astype(str)
))

# Update every product
updated = 0
missing = 0
for pid, url in img_map.items():
    cur.execute(
        f"UPDATE {products_table} SET image_url = ? WHERE product_id = ?",
        (url, pid)
    )
    if cur.rowcount > 0:
        updated += 1
    else:
        missing += 1

conn.commit()

# Verify
cur.execute(f"SELECT COUNT(*) FROM {products_table} WHERE image_url IS NOT NULL AND image_url != ''")
has_img_after = cur.fetchone()[0]

print(f"\nUpdated rows     : {updated}")
print(f"Not in DB        : {missing}")
print(f"With image (now) : {has_img_after} / {total}")

# Show sample from DB
print("\nSample from database:")
cur.execute(f"SELECT product_id, product_title, image_url FROM {products_table} LIMIT 5")
for row in cur.fetchall():
    pid, title, url = row
    print(f"  {str(pid):15s}  {str(title)[:35]:35s}  {str(url)[:60]}")

conn.close()

print()
print("=" * 60)
print("✅ ALL DONE")
print("=" * 60)
print()
print("1. item_metadata.csv — UPDATED")
print("2. SQLite database   — UPDATED")
print()
print("Now restart uvicorn:")
print("  uvicorn app.main:app --reload --port 8000")
print()
print("Every product now has a unique image from Unsplash.")