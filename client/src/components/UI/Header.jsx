import { useState, useEffect } from 'react';

export default function Header({ roomId, participants, username }) {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('icm-theme') || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('icm-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  };

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
  };

  return (
    <div className="glass" style={styles.header}>
      <div style={styles.left}>
        <svg width="24" height="24" viewBox="0 0 48 48" fill="none" style={{ flexShrink: 0 }}>
          <rect x="4" y="4" width="40" height="40" rx="12" fill="url(#hgrad)" />
          <path d="M14 24 L24 14 L34 24 L24 34 Z" fill="white" opacity="0.9" />
          <circle cx="24" cy="24" r="4" fill="url(#hgrad)" />
          <defs>
            <linearGradient id="hgrad" x1="0" y1="0" x2="48" y2="48">
              <stop offset="0%" stopColor="#6c63ff" />
              <stop offset="100%" stopColor="#00d4aa" />
            </linearGradient>
          </defs>
        </svg>
        <span style={styles.brand}>ICM</span>
        <span style={styles.divider}>|</span>
        <span style={styles.roomId}>{roomId}</span>
      </div>

      <div style={styles.right}>
        {/* Participant avatars */}
        <div style={styles.participants}>
          {(participants || []).slice(0, 5).map((p, i) => (
            <div
              key={p.socketId || i}
              style={{
                ...styles.avatar,
                background: p.color || 'var(--accent-1)',
                zIndex: 5 - i,
                marginLeft: i > 0 ? -8 : 0,
              }}
              title={p.username}
            >
              {(p.username || '?')[0].toUpperCase()}
            </div>
          ))}
          {(participants || []).length > 5 && (
            <div style={{ ...styles.avatar, background: 'var(--bg-tertiary)', marginLeft: -8 }}>
              +{participants.length - 5}
            </div>
          )}
        </div>

        {/* Theme toggle */}
        <button
          className="btn-icon"
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          style={{ width: 34, height: 34 }}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>

        {/* Copy link */}
        <button className="btn-icon" onClick={copyLink} title="Copy invite link" style={{ width: 34, height: 34 }}>
          🔗
        </button>
      </div>
    </div>
  );
}

const styles = {
  header: {
    position: 'absolute',
    top: 12,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 150,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 16px',
    minWidth: 320,
    maxWidth: 600,
    gap: 16,
    borderRadius: 'var(--radius-full)',
  },
  left: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  brand: {
    fontWeight: 800,
    fontSize: '0.85rem',
    background: 'var(--gradient-primary)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  divider: {
    color: 'var(--text-muted)',
    fontSize: '0.8rem',
  },
  roomId: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    fontFamily: 'monospace',
    fontWeight: 500,
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  participants: {
    display: 'flex',
    alignItems: 'center',
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.65rem',
    fontWeight: 700,
    color: 'white',
    border: '2px solid var(--bg-primary)',
    position: 'relative',
  },
};
