import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function Home() {
    const [joinId, setJoinId] = useState('');
    const [username, setUsername] = useState('');
    const [creating, setCreating] = useState(false);
    const navigate = useNavigate();

    const createRoom = async () => {
        setCreating(true);
        try {
            const res = await fetch('/api/rooms', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: `Room-${Date.now()}` }),
            });
            const data = await res.json();
            const name = username.trim() || 'Anonymous';
            navigate(`/room/${data.roomId}?user=${encodeURIComponent(name)}`);
        } catch (err) {
            console.error('Failed to create room:', err);
        }
        setCreating(false);
    };

    const joinRoom = () => {
        if (!joinId.trim()) return;
        const name = username.trim() || 'Anonymous';
        navigate(`/room/${joinId.trim()}?user=${encodeURIComponent(name)}`);
    };

    return (
        <div style={styles.page}>
            {/* Animated background shapes */}
            <div style={styles.bgShapes}>
                <div style={{ ...styles.shape, ...styles.shape1 }} />
                <div style={{ ...styles.shape, ...styles.shape2 }} />
                <div style={{ ...styles.shape, ...styles.shape3 }} />
                <div style={{ ...styles.shape, ...styles.shape4 }} />
                <div style={{ ...styles.shape, ...styles.shape5 }} />
            </div>

            <div style={styles.container} className="fade-in">
                {/* Logo & Title */}
                <div style={styles.header}>
                    <div style={styles.logoWrap}>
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
                    </div>
                    <h1 style={styles.title}>
                        Infinite Canvas <span style={styles.titleAccent}>Meet</span>
                    </h1>
                    <p style={styles.subtitle}>
                        Collaborate on an infinite canvas with your team — sketch, diagram, and brainstorm together with built-in video calling.
                    </p>
                </div>

                {/* Card */}
                <div className="glass" style={styles.card}>
                    {/* Username */}
                    <div style={styles.field}>
                        <label style={styles.label}>Your Name</label>
                        <input
                            className="input"
                            placeholder="Enter your name"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                        />
                    </div>

                    {/* Create Room */}
                    <button
                        className="btn btn-primary"
                        style={styles.createBtn}
                        onClick={createRoom}
                        disabled={creating}
                    >
                        {creating ? (
                            <span style={styles.spinner} />
                        ) : (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                                <line x1="12" y1="5" x2="12" y2="19" />
                                <line x1="5" y1="12" x2="19" y2="12" />
                            </svg>
                        )}
                        {creating ? 'Creating...' : 'Create New Room'}
                    </button>

                    {/* Divider */}
                    <div style={styles.divider}>
                        <span style={styles.dividerLine} />
                        <span style={styles.dividerText}>or join existing</span>
                        <span style={styles.dividerLine} />
                    </div>

                    {/* Join Room */}
                    <div style={styles.joinRow}>
                        <input
                            className="input"
                            placeholder="Enter Room ID"
                            value={joinId}
                            onChange={(e) => setJoinId(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && joinRoom()}
                            style={{ flex: 1 }}
                        />
                        <button
                            className="btn btn-secondary"
                            onClick={joinRoom}
                            disabled={!joinId.trim()}
                            style={{ opacity: joinId.trim() ? 1 : 0.5 }}
                        >
                            Join
                        </button>
                    </div>
                </div>

                {/* Features + Login link */}
                <div style={styles.features}>
                    <div style={styles.feature}>
                        <span style={styles.featureIcon}>🎨</span>
                        <span>Infinite Canvas</span>
                    </div>
                    <div style={styles.feature}>
                        <span style={styles.featureIcon}>👥</span>
                        <span>Real-time Collab</span>
                    </div>
                    <div style={styles.feature}>
                        <span style={styles.featureIcon}>📹</span>
                        <span>Video Calling</span>
                    </div>
                </div>

                <Link to="/login" style={styles.loginLink}>
                    Have an account? <strong>Sign in</strong> to save your rooms →
                </Link>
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
        width: 500,
        height: 500,
        background: 'rgba(108, 99, 255, 0.12)',
        top: '-10%',
        left: '-5%',
        animationDelay: '0s',
    },
    shape2: {
        width: 400,
        height: 400,
        background: 'rgba(0, 212, 170, 0.08)',
        top: '50%',
        right: '-5%',
        animationDelay: '-4s',
    },
    shape3: {
        width: 300,
        height: 300,
        background: 'rgba(255, 107, 157, 0.08)',
        bottom: '-5%',
        left: '30%',
        animationDelay: '-8s',
    },
    shape4: {
        width: 200,
        height: 200,
        background: 'rgba(108, 99, 255, 0.06)',
        top: '20%',
        right: '20%',
        animationDelay: '-2s',
    },
    shape5: {
        width: 150,
        height: 150,
        background: 'rgba(0, 212, 170, 0.06)',
        bottom: '20%',
        left: '10%',
        animationDelay: '-6s',
    },
    container: {
        position: 'relative',
        zIndex: 1,
        width: '100%',
        maxWidth: 460,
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
        gap: 'var(--space-md)',
    },
    logoWrap: {
        marginBottom: 'var(--space-sm)',
    },
    title: {
        fontSize: '2.2rem',
        fontWeight: 800,
        letterSpacing: '-0.03em',
        lineHeight: 1.1,
    },
    titleAccent: {
        background: 'var(--gradient-primary)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
    },
    subtitle: {
        fontSize: '0.95rem',
        color: 'var(--text-secondary)',
        lineHeight: 1.6,
        maxWidth: 380,
    },
    card: {
        width: '100%',
        padding: 'var(--space-xl)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-lg)',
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
    createBtn: {
        width: '100%',
        padding: '14px',
        fontSize: '1rem',
    },
    divider: {
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-md)',
    },
    dividerLine: {
        flex: 1,
        height: 1,
        background: 'var(--border-glass)',
    },
    dividerText: {
        fontSize: '0.8rem',
        color: 'var(--text-muted)',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        fontWeight: 500,
    },
    joinRow: {
        display: 'flex',
        gap: 'var(--space-sm)',
    },
    features: {
        display: 'flex',
        gap: 'var(--space-xl)',
    },
    feature: {
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-sm)',
        fontSize: '0.82rem',
        color: 'var(--text-secondary)',
        fontWeight: 500,
    },
    featureIcon: {
        fontSize: '1.1rem',
    },
    loginLink: {
        fontSize: '0.82rem',
        color: 'var(--text-muted)',
        textDecoration: 'none',
        transition: 'color 0.2s ease',
    },
    spinner: {
        width: 18,
        height: 18,
        border: '2px solid rgba(255,255,255,0.3)',
        borderTopColor: 'white',
        borderRadius: '50%',
        animation: 'spin 0.6s linear infinite',
    },
};
