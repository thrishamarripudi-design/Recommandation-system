import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/api';

export default function SignupPage() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [form, setForm]       = useState({ email: '', username: '', password: '', full_name: '' });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authService.signup(form);
      login({ username: res.data.username, email: form.email, id: res.data.user_id, full_name: form.full_name }, res.data.access_token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.detail || 'Signup failed. Try a different email or username.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h2 style={styles.title}>Create account</h2>
        <p style={styles.sub}>Start discovering personalised product recommendations</p>

        {error && <div style={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit}>
          {[
            ['Full Name',  'full_name', 'text'],
            ['Username',   'username',  'text'],
            ['Email',      'email',     'email'],
            ['Password',   'password',  'password'],
          ].map(([label, name, type]) => (
            <div key={name} style={styles.field}>
              <label style={styles.label}>{label}</label>
              <input
                type={type} name={name} value={form[name]}
                onChange={handleChange}
                required={name !== 'full_name'}
                style={styles.input}
                placeholder={label}
              />
            </div>
          ))}
          <button type="submit" disabled={loading} style={styles.btn}>
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p style={styles.footer}>
          Already have an account?{' '}
          <Link to="/login" style={styles.link}>Log in</Link>
        </p>
      </div>
    </div>
  );
}

const styles = {
  page  : { minHeight: 'calc(100vh - 60px)', background: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  card  : { background: '#fff', borderRadius: 16, padding: 40, width: 420, boxShadow: '0 4px 24px rgba(0,0,0,.1)' },
  title : { margin: '0 0 8px', fontSize: 26, fontWeight: 800 },
  sub   : { color: '#6b7280', marginBottom: 28, fontSize: 14 },
  error : { background: '#fee2e2', color: '#dc2626', padding: '10px 14px', borderRadius: 8, marginBottom: 16, fontSize: 13 },
  field : { marginBottom: 14 },
  label : { fontSize: 13, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 },
  input : { width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, boxSizing: 'border-box', outline: 'none' },
  btn   : { width: '100%', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, padding: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer', marginTop: 8 },
  footer: { textAlign: 'center', marginTop: 20, fontSize: 13, color: '#6b7280' },
  link  : { color: '#4f46e5', fontWeight: 600, textDecoration: 'none' },
};
