import { useNavigate } from 'react-router-dom';
import ProductCard from './ProductCard';

export default function RecommendationRow({ title, products = [], onBuy, badgeText, badgeColor = '#dbeafe', badgeTextColor = '#1d4ed8' }) {
  const navigate = useNavigate();
  if (products.length === 0) return null;

  return (
    <div style={styles.section}>
      <div style={styles.titleRow}>
        <h2 style={styles.heading}>{title}</h2>
        {badgeText && (
          <span style={{ ...styles.badge, background: badgeColor, color: badgeTextColor }}>
            {badgeText}
          </span>
        )}
      </div>
      <div style={styles.grid}>
        {products.map(p => (
          <ProductCard
            key={p.product_id}
            product={p}
            onClick={() => navigate(`/products/${p.product_id}`)}
            onBuy={onBuy}
          />
        ))}
      </div>
    </div>
  );
}

const styles = {
  section  : { marginBottom: 48 },
  titleRow : { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 },
  heading  : { margin: 0, fontSize: 20, fontWeight: 700 },
  badge    : { borderRadius: 12, padding: '3px 12px', fontSize: 12, fontWeight: 600 },
  grid     : { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 },
};
