import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { recommendationService } from '../services/api';
import ProductCard from '../components/ProductCard';
import RecommendationRow from '../components/RecommendationRow';

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [personalised, setPersonalised] = useState([]);
  const [popular,      setPopular]      = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const popRes = await recommendationService.popular(12);
        setPopular(popRes.data.recommendations || []);

        if (user) {
          const perRes = await recommendationService.forMe(12);
          setPersonalised(perRes.data.recommendations || []);
        }
      } catch (err) {
        setError('Could not load recommendations. Is the backend running?');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [user]);

  const handleBuy = product => navigate('/checkout', { state: { product } });

  return (
    <div style={styles.page}>
      {/* Hero Banner */}
      <div style={styles.hero}>
        <h1 style={styles.heroTitle}>
          {user ? `Welcome back, ${user.username} 👋` : 'Discover Products You\'ll Love'}
        </h1>
        <p style={styles.heroSub}>
          {user
            ? 'Your AI-powered personalised recommendations are ready below.'
            : 'Sign in to unlock recommendations tailored just for you.'}
        </p>
        {!user && (
          <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
            <button onClick={() => navigate('/signup')} style={styles.heroBtn}>Get Started</button>
            <button onClick={() => navigate('/login')}  style={styles.heroBtnOutline}>Sign In</button>
          </div>
        )}
      </div>

      {error && <div style={styles.errorBanner}>{error}</div>}

      {loading ? (
        <div style={styles.loadingWrap}>
          <div style={styles.spinner} />
          <p style={{ color: '#6b7280', marginTop: 12 }}>Loading recommendations…</p>
        </div>
      ) : (
        <>
          {user && personalised.length > 0 && (
            <RecommendationRow
              title="Recommended For You"
              badgeText="AI Powered"
              badgeColor="#d1fae5"
              badgeTextColor="#065f46"
              products={personalised}
              onBuy={handleBuy}
            />
          )}

          <RecommendationRow
            title="Trending Now"
            badgeText="Popular"
            badgeColor="#fef3c7"
            badgeTextColor="#92400e"
            products={popular.slice(0, 6)}
            onBuy={handleBuy}
          />

          <RecommendationRow
            title="Top Rated"
            products={[...popular].sort((a, b) => (b.mean_rating || 0) - (a.mean_rating || 0)).slice(0, 6)}
            onBuy={handleBuy}
          />
        </>
      )}
    </div>
  );
}

const styles = {
  page          : { maxWidth: 1280, margin: '0 auto', padding: '32px 24px' },
  hero          : { background: 'linear-gradient(135deg,#4f46e5,#7c3aed)', borderRadius: 16, padding: '40px 48px', color: '#fff', marginBottom: 40 },
  heroTitle     : { margin: '0 0 10px', fontSize: 32, fontWeight: 800 },
  heroSub       : { margin: 0, fontSize: 16, opacity: 0.85 },
  heroBtn       : { background: '#fff', color: '#4f46e5', border: 'none', borderRadius: 8, padding: '12px 28px', fontWeight: 700, fontSize: 15, cursor: 'pointer' },
  heroBtnOutline: { background: 'transparent', color: '#fff', border: '2px solid rgba(255,255,255,0.6)', borderRadius: 8, padding: '12px 28px', fontWeight: 600, fontSize: 15, cursor: 'pointer' },
  errorBanner   : { background: '#fee2e2', color: '#dc2626', padding: '12px 16px', borderRadius: 8, marginBottom: 24, fontSize: 14 },
  loadingWrap   : { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 0' },
  spinner       : { width: 40, height: 40, border: '4px solid #e5e7eb', borderTop: '4px solid #4f46e5', borderRadius: '50%', animation: 'spin 0.8s linear infinite' },
};
