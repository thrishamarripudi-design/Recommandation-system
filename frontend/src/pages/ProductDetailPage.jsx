// frontend/src/pages/ProductDetailPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { productService, userService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StarRating from '../components/StarRating';
import ProductCard from '../components/ProductCard';
import ProductImage from '../components/ProductImage';

export default function ProductDetailPage() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [product,  setProduct]  = useState(null);
  const [similar,  setSimilar]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [feedback, setFeedback] = useState('');
  const [rated,    setRated]    = useState(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    setFeedback('');
    setRated(null);

    Promise.all([
      productService.detail(id),
      productService.similar(id, 8),
    ])
      .then(([prodRes, simRes]) => {
        setProduct(prodRes.data);
        setSimilar(simRes.data || []);
      })
      .catch(() => setError('Product not found or server unavailable.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleRating = async stars => {
    if (!user) { navigate('/login'); return; }
    try {
      await userService.recordInteraction({ product_id: id, rating: stars });
      setRated(stars);
      setFeedback(`You rated this ${stars} ★ — recommendations will update!`);
    } catch {
      setFeedback('Could not save rating. Please try again.');
    }
  };

  const handleNotInterested = async () => {
    if (!user) { navigate('/login'); return; }
    try {
      await userService.recordInteraction({ product_id: id, is_not_interested: true });
      setFeedback('Marked as not interested. We\'ll improve your recommendations.');
    } catch {
      setFeedback('Could not save feedback.');
    }
  };

  if (loading) {
    return (
      <div style={styles.center}>
        <div style={styles.spinner} />
        <p style={{ color: '#6b7280', marginTop: 12 }}>Loading product…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.center}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>😕</div>
          <p style={{ color: '#dc2626', marginBottom: 16 }}>{error}</p>
          <button onClick={() => navigate('/products')} style={styles.backBtn}>
            ← Back to Products
          </button>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const priceINR = product.price ? (product.price * 83).toFixed(0) : null;

  return (
    <div style={styles.page}>
      <button onClick={() => navigate(-1)} style={styles.backBtn}>← Back</button>

      {/* Main section */}
      <div style={styles.topGrid}>
        {/* Product Image — large */}
        <div style={styles.imageSection}>
          <ProductImage
            src={product.image_url}
            alt={product.product_title}
            category={product.category}
            height={400}
            borderRadius={12}
          />
        </div>

        {/* Info */}
        <div style={styles.infoSection}>
          {product.category && (
            <span style={styles.catBadge}>{product.category}</span>
          )}

          <h1 style={styles.title}>{product.product_title || 'Unknown Product'}</h1>

          {product.brand && (
            <p style={styles.brand}>by <strong>{product.brand}</strong></p>
          )}

          <div style={styles.ratingRow}>
            <StarRating rating={product.mean_rating} size={20} />
            <span style={styles.reviewCount}>
              &nbsp;({(product.review_count || 0).toLocaleString()} reviews)
            </span>
          </div>

          {priceINR ? (
            <div style={styles.price}>₹{priceINR}</div>
          ) : (
            <div style={{ ...styles.price, color: '#9ca3af' }}>Price not available</div>
          )}

          {/* Buy button */}
          <button
            onClick={() => navigate('/checkout', { state: { product } })}
            style={styles.buyBtn}
            disabled={!priceINR}
          >
            {priceINR ? `Buy Now — ₹${priceINR}` : 'Price Unavailable'}
          </button>

          {/* Star rating buttons */}
          <div style={styles.feedbackSection}>
            <p style={styles.feedbackTitle}>Rate this product:</p>
            <div style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map(s => (
                <button
                  key={s}
                  onClick={() => handleRating(s)}
                  style={{
                    ...styles.starBtn,
                    background: rated >= s ? '#fef3c7' : 'transparent',
                    color     : rated >= s ? '#f59e0b' : '#d1d5db',
                    borderColor: rated >= s ? '#f59e0b' : '#d1d5db',
                  }}
                >
                  ★
                </button>
              ))}
              <button onClick={handleNotInterested} style={styles.notIntBtn}>
                Not Interested
              </button>
            </div>
            {feedback && (
              <p style={{ fontSize: 13, color: '#16a34a', marginTop: 8 }}>{feedback}</p>
            )}
          </div>

          {/* AI badge */}
          {user && (
            <div style={styles.aiBadge}>
              ✦ AI-matched based on your taste profile
            </div>
          )}
        </div>
      </div>

      {/* Similar Products */}
      {similar.length > 0 && (
        <div style={styles.similarSection}>
          <h2 style={styles.sectionHeading}>Similar Products</h2>
          <div style={styles.similarGrid}>
            {similar.map(p => (
              <ProductCard
                key={p.product_id}
                product={{ ...p, score_source: 'content' }}
                onClick={() => navigate(`/products/${p.product_id}`)}
                onBuy={() => navigate('/checkout', { state: { product: p } })}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  page           : { maxWidth: 1100, margin: '0 auto', padding: '32px 24px' },
  center         : { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' },
  spinner        : { width: 40, height: 40, border: '4px solid #e5e7eb', borderTop: '4px solid #4f46e5', borderRadius: '50%', animation: 'spin 0.8s linear infinite' },
  backBtn        : { background: 'none', border: '1px solid #d1d5db', borderRadius: 8, padding: '8px 16px', cursor: 'pointer', marginBottom: 28, fontSize: 13, color: '#374151' },
  topGrid        : { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, marginBottom: 56 },
  imageSection   : { borderRadius: 12, overflow: 'hidden' },
  infoSection    : { display: 'flex', flexDirection: 'column', gap: 10 },
  catBadge       : { background: '#dbeafe', color: '#1d4ed8', borderRadius: 12, padding: '4px 14px', fontSize: 12, fontWeight: 600, alignSelf: 'flex-start' },
  title          : { margin: '6px 0 4px', fontSize: 22, fontWeight: 800, lineHeight: 1.35, color: '#111827' },
  brand          : { margin: 0, color: '#6b7280', fontSize: 14 },
  ratingRow      : { display: 'flex', alignItems: 'center', marginTop: 2 },
  reviewCount    : { color: '#6b7280', fontSize: 13 },
  price          : { fontSize: 36, fontWeight: 800, color: '#111827', margin: '6px 0' },
  buyBtn         : { background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 10, padding: '14px', fontSize: 16, fontWeight: 700, cursor: 'pointer', width: '100%', marginTop: 4, opacity: 1 },
  feedbackSection: { background: '#f9fafb', borderRadius: 10, padding: 16, marginTop: 4 },
  feedbackTitle  : { margin: '0 0 10px', fontSize: 13, fontWeight: 600, color: '#374151' },
  starsRow       : { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  starBtn        : { width: 36, height: 36, border: '1px solid', borderRadius: 8, cursor: 'pointer', fontSize: 18, transition: 'all .15s' },
  notIntBtn      : { background: 'none', border: '1px solid #d1d5db', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 12, color: '#6b7280', marginLeft: 4 },
  aiBadge        : { background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#15803d', fontWeight: 600 },
  similarSection : { marginTop: 8 },
  sectionHeading : { fontWeight: 700, fontSize: 22, marginBottom: 20 },
  similarGrid    : { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 },
};