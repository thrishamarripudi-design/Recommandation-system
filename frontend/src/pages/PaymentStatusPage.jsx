import { useLocation, useNavigate } from 'react-router-dom';

export default function PaymentStatusPage() {
  const { state }  = useLocation();
  const navigate   = useNavigate();
  const result     = state?.result;
  const product    = state?.product;

  if (!result) {
    return (
      <div style={styles.center}>
        <p>No payment result found. <span onClick={() => navigate('/')} style={styles.link}>Go home</span></p>
      </div>
    );
  }

  const status    = result.status;
  const isSuccess = status === 'paid';
  const isPending = status === 'pending';
  const isFailed  = status === 'failed';

  const config = {
    paid    : { emoji: '✅', title: 'Payment Successful!', color: '#15803d', bg: '#f0fdf4', border: '#bbf7d0' },
    pending : { emoji: '⏳', title: 'Payment Pending',     color: '#92400e', bg: '#fffbeb', border: '#fde68a' },
    failed  : { emoji: '❌', title: 'Payment Failed',      color: '#dc2626', bg: '#fef2f2', border: '#fecaca' },
  }[status] || { emoji: '❓', title: 'Unknown Status', color: '#374151', bg: '#f9fafb', border: '#e5e7eb' };

  return (
    <div style={styles.page}>
      <div style={{ ...styles.card, background: config.bg, borderColor: config.border }}>
        <div style={styles.emoji}>{config.emoji}</div>
        <h2 style={{ ...styles.title, color: config.color }}>{config.title}</h2>

        {product && (
          <p style={styles.productName}>{product.product_title}</p>
        )}

        <div style={styles.infoTable}>
          <div style={styles.infoRow}>
            <span style={styles.infoLabel}>Order Ref</span>
            <span style={styles.infoVal}>{result.order_ref}</span>
          </div>
          <div style={styles.infoRow}>
            <span style={styles.infoLabel}>Amount</span>
            <span style={styles.infoVal}>₹{result.amount?.toFixed(0)}</span>
          </div>
          <div style={styles.infoRow}>
            <span style={styles.infoLabel}>Status</span>
            <span style={{ ...styles.infoVal, color: config.color, fontWeight: 700, textTransform: 'uppercase' }}>{status}</span>
          </div>
          {result.payment_status && (
            <div style={styles.infoRow}>
              <span style={styles.infoLabel}>Payment</span>
              <span style={styles.infoVal}>{result.payment_status}</span>
            </div>
          )}
        </div>

        {isPending && (
          <div style={styles.pendingNote}>
            Your payment is being processed. Check your transaction history for updates.
          </div>
        )}
        {isFailed && (
          <div style={styles.failedNote}>
            Payment could not be completed. Please try again or use a different payment method.
          </div>
        )}

        <div style={styles.btnRow}>
          <button onClick={() => navigate('/')} style={styles.homeBtn}>Go Home</button>
          <button onClick={() => navigate('/history')} style={styles.histBtn}>View History</button>
          {(isFailed || isPending) && (
            <button onClick={() => navigate(-1)} style={styles.retryBtn}>Try Again</button>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page        : { maxWidth: 480, margin: '60px auto', padding: '0 24px' },
  center      : { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '50vh' },
  link        : { color: '#4f46e5', cursor: 'pointer', fontWeight: 600 },
  card        : { borderRadius: 16, padding: 40, textAlign: 'center', border: '1px solid', boxShadow: '0 4px 24px rgba(0,0,0,.08)' },
  emoji       : { fontSize: 64, marginBottom: 16 },
  title       : { margin: '0 0 8px', fontWeight: 800, fontSize: 24 },
  productName : { color: '#374151', marginBottom: 24, fontSize: 14 },
  infoTable   : { background: 'rgba(255,255,255,0.7)', borderRadius: 10, padding: '8px 0', marginBottom: 20, textAlign: 'left' },
  infoRow     : { display: 'flex', justifyContent: 'space-between', padding: '10px 16px', borderBottom: '1px solid rgba(0,0,0,.05)' },
  infoLabel   : { color: '#6b7280', fontSize: 13 },
  infoVal     : { fontWeight: 600, fontSize: 13, maxWidth: '60%', textAlign: 'right', wordBreak: 'break-all' },
  pendingNote : { background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 8, padding: 12, fontSize: 13, color: '#92400e', marginBottom: 20 },
  failedNote  : { background: '#fee2e2', border: '1px solid #fecaca', borderRadius: 8, padding: 12, fontSize: 13, color: '#dc2626', marginBottom: 20 },
  btnRow      : { display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' },
  homeBtn     : { background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, padding: '11px 24px', cursor: 'pointer', fontWeight: 600, fontSize: 14 },
  histBtn     : { background: '#fff', color: '#4f46e5', border: '1px solid #4f46e5', borderRadius: 8, padding: '11px 24px', cursor: 'pointer', fontWeight: 600, fontSize: 14 },
  retryBtn    : { background: '#fff', color: '#374151', border: '1px solid #d1d5db', borderRadius: 8, padding: '11px 24px', cursor: 'pointer', fontWeight: 600, fontSize: 14 },
};
