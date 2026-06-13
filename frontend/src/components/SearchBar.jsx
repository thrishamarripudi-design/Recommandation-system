import { useState } from 'react';

export default function SearchBar({ value, onChange, placeholder = 'Search products or brands…' }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ ...styles.wrap, borderColor: focused ? '#4f46e5' : '#d1d5db' }}>
      <span style={styles.icon}>🔍</span>
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        style={styles.input}
      />
      {value && (
        <button onClick={() => onChange('')} style={styles.clearBtn}>✕</button>
      )}
    </div>
  );
}

const styles = {
  wrap    : { display: 'flex', alignItems: 'center', flex: 1, minWidth: 220, border: '1px solid', borderRadius: 8, background: '#fff', padding: '0 12px', transition: 'border-color .15s' },
  icon    : { fontSize: 14, color: '#9ca3af', marginRight: 6 },
  input   : { flex: 1, border: 'none', outline: 'none', fontSize: 14, padding: '10px 0', background: 'transparent' },
  clearBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 13, padding: '0 0 0 6px' },
};
