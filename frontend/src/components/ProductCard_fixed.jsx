// frontend/src/components/ProductCard.jsx
import { useState } from 'react';
import StarRating from './StarRating';
import ProductImage from './ProductImage';

const SOURCE_BADGE = {
  hybrid    : { bg: '#d1fae5', color: '#065f46' },
  content   : { bg: '#ede9fe', color: '#5b21b6' },
  popularity: { bg: '#fef3c7', color: '#92400e' },
};

export default function ProductCard({ product, onClick, onBuy }) {
  const [hovered, setHovered] = useState(false);
  const badge    = SOURCE_BADGE[product.score_source] || { bg: '#f3f4f6', color: '#374151' };
  const priceINR = product.price ? (product.price * 83).toFixed(0) : null;

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        ...styles.card,
        boxShadow: hovered ? '0 8px 24px rgba(0,0,0,.13)' : '0 1px 4px rgba(0,0,0,.07)',
        transform: hovered ? 'translateY(-2px)' : 'none',
      }}
    >
      {/* Image */}
      <div style={styles.imgWrap}>
        <ProductImage
          src={product.image_url}
          alt={product.product_title}
          category={product.category}
          height={160}
          borderRadius={8}
        />
      </div>

      <div style={styles.body}>
        {/* Badges */}
        <div style={styles.badgeRow}>
          {product.category && (
            <span style={styles.catBadge}>{product.category}</span>
          )}
          {product.score_source && (
            <span style={{ ...styles.srcBadge, background: badge.bg, color: badge.color }}>
              {product.score_source}
            </span>
          )}
        </div>

        {/* Title */}
        <p style={styles.title}>{product.product_title || 'Unknown Product'}</p>
        <p style={styles.brand}>{product.brand || ''}</p>

        {/* Rating */}
        <StarRating rating={product.mean_rating} size={13} />
        <p style={styles.reviewCount}>
          ({(product.review_count || 0).toLocaleString()} reviews)
        </p>

        {/* Price + Buy */}
        <div style={styles.footer}>
          <span style={styles.price}>
            {priceINR ? `₹${priceINR}` : '—'}
          </span>
          <button
            onClick={e => { e.stopPropagation(); onBuy && onBuy(product); }}
            style={styles.buyBtn}
          >
            Buy
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  card        : { border: '1px solid #e5e7eb', borderRadius: 12, overflow: 'hidden', background: '#fff', cursor: 'pointer', transition: 'all .2s' },
  imgWrap     : { padding: '12px 12px 0' },
  body        : { padding: 14 },
  badgeRow    : { display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' },
  catBadge    : { background: '#dbeafe', color: '#1d4ed8', borderRadius: 10, padding: '2px 9px', fontSize: 10, fontWeight: 600 },
  srcBadge    : { borderRadius: 10, padding: '2px 9px', fontSize: 10, fontWeight: 600 },
  title       : { fontWeight: 600, fontSize: 13, color: '#111827', lineHeight: 1.4, margin: '0 0 3px', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' },
  brand       : { color: '#6b7280', fontSize: 12, margin: '0 0 6px' },
  reviewCount : { color: '#6b7280', fontSize: 11, margin: '2px 0 10px' },
  footer      : { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  price       : { fontSize: 18, fontWeight: 800, color: '#111827' },
  buyBtn      : { background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 7, padding: '7px 14px', fontSize: 12, cursor: 'pointer', fontWeight: 700 },
};
