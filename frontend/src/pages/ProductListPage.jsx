import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { productService } from '../services/api';
import ProductCard from '../components/ProductCard';
import SearchBar from '../components/SearchBar';
import CategoryFilter from '../components/CategoryFilter';

export default function ProductListPage() {
  const navigate = useNavigate();

  const [products,    setProducts]    = useState([]);
  const [categories,  setCategories]  = useState([]);
  const [total,       setTotal]       = useState(0);
  const [page,        setPage]        = useState(1);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');

  const [search,   setSearch]   = useState('');
  const [category, setCategory] = useState('');
  const [sortBy,   setSortBy]   = useState('popularity_score');

  const PAGE_SIZE = 20;

  // Load categories once
  useEffect(() => {
    productService.categories()
      .then(r => setCategories(r.data.categories || []))
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async (reset = false) => {
    setLoading(true);
    setError('');
    try {
      const currentPage = reset ? 1 : page;
      const res = await productService.list({ page: currentPage, page_size: PAGE_SIZE, search, category, sort_by: sortBy });
      const data = res.data;
      setTotal(data.total || 0);
      setProducts(reset ? data.items : prev => [...prev, ...data.items]);
      if (reset) setPage(1);
    } catch {
      setError('Failed to load products. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  }, [page, search, category, sortBy]);

  // Refetch when filters change
  useEffect(() => { fetchProducts(true); }, [search, category, sortBy]);

  const handleLoadMore = () => {
    setPage(p => p + 1);
  };

  useEffect(() => {
    if (page > 1) fetchProducts(false);
  }, [page]);

  return (
    <div style={styles.page}>
      <h1 style={styles.heading}>All Products</h1>

      {/* Filters row */}
      <div style={styles.filterRow}>
        <SearchBar value={search} onChange={setSearch} />
        <CategoryFilter categories={categories} value={category} onChange={setCategory} />
        <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={styles.select}>
          <option value="popularity_score">Most Popular</option>
          <option value="mean_rating">Highest Rated</option>
          <option value="price">Price</option>
        </select>
      </div>

      <p style={styles.count}>{total.toLocaleString()} products found</p>

      {error && <div style={styles.error}>{error}</div>}

      {/* Grid */}
      <div style={styles.grid}>
        {products.map(p => (
          <ProductCard
            key={p.product_id}
            product={p}
            onClick={() => navigate(`/products/${p.product_id}`)}
            onBuy={() => navigate('/checkout', { state: { product: p } })}
          />
        ))}
      </div>

      {/* Empty state */}
      {!loading && products.length === 0 && (
        <div style={styles.empty}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🔍</div>
          <p>No products found. Try a different search or category.</p>
        </div>
      )}

      {/* Load more */}
      {products.length < total && (
        <div style={{ textAlign: 'center', marginTop: 32 }}>
          <button onClick={handleLoadMore} disabled={loading} style={styles.loadMoreBtn}>
            {loading ? 'Loading…' : 'Load More'}
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  page       : { maxWidth: 1280, margin: '0 auto', padding: '32px 24px' },
  heading    : { margin: '0 0 24px', fontWeight: 800, fontSize: 28 },
  filterRow  : { display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' },
  select     : { padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, background: '#fff', cursor: 'pointer' },
  count      : { color: '#6b7280', fontSize: 13, marginBottom: 20 },
  error      : { background: '#fee2e2', color: '#dc2626', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 13 },
  grid       : { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 20 },
  empty      : { textAlign: 'center', padding: '80px 0', color: '#6b7280' },
  loadMoreBtn: { background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, padding: '12px 36px', fontSize: 15, fontWeight: 600, cursor: 'pointer' },
};
