import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        await register(username, password);
      } else {
        await login(username, password);
      }
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  return (
    <div style={styles.page}>
      {/* Animated background */}
      <div style={styles.bgShapes}>
        <div style={{ ...styles.shape, ...styles.shape1 }} />
        <div style={{ ...styles.shape, ...styles.shape2 }} />
        <div style={{ ...styles.shape, ...styles.shape3 }} />
      </div>

      <div style={styles.container} className="fade-in">
        {/* Logo */}
        <div style={styles.header}>
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <rect x="4" y="4" width="40" height="40" rx="12" fill="url(#grad1)" />
            <path d="M14 24 L24 14 L34 24 L24 34 Z" fill="white" opacity="0.9" />
            <circle cx="24" cy="24" r="4" fill="url(#grad1)" />
            <defs>
              <linearGradient id="grad1" x1="0" y1="0" x2="48" y2="48">
                <stop offset="0%" stopColor="#6c63ff" />
                <stop offset="100%" stopColor="#00d4aa" />
              </linearGradient>
            </defs>
          </svg>
          <h1 style={styles.title}>
            {isRegister ? 'Create Account' : 'Welcome Back'}
          </h1>
          <p style={styles.subtitle}>
            {isRegister
              ? 'Sign up to start collaborating on infinite canvases'
              : 'Sign in to your Infinite Canvas Meet account'}
          </p>
        </div>

        {/* Form */}
        <form className="glass" style={styles.card} onSubmit={handleSubmit}>
          {error && (
            <div style={styles.error}>
              <span>⚠️</span> {error}
            </div>
          )}

          <div style={styles.field}>
            <label style={styles.label}>Username</label>
            <input
              className="input"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
              minLength={3}
              required
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input
              className="input"
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>

          <button
            className="btn btn-primary"
            style={styles.submitBtn}
            disabled={loading}
            type="submit"
          >
            {loading ? '...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>

          <div style={styles.toggle}>
            <span style={styles.toggleText}>
              {isRegister ? 'Already have an account?' : "Don't have an account?"}
            </span>
            <button
              type="button"
              style={styles.toggleBtn}
              onClick={() => {
                setIsRegister(!isRegister);
                setError('');
              }}
            >
              {isRegister ? 'Sign In' : 'Sign Up'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  page: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg-primary)',
    position: 'relative',
    overflow: 'hidden',
  },
  bgShapes: {
    position: 'absolute',
    inset: 0,
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  shape: {
    position: 'absolute',
    borderRadius: '50%',
    filter: 'blur(80px)',
    animation: 'float 12s ease-in-out infinite',
  },
  shape1: {
    width: 400,
    height: 400,
    background: 'rgba(108, 99, 255, 0.12)',
    top: '-10%',
    left: '-5%',
  },
  shape2: {
    width: 350,
    height: 350,
    background: 'rgba(0, 212, 170, 0.08)',
    bottom: '-5%',
    right: '-5%',
    animationDelay: '-4s',
  },
  shape3: {
    width: 250,
    height: 250,
    background: 'rgba(255, 107, 157, 0.07)',
    top: '40%',
    left: '60%',
    animationDelay: '-8s',
  },
  container: {
    position: 'relative',
    zIndex: 1,
    width: '100%',
    maxWidth: 420,
    padding: 'var(--space-xl)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 'var(--space-xl)',
  },
  header: {
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 'var(--space-sm)',
  },
  title: {
    fontSize: '1.8rem',
    fontWeight: 800,
    letterSpacing: '-0.02em',
    marginTop: 8,
  },
  subtitle: {
    fontSize: '0.88rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
    maxWidth: 320,
  },
  card: {
    width: '100%',
    padding: 'var(--space-xl)',
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--space-lg)',
  },
  error: {
    background: 'rgba(255, 107, 157, 0.1)',
    border: '1px solid rgba(255, 107, 157, 0.3)',
    borderRadius: 'var(--radius-md)',
    padding: '10px 14px',
    fontSize: '0.82rem',
    color: '#ff6b9d',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--space-sm)',
  },
  label: {
    fontSize: '0.8rem',
    fontWeight: 600,
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  submitBtn: {
    width: '100%',
    padding: '14px',
    fontSize: '1rem',
    marginTop: 4,
  },
  toggle: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: -4,
  },
  toggleText: {
    fontSize: '0.82rem',
    color: 'var(--text-muted)',
  },
  toggleBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--accent-1)',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'var(--font-family)',
  },
};
