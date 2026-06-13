import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { paymentService } from '../services/api';

export default function CheckoutPage() {
  const { state }    = useLocation();
  const navigate     = useNavigate();
  const product      = state?.product;

  const [upiVpa,   setUpiVpa]   = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  if (!product) {
    return (
      <div style={styles.center}>
        <p>No product selected. <span onClick={() => navigate('/products')} style={styles.link}>Browse products</span></p>
      </div>
    );
  }

  const priceINR = product.price ? (product.price * 83).toFixed(0) : '0';

  const handlePay = async (simulateStatus = 'success') => {
    setError('');
    setLoading(true);
    try {
      // Step 1: Create order
      const orderRes = await paymentService.createOrder({
        product_id: product.product_id,
        amount: parseFloat(priceINR),
        upi_vpa: upiVpa || null,
      });
      const { order_ref, gateway_order_id } = orderRes.data;

      // Step 2: Verify / simulate payment
      const verifyRes = await paymentService.verify({
        order_ref,
        gateway_order_id,
        simulate_status: simulateStatus,
        upi_vpa: upiVpa || null,
      });

      navigate('/payment-status', { state: { result: verifyRes.data, product } });
    } catch (err) {
      setError(err.response?.data?.detail || 'Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <h1 style={styles.heading}>Checkout</h1>

      {/* Order Summary */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>Order Summary</h3>
        <div style={styles.productRow}>
          <div style={styles.imgBox}>
            {product.image_url
              ? <img src={product.image_url} alt={product.product_title} style={styles.img} onError={e => { e.target.style.display='none'; }} />
              : <span style={{ fontSize: 36 }}>🛍️</span>
            }
          </div>
          <div style={{ flex: 1 }}>
            <p style={styles.prodTitle}>{product.product_title}</p>
            <p style={styles.prodBrand}>{product.brand}</p>
            <p style={styles.prodPrice}>₹{priceINR}</p>
          </div>
        </div>
        <div style={styles.divider} />
        <div style={styles.totalRow}>
          <span style={{ color: '#6b7280' }}>Total</span>
          <span style={styles.totalAmt}>₹{priceINR}</span>
        </div>
      </div>

      {/* Payment */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>Pay with UPI</h3>
        <div style={styles.sandboxNote}>
          🏦 <strong>Sandbox mode</strong> — no real money is charged. Use any UPI VPA.
        </div>

        <label style={styles.label}>UPI VPA (e.g. yourname@upi)</label>
        <input
          type="text"
          value={upiVpa}
          onChange={e => setUpiVpa(e.target.value)}
          placeholder="yourname@upi"
          style={styles.input}
        />

        {error && <div style={styles.error}>{error}</div>}

        <div style={styles.btnRow}>
          <button
            onClick={() => handlePay('success')}
            disabled={loading}
            style={styles.payBtn}
          >
            {loading ? 'Processing…' : `Pay ₹${priceINR}`}
          </button>
          <button
            onClick={() => handlePay('failed')}
            disabled={loading}
            style={styles.failBtn}
          >
            Simulate Fail
          </button>
          <button
            onClick={() => handlePay('pending')}
            disabled={loading}
            style={styles.pendBtn}
          >
            Simulate Pending
          </button>
        </div>
      </div>

      <p style={styles.secureNote}>🔒 Secured by sandbox payment gateway · Switch to live in .env</p>
    </div>
  );
}

const styles = {
  page       : { maxWidth: 560, margin: '40px auto', padding: '0 24px' },
  heading    : { fontWeight: 800, marginBottom: 24 },
  center     : { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '50vh' },
  link       : { color: '#4f46e5', cursor: 'pointer', fontWeight: 600 },
  card       : { background: '#fff', borderRadius: 12, padding: 24, border: '1px solid #e5e7eb', marginBottom: 20 },
  cardTitle  : { margin: '0 0 16px', fontWeight: 700 },
  productRow : { display: 'flex', gap: 16, alignItems: 'center' },
  imgBox     : { width: 80, height: 80, borderRadius: 8, background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 },
  img        : { width: 80, height: 80, objectFit: 'cover' },
  prodTitle  : { margin: '0 0 4px', fontWeight: 600, fontSize: 14, lineHeight: 1.4 },
  prodBrand  : { margin: '0 0 8px', color: '#6b7280', fontSize: 12 },
  prodPrice  : { margin: 0, fontWeight: 800, fontSize: 18, color: '#111827' },
  divider    : { borderTop: '1px solid #f3f4f6', margin: '16px 0' },
  totalRow   : { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  totalAmt   : { fontWeight: 800, fontSize: 22 },
  sandboxNote: { background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#1e40af', marginBottom: 16 },
  label      : { fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6, color: '#374151' },
  input      : { width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, boxSizing: 'border-box', marginBottom: 16, outline: 'none' },
  error      : { background: '#fee2e2', color: '#dc2626', padding: '10px 14px', borderRadius: 8, marginBottom: 12, fontSize: 13 },
  btnRow     : { display: 'flex', gap: 10 },
  payBtn     : { flex: 1, background: '#16a34a', color: '#fff', border: 'none', borderRadius: 8, padding: '12px', fontWeight: 700, cursor: 'pointer', fontSize: 15 },
  failBtn    : { background: '#fff', color: '#dc2626', border: '1px solid #dc2626', borderRadius: 8, padding: '10px 14px', cursor: 'pointer', fontSize: 13 },
  pendBtn    : { background: '#fff', color: '#d97706', border: '1px solid #d97706', borderRadius: 8, padding: '10px 14px', cursor: 'pointer', fontSize: 13 },
  secureNote : { color: '#9ca3af', fontSize: 12, textAlign: 'center', marginTop: 8 },
};
