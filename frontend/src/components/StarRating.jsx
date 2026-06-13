export default function StarRating({ rating, size = 14, showNumber = true }) {
  const r = Math.round(rating || 0);
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
      <span style={{ color: '#f59e0b', fontSize: size, lineHeight: 1 }}>
        {'★'.repeat(r)}{'☆'.repeat(5 - r)}
      </span>
      {showNumber && (
        <span style={{ color: '#6b7280', fontSize: size - 2 }}>
          {(rating || 0).toFixed(1)}
        </span>
      )}
    </span>
  );
}
