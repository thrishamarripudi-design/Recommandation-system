// frontend/src/components/ProductImage.jsx
//
// Handles all Amazon dataset image scenarios:
//  1. Valid URL → shows real image
//  2. URL fails to load → shows category icon placeholder
//  3. No URL at all → shows category icon placeholder
//
// Amazon dataset stores images in formats like:
//   - Single URL string: "https://images-na.ssl-images-amazon.com/..."
//   - JSON array string: "['https://...', 'https://...']"
//   - Empty / null / "nan"

import { useState } from 'react';

// Category → emoji icon mapping
const CATEGORY_ICONS = {
  'electronics'       : '💻',
  'computers'         : '🖥️',
  'phones'            : '📱',
  'camera'            : '📷',
  'headphones'        : '🎧',
  'audio'             : '🔊',
  'television'        : '📺',
  'tv'                : '📺',
  'kitchen'           : '🍳',
  'home'              : '🏠',
  'furniture'         : '🪑',
  'tools'             : '🔧',
  'sports'            : '⚽',
  'fitness'           : '🏋️',
  'outdoor'           : '⛺',
  'clothing'          : '👕',
  'shoes'             : '👟',
  'fashion'           : '👗',
  'beauty'            : '💄',
  'health'            : '💊',
  'baby'              : '🍼',
  'toys'              : '🧸',
  'games'             : '🎮',
  'books'             : '📚',
  'music'             : '🎵',
  'movies'            : '🎬',
  'food'              : '🛒',
  'grocery'           : '🛒',
  'pet'               : '🐾',
  'automotive'        : '🚗',
  'garden'            : '🌱',
  'office'            : '🖊️',
  'luggage'           : '🧳',
  'jewelry'           : '💍',
  'watches'           : '⌚',
};

function getCategoryIcon(category) {
  if (!category) return '🛍️';
  const lower = category.toLowerCase();
  for (const [key, icon] of Object.entries(CATEGORY_ICONS)) {
    if (lower.includes(key)) return icon;
  }
  return '🛍️';
}

// Extract a usable URL from various Amazon dataset formats
function extractImageUrl(raw) {
  if (!raw) return null;
  let s = String(raw).trim();
  if (!s || s === 'nan' || s === 'None' || s === 'null') return null;

  // Handle stringified Python list: "['url1', 'url2']"
  if (s.startsWith('[')) {
    try {
      // Replace single quotes with double quotes for JSON.parse
      const jsonStr = s.replace(/'/g, '"');
      const arr = JSON.parse(jsonStr);
      if (Array.isArray(arr) && arr.length > 0) {
        s = String(arr[0]).trim();
      }
    } catch {
      // Try regex fallback
      const match = s.match(/https?:\/\/[^\s'"]+/);
      if (match) s = match[0];
    }
  }

  // Must start with http
  if (!s.startsWith('http://') && !s.startsWith('https://')) return null;
  return s;
}

export default function ProductImage({
  src,
  alt = 'Product',
  category = '',
  height = 180,
  borderRadius = 8,
  style = {},
}) {
  const [failed, setFailed] = useState(false);
  const cleanUrl = extractImageUrl(src);
  const icon     = getCategoryIcon(category);

  const wrapStyle = {
    width       : '100%',
    height,
    borderRadius,
    overflow    : 'hidden',
    background  : 'linear-gradient(135deg, #f0f4ff 0%, #f0fdf4 100%)',
    display     : 'flex',
    alignItems  : 'center',
    justifyContent: 'center',
    ...style,
  };

  if (!cleanUrl || failed) {
    return (
      <div style={wrapStyle}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: height * 0.28, lineHeight: 1 }}>{icon}</div>
          {height > 120 && (
            <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 6 }}>
              {category || 'Product'}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <img
      src={cleanUrl}
      alt={alt}
      onError={() => setFailed(true)}
      style={{
        width       : '100%',
        height,
        objectFit   : 'cover',
        borderRadius,
        display     : 'block',
        ...style,
      }}
    />
  );
}
