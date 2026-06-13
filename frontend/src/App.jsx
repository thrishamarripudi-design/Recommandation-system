/**
 * COMPLETE FRONTEND — E-Commerce Recommendation Engine
 *
 * File layout this file represents:
 *   src/services/api.js           (Axios instance)
 *   src/context/AuthContext.jsx
 *   src/components/*              (Navbar, ProductCard, StarRating, etc.)
 *   src/pages/*                   (Login, Signup, Home, ProductList, ProductDetail,
 *                                  Profile, Checkout, PaymentStatus, TransactionHistory)
 *   src/router/AppRouter.jsx
 *   src/App.jsx
 *
 * Run:  npm create vite@latest frontend -- --template react
 *       cd frontend && npm install axios react-router-dom
 *       Replace src/ with these files.
 */

// ─────────────────────────────────────────────────────────────────────────────
// src/services/api.js
// ─────────────────────────────────────────────────────────────────────────────
/*
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

export const authService = {
  signup: (data)  => api.post('/auth/signup', data),
  login:  (data)  => api.post('/auth/login',  data),
  logout: ()      => api.post('/auth/logout'),
};

export const productService = {
  list:       (params) => api.get('/products',           { params }),
  detail:     (id)     => api.get(`/products/${id}`),
  similar:    (id, n)  => api.get(`/products/${id}/similar`, { params: { top_n: n } }),
  categories: ()       => api.get('/products/categories'),
};

export const recommendationService = {
  forMe:   (top_n) => api.get('/recommendations/me',      { params: { top_n } }),
  popular: (top_n, category) => api.get('/recommendations/popular', { params: { top_n, category } }),
};

export const paymentService = {
  createOrder: (data)    => api.post('/payments/orders',  data),
  verify:      (data)    => api.post('/payments/verify',  data),
  history:     ()        => api.get('/payments/history'),
};

export const userService = {
  profile:          ()     => api.get('/users/me'),
  recordInteraction:(data) => api.post('/users/me/interactions', data),
  interactions:     ()     => api.get('/users/me/interactions'),
};
*/

// ─────────────────────────────────────────────────────────────────────────────
// The full single-page React app (for this artifact preview)
// Uses in-memory mock data so you can view layout without a live backend.
// Replace fetch calls with the service functions above in production.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, createContext, useContext, useCallback } from "react";

// ── Mock data ──────────────────────────────────────────────────────────────────
const MOCK_PRODUCTS = Array.from({ length: 24 }, (_, i) => ({
  product_id: `B0${String(i + 1).padStart(8, '0')}`,
  product_title: [
    "Wireless Noise-Cancelling Headphones Pro",
    "4K Ultra HD Smart TV 55 inch",
    "Stainless Steel Pressure Cooker 5L",
    "Running Shoes Lightweight Breathable",
    "Bamboo Cutting Board Set of 3",
    "USB-C Hub 7-in-1 Multiport Adapter",
    "Yoga Mat Non-Slip Premium",
    "Coffee Maker with Thermal Carafe",
    "Electric Toothbrush with Timer",
    "Portable Bluetooth Speaker Waterproof",
    "Air Purifier HEPA Filter 300 sq ft",
    "Smart Watch with Health Tracking",
  ][i % 12] + (i >= 12 ? " V2" : ""),
  brand: ["Sony", "Samsung", "Instant Pot", "Nike", "Oxo", "Anker", "Liforme", "Breville", "Oral-B", "JBL", "Levoit", "Fitbit"][i % 12],
  category: ["Electronics", "Electronics", "Kitchen", "Sports", "Kitchen", "Electronics", "Sports", "Kitchen", "Health", "Electronics", "Home", "Electronics"][i % 12],
  price: [79.99, 499.99, 59.99, 89.99, 34.99, 49.99, 95.00, 149.99, 69.99, 129.99, 199.99, 249.99][i % 12],
  image_url: "",
  mean_rating: (3.5 + Math.random() * 1.5).toFixed(1) * 1,
  review_count: Math.floor(100 + Math.random() * 4000),
  popularity_score: (Math.random() * 50).toFixed(2) * 1,
  hybrid_score: (Math.random()).toFixed(3) * 1,
  score_source: i % 3 === 0 ? "popularity" : "hybrid",
}));

const CATEGORIES = ["All", "Electronics", "Kitchen", "Sports", "Home", "Health"];

// ── Auth Context ───────────────────────────────────────────────────────────────
const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
  });

  const login = (userData, token) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
  };
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Components ─────────────────────────────────────────────────────────────────
function StarRating({ rating, size = 14 }) {
  return (
    <span style={{ color: "#f59e0b", fontSize: size }}>
      {"★".repeat(Math.round(rating || 0))}{"☆".repeat(5 - Math.round(rating || 0))}
      <span style={{ color: "#6b7280", fontSize: size - 2, marginLeft: 4 }}>{(rating || 0).toFixed(1)}</span>
    </span>
  );
}

function ProductImage({ src, alt, height = 180 }) {
  const [errored, setErrored] = useState(false);
  if (!src || errored) {
    return (
      <div style={{
        height, background: "linear-gradient(135deg,#e0e7ff,#f0fdf4)",
        display: "flex", alignItems: "center", justifyContent: "center",
        borderRadius: 8, fontSize: 40
      }}>🛍️</div>
    );
  }
  return (
    <img src={src} alt={alt} onError={() => setErrored(true)}
      style={{ width: "100%", height, objectFit: "cover", borderRadius: 8 }} />
  );
}

function Badge({ label, color = "#dbeafe", textColor = "#1d4ed8" }) {
  return (
    <span style={{
      background: color, color: textColor, borderRadius: 12,
      padding: "2px 10px", fontSize: 11, fontWeight: 600
    }}>{label}</span>
  );
}

function ProductCard({ product, onBuy, onClick }) {
  const sourceColors = {
    hybrid: ["#d1fae5", "#065f46"],
    content: ["#ede9fe", "#5b21b6"],
    popularity: ["#fef3c7", "#92400e"],
  };
  const [bg, tc] = sourceColors[product.score_source] || ["#f3f4f6", "#374151"];

  return (
    <div onClick={onClick} style={{
      border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden",
      background: "#fff", cursor: "pointer", transition: "all 0.2s",
      boxShadow: "0 1px 3px rgba(0,0,0,.07)"
    }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,.12)"}
      onMouseLeave={e => e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,.07)"}
    >
      <div style={{ padding: "12px 12px 0" }}>
        <ProductImage src={product.image_url} alt={product.product_title} height={160} />
      </div>
      <div style={{ padding: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
          <Badge label={product.category || "Product"} />
          {product.score_source && <Badge label={product.score_source} color={bg} textColor={tc} />}
        </div>
        <div style={{ fontWeight: 600, fontSize: 14, color: "#111827", lineHeight: 1.4, marginBottom: 4,
                       overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
          {product.product_title}
        </div>
        <div style={{ color: "#6b7280", fontSize: 12, marginBottom: 6 }}>{product.brand}</div>
        <StarRating rating={product.mean_rating} />
        <div style={{ color: "#6b7280", fontSize: 11, marginTop: 2 }}>
          ({(product.review_count || 0).toLocaleString()} reviews)
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>
            ₹{product.price ? (product.price * 83).toFixed(0) : "—"}
          </span>
          <button onClick={e => { e.stopPropagation(); onBuy(product); }}
            style={{
              background: "#4f46e5", color: "#fff", border: "none", borderRadius: 8,
              padding: "8px 14px", fontSize: 13, cursor: "pointer", fontWeight: 600
            }}>Buy Now</button>
        </div>
      </div>
    </div>
  );
}

function Navbar({ page, setPage }) {
  const { user, logout } = useAuth();
  return (
    <nav style={{
      background: "#111827", color: "#fff", padding: "0 24px",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      height: 60, position: "sticky", top: 0, zIndex: 100
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
        <span onClick={() => setPage("home")} style={{ fontWeight: 800, fontSize: 20, cursor: "pointer", color: "#818cf8" }}>
          🛒 ShopRec
        </span>
        {user && (
          <>
            {[["home","Home"],["products","Products"],["profile","Profile"],["history","History"]].map(([p, label]) => (
              <span key={p} onClick={() => setPage(p)}
                style={{ cursor: "pointer", fontSize: 14, color: page === p ? "#818cf8" : "#d1d5db",
                           fontWeight: page === p ? 700 : 400 }}>{label}</span>
            ))}
          </>
        )}
      </div>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        {user ? (
          <>
            <span style={{ fontSize: 13, color: "#9ca3af" }}>Hi, {user.username}</span>
            <button onClick={logout} style={{
              background: "transparent", color: "#f87171", border: "1px solid #f87171",
              borderRadius: 8, padding: "6px 14px", cursor: "pointer", fontSize: 13
            }}>Logout</button>
          </>
        ) : (
          <>
            <button onClick={() => setPage("login")} style={{
              background: "transparent", color: "#d1d5db", border: "1px solid #374151",
              borderRadius: 8, padding: "6px 14px", cursor: "pointer", fontSize: 13
            }}>Login</button>
            <button onClick={() => setPage("signup")} style={{
              background: "#4f46e5", color: "#fff", border: "none",
              borderRadius: 8, padding: "6px 14px", cursor: "pointer", fontSize: 13, fontWeight: 600
            }}>Sign Up</button>
          </>
        )}
      </div>
    </nav>
  );
}

// ── Pages ──────────────────────────────────────────────────────────────────────
function LoginPage({ setPage }) {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true); setError("");
    await new Promise(r => setTimeout(r, 600));
    if (form.email && form.password) {
      login({ username: form.email.split("@")[0], email: form.email, id: 1 }, "mock_jwt_token");
      setPage("home");
    } else {
      setError("Please enter email and password.");
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "calc(100vh - 60px)", background: "#f9fafb", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "#fff", borderRadius: 16, padding: 40, width: 380, boxShadow: "0 4px 24px rgba(0,0,0,.1)" }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 26, fontWeight: 800 }}>Welcome back</h2>
        <p style={{ color: "#6b7280", marginBottom: 28, fontSize: 14 }}>Sign in to get personalised recommendations</p>
        {error && <div style={{ background: "#fee2e2", color: "#dc2626", padding: "10px 14px", borderRadius: 8, marginBottom: 16, fontSize: 13 }}>{error}</div>}
        {[["Email", "email", "email"], ["Password", "password", "password"]].map(([label, key, type]) => (
          <div key={key} style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>{label}</label>
            <input type={type} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })}
              style={{ width: "100%", padding: "10px 14px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14, boxSizing: "border-box" }} />
          </div>
        ))}
        <button onClick={handleSubmit} disabled={loading} style={{
          width: "100%", background: "#4f46e5", color: "#fff", border: "none",
          borderRadius: 8, padding: "12px", fontSize: 15, fontWeight: 700, cursor: "pointer", marginTop: 8
        }}>{loading ? "Signing in…" : "Sign In"}</button>
        <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "#6b7280" }}>
          No account? <span onClick={() => setPage("signup")} style={{ color: "#4f46e5", cursor: "pointer", fontWeight: 600 }}>Sign up</span>
        </p>
      </div>
    </div>
  );
}

function SignupPage({ setPage }) {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", username: "", password: "", full_name: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 700));
    login({ username: form.username, email: form.email, id: 2, full_name: form.full_name }, "mock_jwt_token");
    setPage("home");
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "calc(100vh - 60px)", background: "#f9fafb", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "#fff", borderRadius: 16, padding: 40, width: 420, boxShadow: "0 4px 24px rgba(0,0,0,.1)" }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 26, fontWeight: 800 }}>Create account</h2>
        <p style={{ color: "#6b7280", marginBottom: 28, fontSize: 14 }}>Start discovering personalised product recommendations</p>
        {[["Full Name", "full_name", "text"], ["Username", "username", "text"],
          ["Email", "email", "email"], ["Password", "password", "password"]].map(([label, key, type]) => (
          <div key={key} style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: "#374151", display: "block", marginBottom: 5 }}>{label}</label>
            <input type={type} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })}
              style={{ width: "100%", padding: "10px 14px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14, boxSizing: "border-box" }} />
          </div>
        ))}
        <button onClick={handleSubmit} disabled={loading} style={{
          width: "100%", background: "#4f46e5", color: "#fff", border: "none",
          borderRadius: 8, padding: "12px", fontSize: 15, fontWeight: 700, cursor: "pointer", marginTop: 8
        }}>{loading ? "Creating…" : "Create Account"}</button>
        <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "#6b7280" }}>
          Already have an account? <span onClick={() => setPage("login")} style={{ color: "#4f46e5", cursor: "pointer", fontWeight: 600 }}>Log in</span>
        </p>
      </div>
    </div>
  );
}

function RecommendationRow({ title, products, onBuy, onClickProduct, badgeColor, badgeText }) {
  return (
    <div style={{ marginBottom: 40 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>{title}</h2>
        {badgeText && <Badge label={badgeText} color={badgeColor || "#dbeafe"} textColor="#1d4ed8" />}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
        {products.map(p => (
          <ProductCard key={p.product_id} product={p} onBuy={onBuy} onClick={() => onClickProduct(p)} />
        ))}
      </div>
    </div>
  );
}

function HomePage({ setPage, setSelectedProduct }) {
  const { user } = useAuth();
  const personalised = MOCK_PRODUCTS.slice(0, 6).map(p => ({ ...p, score_source: "hybrid" }));
  const popular      = MOCK_PRODUCTS.slice(6, 12).map(p => ({ ...p, score_source: "popularity" }));
  const trending     = MOCK_PRODUCTS.slice(12, 18).map(p => ({ ...p, score_source: "content" }));

  const handleBuy = (product) => { setSelectedProduct(product); setPage("checkout"); };
  const handleClick = (product) => { setSelectedProduct(product); setPage("detail"); };

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px" }}>
      {/* Hero */}
      <div style={{
        background: "linear-gradient(135deg,#4f46e5,#7c3aed)", borderRadius: 16,
        padding: "40px 48px", color: "#fff", marginBottom: 40
      }}>
        <h1 style={{ margin: "0 0 8px", fontSize: 32, fontWeight: 800 }}>
          {user ? `Welcome back, ${user.username} 👋` : "Discover Products You'll Love"}
        </h1>
        <p style={{ margin: 0, fontSize: 16, opacity: .85 }}>
          {user ? "Your personalised recommendations are ready." : "Sign in to get AI-powered recommendations."}
        </p>
      </div>

      {user && <RecommendationRow title="Recommended For You" products={personalised}
        onBuy={handleBuy} onClickProduct={handleClick} badgeText="AI Powered" badgeColor="#d1fae5" />}
      <RecommendationRow title="Trending Now" products={popular}
        onBuy={handleBuy} onClickProduct={handleClick} badgeText="Popular" badgeColor="#fef3c7" />
      <RecommendationRow title="You Might Also Like" products={trending}
        onBuy={handleBuy} onClickProduct={handleClick} />
    </div>
  );
}

function ProductListPage({ setPage, setSelectedProduct }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("popularity_score");

  const filtered = MOCK_PRODUCTS
    .filter(p => category === "All" || p.category === category)
    .filter(p => !search || p.product_title.toLowerCase().includes(search.toLowerCase()) || p.brand.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (b[sort] || 0) - (a[sort] || 0));

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px" }}>
      <h1 style={{ margin: "0 0 24px", fontWeight: 800 }}>All Products</h1>
      {/* Filters */}
      <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search products or brands…"
          style={{ flex: 1, minWidth: 220, padding: "10px 14px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14 }} />
        <select value={category} onChange={e => setCategory(e.target.value)}
          style={{ padding: "10px 14px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14 }}>
          {CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
        <select value={sort} onChange={e => setSort(e.target.value)}
          style={{ padding: "10px 14px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14 }}>
          <option value="popularity_score">Most Popular</option>
          <option value="mean_rating">Highest Rated</option>
          <option value="price">Price</option>
        </select>
      </div>
      <p style={{ color: "#6b7280", fontSize: 13, marginBottom: 20 }}>{filtered.length} products found</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 20 }}>
        {filtered.map(p => (
          <ProductCard key={p.product_id} product={p}
            onBuy={(prod) => { setSelectedProduct(prod); setPage("checkout"); }}
            onClick={() => { setSelectedProduct(p); setPage("detail"); }} />
        ))}
      </div>
    </div>
  );
}

function ProductDetailPage({ product, setPage, setSelectedProduct }) {
  if (!product) return <div style={{ padding: 40 }}>No product selected.</div>;
  const similar = MOCK_PRODUCTS.filter(p => p.category === product.category && p.product_id !== product.product_id).slice(0, 6);

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 24px" }}>
      <button onClick={() => setPage("products")} style={{
        background: "none", border: "1px solid #d1d5db", borderRadius: 8,
        padding: "8px 16px", cursor: "pointer", marginBottom: 24, fontSize: 13
      }}>← Back</button>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40, marginBottom: 48 }}>
        <ProductImage src={product.image_url} alt={product.product_title} height={340} />
        <div>
          <Badge label={product.category} />
          <h1 style={{ margin: "14px 0 8px", fontSize: 24, fontWeight: 800, lineHeight: 1.3 }}>{product.product_title}</h1>
          <p style={{ color: "#6b7280", marginBottom: 12 }}>{product.brand}</p>
          <StarRating rating={product.mean_rating} size={18} />
          <p style={{ color: "#6b7280", fontSize: 13, marginTop: 4 }}>{(product.review_count || 0).toLocaleString()} reviews</p>
          <div style={{ fontSize: 32, fontWeight: 800, color: "#111827", margin: "20px 0" }}>
            ₹{product.price ? (product.price * 83).toFixed(0) : "—"}
          </div>
          <button onClick={() => { setSelectedProduct(product); setPage("checkout"); }} style={{
            background: "#4f46e5", color: "#fff", border: "none", borderRadius: 10,
            padding: "14px 32px", fontSize: 16, fontWeight: 700, cursor: "pointer", width: "100%"
          }}>Buy Now — UPI / Card</button>
          <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: 14, marginTop: 16 }}>
            <span style={{ color: "#15803d", fontWeight: 600, fontSize: 13 }}>✓ AI Recommended based on your preferences</span>
          </div>
        </div>
      </div>
      {/* Similar items */}
      <h2 style={{ fontWeight: 700, marginBottom: 20 }}>Similar Products</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
        {similar.map(p => (
          <ProductCard key={p.product_id} product={{ ...p, score_source: "content" }}
            onBuy={(prod) => { setSelectedProduct(prod); setPage("checkout"); }}
            onClick={() => setSelectedProduct(p)} />
        ))}
      </div>
    </div>
  );
}

function CheckoutPage({ product, setPage }) {
  const [upiVpa, setUpiVpa] = useState("");
  const [loading, setLoading] = useState(false);
  const [paymentState, setPaymentState] = useState(null); // null | "success" | "failed"

  if (!product) return <div style={{ padding: 40 }}>No product selected.</div>;
  const priceINR = product.price ? (product.price * 83).toFixed(0) : 0;

  const handlePay = async (simulate) => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    setPaymentState(simulate);
    setLoading(false);
  };

  if (paymentState) {
    return (
      <div style={{ minHeight: "calc(100vh - 60px)", background: "#f9fafb", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ background: "#fff", borderRadius: 16, padding: 48, textAlign: "center", maxWidth: 400, boxShadow: "0 4px 24px rgba(0,0,0,.1)" }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>{paymentState === "success" ? "✅" : "❌"}</div>
          <h2 style={{ margin: "0 0 8px", fontWeight: 800 }}>
            {paymentState === "success" ? "Payment Successful!" : "Payment Failed"}
          </h2>
          <p style={{ color: "#6b7280", marginBottom: 8 }}>{product.product_title}</p>
          <p style={{ fontWeight: 700, fontSize: 20, marginBottom: 24 }}>₹{priceINR}</p>
          {paymentState === "success" && (
            <div style={{ background: "#f0fdf4", borderRadius: 8, padding: 12, marginBottom: 20, fontSize: 13, color: "#15803d" }}>
              Order ID: ORD-{Math.random().toString(36).substring(2, 10).toUpperCase()}
            </div>
          )}
          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => setPage("home")} style={{
              flex: 1, background: "#4f46e5", color: "#fff", border: "none",
              borderRadius: 8, padding: "12px", cursor: "pointer", fontWeight: 600
            }}>Go Home</button>
            <button onClick={() => setPage("history")} style={{
              flex: 1, background: "#fff", color: "#4f46e5", border: "1px solid #4f46e5",
              borderRadius: 8, padding: "12px", cursor: "pointer", fontWeight: 600
            }}>View History</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 560, margin: "40px auto", padding: "0 24px" }}>
      <h1 style={{ fontWeight: 800, marginBottom: 24 }}>Checkout</h1>
      {/* Order summary */}
      <div style={{ background: "#fff", borderRadius: 12, padding: 24, border: "1px solid #e5e7eb", marginBottom: 20 }}>
        <h3 style={{ margin: "0 0 16px", fontWeight: 700 }}>Order Summary</h3>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <ProductImage src={product.image_url} alt={product.product_title} height={80} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{product.product_title}</div>
            <div style={{ color: "#6b7280", fontSize: 12 }}>{product.brand}</div>
            <div style={{ fontWeight: 800, fontSize: 18, marginTop: 8 }}>₹{priceINR}</div>
          </div>
        </div>
      </div>

      {/* UPI Payment */}
      <div style={{ background: "#fff", borderRadius: 12, padding: 24, border: "1px solid #e5e7eb", marginBottom: 20 }}>
        <h3 style={{ margin: "0 0 6px", fontWeight: 700 }}>Pay with UPI</h3>
        <p style={{ color: "#6b7280", fontSize: 13, marginBottom: 16 }}>
          🏦 Sandbox mode — no real money is charged. Use any UPI VPA.
        </p>
        <label style={{ fontSize: 13, fontWeight: 600, display: "block", marginBottom: 6 }}>UPI VPA (e.g. user@upi)</label>
        <input value={upiVpa} onChange={e => setUpiVpa(e.target.value)}
          placeholder="yourname@upi" style={{
            width: "100%", padding: "10px 14px", border: "1px solid #d1d5db",
            borderRadius: 8, fontSize: 14, boxSizing: "border-box", marginBottom: 16
          }} />
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={() => handlePay("success")} disabled={loading} style={{
            flex: 1, background: "#16a34a", color: "#fff", border: "none",
            borderRadius: 8, padding: "12px", fontWeight: 700, cursor: "pointer", fontSize: 15
          }}>{loading ? "Processing…" : `Pay ₹${priceINR}`}</button>
          <button onClick={() => handlePay("failed")} disabled={loading} style={{
            background: "#fff", color: "#dc2626", border: "1px solid #dc2626",
            borderRadius: 8, padding: "12px 16px", cursor: "pointer", fontSize: 13
          }}>Simulate Fail</button>
        </div>
      </div>
      <p style={{ color: "#9ca3af", fontSize: 12, textAlign: "center" }}>
        🔒 Secured by sandbox payment gateway. Switch to live in .env settings.
      </p>
    </div>
  );
}

function TransactionHistoryPage() {
  const MOCK_TXN = MOCK_PRODUCTS.slice(0, 5).map((p, i) => ({
    order_ref: `ORD-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
    product_title: p.product_title,
    amount: (p.price * 83).toFixed(0),
    status: ["paid", "paid", "failed", "pending", "paid"][i],
    created_at: new Date(Date.now() - i * 86400000 * 3).toLocaleDateString(),
    payment_status: ["success", "success", "failed", "pending", "success"][i],
  }));

  const statusColors = { paid: "#dcfce7", failed: "#fee2e2", pending: "#fef3c7" };
  const statusText   = { paid: "#15803d", failed: "#dc2626", pending: "#92400e" };

  return (
    <div style={{ maxWidth: 800, margin: "40px auto", padding: "0 24px" }}>
      <h1 style={{ fontWeight: 800, marginBottom: 24 }}>Transaction History</h1>
      {MOCK_TXN.map(txn => (
        <div key={txn.order_ref} style={{
          background: "#fff", borderRadius: 12, padding: 20, border: "1px solid #e5e7eb", marginBottom: 12,
          display: "flex", justifyContent: "space-between", alignItems: "center"
        }}>
          <div>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>{txn.product_title}</div>
            <div style={{ color: "#6b7280", fontSize: 12 }}>{txn.order_ref} · {txn.created_at}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 6 }}>₹{txn.amount}</div>
            <span style={{ background: statusColors[txn.status], color: statusText[txn.status],
                           padding: "3px 12px", borderRadius: 12, fontSize: 12, fontWeight: 600 }}>
              {txn.status.toUpperCase()}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function ProfilePage() {
  const { user } = useAuth();
  if (!user) return <div style={{ padding: 40 }}>Not logged in.</div>;

  return (
    <div style={{ maxWidth: 600, margin: "40px auto", padding: "0 24px" }}>
      <div style={{ background: "#fff", borderRadius: 16, padding: 32, border: "1px solid #e5e7eb" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 28 }}>
          <div style={{
            width: 72, height: 72, borderRadius: "50%", background: "linear-gradient(135deg,#4f46e5,#7c3aed)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontSize: 28, fontWeight: 800
          }}>{user.username[0].toUpperCase()}</div>
          <div>
            <h2 style={{ margin: 0, fontWeight: 800 }}>{user.full_name || user.username}</h2>
            <p style={{ margin: "4px 0 0", color: "#6b7280", fontSize: 14 }}>{user.email}</p>
          </div>
        </div>
        {[["Username", user.username], ["Email", user.email], ["Account Type", "Standard"],
          ["Recommendations", "Hybrid AI Model"]].map(([label, val]) => (
          <div key={label} style={{ display: "flex", justifyContent: "space-between",
                                     padding: "14px 0", borderBottom: "1px solid #f3f4f6" }}>
            <span style={{ color: "#6b7280", fontSize: 14 }}>{label}</span>
            <span style={{ fontWeight: 600, fontSize: 14 }}>{val}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── App Shell ──────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("home");
  const [selectedProduct, setSelectedProduct] = useState(null);

  const renderPage = () => {
    switch (page) {
      case "login":    return <LoginPage setPage={setPage} />;
      case "signup":   return <SignupPage setPage={setPage} />;
      case "home":     return <HomePage setPage={setPage} setSelectedProduct={setSelectedProduct} />;
      case "products": return <ProductListPage setPage={setPage} setSelectedProduct={setSelectedProduct} />;
      case "detail":   return <ProductDetailPage product={selectedProduct} setPage={setPage} setSelectedProduct={setSelectedProduct} />;
      case "checkout": return <CheckoutPage product={selectedProduct} setPage={setPage} />;
      case "history":  return <TransactionHistoryPage />;
      case "profile":  return <ProfilePage />;
      default:         return <HomePage setPage={setPage} setSelectedProduct={setSelectedProduct} />;
    }
  };

  return (
    <AuthProvider>
      <div style={{ fontFamily: "Inter, system-ui, sans-serif", background: "#f9fafb", minHeight: "100vh" }}>
        <Navbar page={page} setPage={setPage} />
        {renderPage()}
      </div>
    </AuthProvider>
  );
}
