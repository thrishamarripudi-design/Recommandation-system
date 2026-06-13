import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_LINKS = [
  { path: '/',         label: 'Home'     },
  { path: '/products', label: 'Products' },
  { path: '/history',  label: 'History',  auth: true },
  { path: '/profile',  label: 'Profile',  auth: true },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate         = useNavigate();
  const location         = useLocation();

  const handleLogout = () => { logout(); navigate('/login'); };
  const active = path => location.pathname === path;

  return (
    <nav style={styles.nav}>
      <div style={styles.left}>
        <span onClick={() => navigate('/')} style={styles.logo}>🛒 ShopRec</span>
        <div style={styles.links}>
          {NAV_LINKS.filter(l => !l.auth || user).map(({ path, label }) => (
            <span
              key={path}
              onClick={() => navigate(path)}
              style={{ ...styles.link, ...(active(path) ? styles.linkActive : {}) }}
            >
              {label}
            </span>
          ))}
        </div>
      </div>

      <div style={styles.right}>
        {user ? (
          <>
            <span style={styles.greeting}>Hi, {user.username}</span>
            <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
          </>
        ) : (
          <>
            <button onClick={() => navigate('/login')}  style={styles.loginBtn}>Login</button>
            <button onClick={() => navigate('/signup')} style={styles.signupBtn}>Sign Up</button>
          </>
        )}
      </div>
    </nav>
  );
}

const styles = {
  nav       : { background: '#111827', color: '#fff', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 60, position: 'sticky', top: 0, zIndex: 100 },
  left      : { display: 'flex', alignItems: 'center', gap: 32 },
  logo      : { fontWeight: 800, fontSize: 20, cursor: 'pointer', color: '#818cf8' },
  links     : { display: 'flex', gap: 24 },
  link      : { cursor: 'pointer', fontSize: 14, color: '#d1d5db', fontWeight: 400, transition: 'color .15s' },
  linkActive: { color: '#818cf8', fontWeight: 700 },
  right     : { display: 'flex', gap: 12, alignItems: 'center' },
  greeting  : { fontSize: 13, color: '#9ca3af' },
  logoutBtn : { background: 'transparent', color: '#f87171', border: '1px solid #f87171', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: 13 },
  loginBtn  : { background: 'transparent', color: '#d1d5db', border: '1px solid #374151', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: 13 },
  signupBtn : { background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: 13, fontWeight: 600 },
};
