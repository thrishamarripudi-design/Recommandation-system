import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/api';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate         = useNavigate();
  const [interactions, setInteractions] = useState([]);
  const [loading,      setLoading]      = useState(true);

  useEffect(() => {
    userService.interactions()
      .then(r => setInteractions(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };

  if (!user) return null;

  const initial = (user.full_name || user.username || 'U')[0].toUpperCase();

  const stats = [
    ['Total Ratings', interactions.filter(i => i.rating).length],
    ['Not Interested', interactions.filter(i => i.is_not_interested).length],
    ['Avg Rating Given', interactions.filter(i => i.rating).length
      ? (interactions.filter(i => i.rating).reduce((s, i) => s + i.rating, 0) /
         interactions.filter(i => i.rating).length).toFixed(1)
      : '—'],
  ];

  return (
    <div style={styles.page}>
      {/* Header card */}
      <div style={styles.header}>
        <div style={styles.avatar}>{initial}</div>
        <div>
          <h2 style={styles.name}>{user.full_name || user.username}</h2>
          <p style={styles.email}>{user.email}</p>
        </div>
        <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
      </div>

      {/* Stats */}
      <div style={styles.statsRow}>
        {stats.map(([label, val]) => (
          <div key={label} style={styles.statCard}>
            <div style={styles.statVal}>{val}</div>
            <div style={styles.statLabel}>{label}</div>
          </div>
        ))}
      </div>

      {/* Details */}
      <div style={styles.detailCard}>
        <h3 style={styles.sectionTitle}>Account Details</h3>
        {[
          ['Username',         user.username],
          ['Email',            user.email],
          ['Account Type',     'Standard'],
          ['Recommendation',   'Hybrid AI (CF + Content-Based)'],
        ].map(([label, val]) => (
          <div key={label} style={styles.detailRow}>
            <span style={styles.detailLabel}>{label}</span>
            <span style={styles.detailVal}>{val}</span>
          </div>
        ))}
      </div>

      {/* Recent interactions */}
      <div style={styles.detailCard}>
        <h3 style={styles.sectionTitle}>Recent Interactions</h3>
        {loading ? (
          <p style={{ color: '#6b7280', fontSize: 14 }}>Loading…</p>
        ) : interactions.length === 0 ? (
          <p style={{ color: '#6b7280', fontSize: 14 }}>No interactions yet. Browse products and rate them!</p>
        ) : (
          interactions.slice(0, 10).map((row, i) => (
            <div key={i} style={styles.intRow}>
              <span style={styles.intPid}>{row.product_id}</span>
              {row.rating && <span style={styles.intRating}>{'★'.repeat(Math.round(row.rating))} {row.rating}</span>}
              {row.is_not_interested && <span style={styles.intNotInt}>Not interested</span>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const styles = {
  page        : { maxWidth: 720, margin: '40px auto', padding: '0 24px' },
  header      : { background: '#fff', borderRadius: 16, padding: 28, border: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: 20, marginBottom: 20 },
  avatar      : { width: 72, height: 72, borderRadius: '50%', background: 'linear-gradient(135deg,#4f46e5,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 30, fontWeight: 800, flexShrink: 0 },
  name        : { margin: '0 0 4px', fontWeight: 800, fontSize: 22 },
  email       : { margin: 0, color: '#6b7280', fontSize: 14 },
  logoutBtn   : { marginLeft: 'auto', background: 'transparent', color: '#ef4444', border: '1px solid #ef4444', borderRadius: 8, padding: '8px 18px', cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  statsRow    : { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 20 },
  statCard    : { background: '#fff', borderRadius: 12, padding: 20, border: '1px solid #e5e7eb', textAlign: 'center' },
  statVal     : { fontSize: 28, fontWeight: 800, color: '#4f46e5' },
  statLabel   : { fontSize: 12, color: '#6b7280', marginTop: 4 },
  detailCard  : { background: '#fff', borderRadius: 12, padding: 24, border: '1px solid #e5e7eb', marginBottom: 16 },
  sectionTitle: { margin: '0 0 16px', fontWeight: 700, fontSize: 16 },
  detailRow   : { display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #f3f4f6' },
  detailLabel : { color: '#6b7280', fontSize: 14 },
  detailVal   : { fontWeight: 600, fontSize: 14 },
  intRow      : { display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid #f9fafb' },
  intPid      : { fontSize: 12, color: '#374151', fontFamily: 'monospace', flex: 1 },
  intRating   : { color: '#f59e0b', fontSize: 13, fontWeight: 600 },
  intNotInt   : { fontSize: 11, color: '#6b7280', background: '#f3f4f6', padding: '2px 8px', borderRadius: 10 },
};
