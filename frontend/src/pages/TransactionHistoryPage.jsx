import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { paymentService } from '../services/api';

const STATUS_STYLES = {
  paid     : { bg: '#dcfce7', color: '#15803d' },
  pending  : { bg: '#fef9c3', color: '#92400e' },
  failed   : { bg: '#fee2e2', color: '#dc2626' },
  cancelled: { bg: '#f3f4f6', color: '#6b7280' },
};

export default function TransactionHistoryPage() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');

  useEffect(() => {
    paymentService.history()
      .then(r => setTransactions(r.data.transactions || []))
      .catch(() => setError('Could not load transaction history.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h1 style={styles.heading}>Transaction History</h1>
        <button onClick={() => navigate('/products')} style={styles.shopBtn}>Continue Shopping</button>
      </div>

      {loading && <div style={styles.loadingText}>Loading transactions…</div>}
      {error   && <div style={styles.error}>{error}</div>}

      {!loading && transactions.length === 0 && (
        <div style={styles.empty}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>🧾</div>
          <p style={{ color: '#6b7280', marginBottom: 20 }}>No transactions yet.</p>
          <button onClick={() => navigate('/products')} style={styles.emptyBtn}>Browse Products</button>
        </div>
      )}

      <div style={styles.list}>
        {transactions.map((txn, i) => {
          const s = STATUS_STYLES[txn.status] || STATUS_STYLES.pending;
          const date = txn.created_at
            ? new Date(txn.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
            : '—';
          return (
            <div key={i} style={styles.row}>
              {/* Icon */}
              <div style={styles.iconBox}>
                {txn.status === 'paid' ? '✅' : txn.status === 'failed' ? '❌' : '⏳'}
              </div>

              {/* Info */}
              <div style={{ flex: 1 }}>
                <div style={styles.prodTitle}>
                  {txn.product_title || txn.product_id}
                </div>
                <div style={styles.meta}>
                  <span>{txn.order_ref}</span>
                  <span style={styles.dot}>·</span>
                  <span>{date}</span>
                  {txn.payment_status && (
                    <>
                      <span style={styles.dot}>·</span>
                      <span style={{ color: '#6b7280' }}>Payment: {txn.payment_status}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Amount + Status */}
              <div style={styles.right}>
                <div style={styles.amount}>₹{txn.amount?.toFixed(0)}</div>
                <span style={{ ...styles.badge, background: s.bg, color: s.color }}>
                  {txn.status.toUpperCase()}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {transactions.length > 0 && (
        <div style={styles.summary}>
          <span style={{ color: '#6b7280', fontSize: 13 }}>
            {transactions.length} transaction{transactions.length !== 1 ? 's' : ''} total
          </span>
          <span style={{ fontWeight: 700, fontSize: 14 }}>
            Total spent: ₹{transactions.filter(t => t.status === 'paid').reduce((s, t) => s + (t.amount || 0), 0).toFixed(0)}
          </span>
        </div>
      )}
    </div>
  );
}

const styles = {
  page       : { maxWidth: 800, margin: '40px auto', padding: '0 24px' },
  header     : { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 },
  heading    : { fontWeight: 800, fontSize: 26, margin: 0 },
  shopBtn    : { background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  loadingText: { color: '#6b7280', padding: 20 },
  error      : { background: '#fee2e2', color: '#dc2626', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 13 },
  empty      : { textAlign: 'center', padding: '80px 0', color: '#374151' },
  emptyBtn   : { background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, padding: '11px 28px', cursor: 'pointer', fontWeight: 600 },
  list       : { display: 'flex', flexDirection: 'column', gap: 12 },
  row        : { background: '#fff', borderRadius: 12, padding: '18px 20px', border: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: 16 },
  iconBox    : { fontSize: 28, flexShrink: 0 },
  prodTitle  : { fontWeight: 600, fontSize: 14, marginBottom: 4, color: '#111827' },
  meta       : { display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, color: '#6b7280', flexWrap: 'wrap' },
  dot        : { color: '#d1d5db' },
  right      : { textAlign: 'right', flexShrink: 0 },
  amount     : { fontWeight: 800, fontSize: 18, color: '#111827', marginBottom: 6 },
  badge      : { borderRadius: 12, padding: '3px 12px', fontSize: 11, fontWeight: 700 },
  summary    : { display: 'flex', justifyContent: 'space-between', padding: '16px 0', marginTop: 8, borderTop: '1px solid #e5e7eb' },
};
