import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user, token, logout } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      const res = await fetch('/api/rooms/my', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setRooms(data);
      }
    } catch (err) {
      console.error('Failed to fetch rooms:', err);
    }
    setLoading(false);
  };

  const createRoom = async () => {
    setCreating(true);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: `Room-${Date.now()}` }),
      });
      const data = await res.json();
      navigate(`/room/${data.roomId}`);
    } catch (err) {
      console.error('Failed to create room:', err);
    }
    setCreating(false);
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div style={styles.page}>
      {/* Background */}
      <div style={styles.bgShapes}>
        <div style={{ ...styles.shape, width: 500, height: 500, background: 'rgba(108,99,255,0.08)', top: '-10%', left: '-5%' }} />
        <div style={{ ...styles.shape, width: 400, height: 400, background: 'rgba(0,212,170,0.06)', bottom: '-5%', right: '10%', animationDelay: '-4s' }} />
      </div>

      <div style={styles.content} className="fade-in">
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <svg width="32" height="32" viewBox="0 0 48 48" fill="none">
              <rect x="4" y="4" width="40" height="40" rx="12" fill="url(#dgrad)" />
              <path d="M14 24 L24 14 L34 24 L24 34 Z" fill="white" opacity="0.9" />
              <circle cx="24" cy="24" r="4" fill="url(#dgrad)" />
              <defs>
                <linearGradient id="dgrad" x1="0" y1="0" x2="48" y2="48">
                  <stop offset="0%" stopColor="#6c63ff" />
                  <stop offset="100%" stopColor="#00d4aa" />
                </linearGradient>
              </defs>
            </svg>
            <div>
              <h1 style={styles.title}>My Rooms</h1>
              <p style={styles.greeting}>
                Welcome, <strong>{user?.username || 'User'}</strong>
              </p>
            </div>
          </div>
          <div style={styles.headerRight}>
            <button className="btn btn-primary" onClick={createRoom} disabled={creating} style={styles.newBtn}>
              {creating ? '...' : '+ New Room'}
            </button>
            <button className="btn-icon" onClick={logout} title="Logout" style={{ width: 36, height: 36 }}>
              🚪
            </button>
          </div>
        </div>

        {/* Room grid */}
        {loading ? (
          <div style={styles.emptyState}>
            <span style={{ fontSize: '1.5rem', animation: 'pulse 1.5s infinite' }}>⏳</span>
            <p>Loading your rooms...</p>
          </div>
        ) : rooms.length === 0 ? (
          <div style={styles.emptyState}>
            <span style={{ fontSize: '3rem' }}>🎨</span>
            <h2 style={styles.emptyTitle}>No rooms yet</h2>
            <p style={styles.emptyText}>Create your first room to start collaborating!</p>
            <button className="btn btn-primary" onClick={createRoom} style={{ marginTop: 12 }}>
              + Create Room
            </button>
          </div>
        ) : (
          <div style={styles.grid}>
            {rooms.map((room) => (
              <div
                key={room.roomId}
                className="glass"
                style={styles.card}
                onClick={() => navigate(`/room/${room.roomId}`)}
              >
                {/* Thumbnail */}
                <div style={styles.thumbnail}>
                  {room.thumbnail ? (
                    <img
                      src={room.thumbnail}
                      alt={room.name}
                      style={styles.thumbImg}
                    />
                  ) : (
                    <div style={styles.thumbPlaceholder}>
                      <span style={{ fontSize: '2rem' }}>🖼️</span>
                    </div>
                  )}
                </div>

                {/* Info */}
                <div style={styles.cardBody}>
                  <h3 style={styles.cardTitle}>{room.name || 'Untitled Room'}</h3>
                  <div style={styles.cardMeta}>
                    <span style={styles.roomCode}>{room.roomId}</span>
                    <span style={styles.cardDate}>
                      {formatDate(room.lastActive || room.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: {
    width: '100%',
    height: '100%',
    background: 'var(--bg-primary)',
    position: 'relative',
    overflow: 'auto',
  },
  bgShapes: {
    position: 'fixed',
    inset: 0,
    overflow: 'hidden',
    pointerEvents: 'none',
    zIndex: 0,
  },
  shape: {
    position: 'absolute',
    borderRadius: '50%',
    filter: 'blur(100px)',
    animation: 'float 12s ease-in-out infinite',
  },
  content: {
    position: 'relative',
    zIndex: 1,
    maxWidth: 1000,
    margin: '0 auto',
    padding: '40px 32px',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 40,
    flexWrap: 'wrap',
    gap: 16,
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: 800,
    letterSpacing: '-0.02em',
  },
  greeting: {
    fontSize: '0.82rem',
    color: 'var(--text-secondary)',
    marginTop: 2,
  },
  newBtn: {
    padding: '10px 20px',
    fontSize: '0.88rem',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
    gap: 20,
  },
  card: {
    cursor: 'pointer',
    overflow: 'hidden',
    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
    padding: 0,
  },
  thumbnail: {
    width: '100%',
    height: 160,
    overflow: 'hidden',
    borderBottom: '1px solid var(--border-glass)',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  thumbPlaceholder: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg-secondary)',
  },
  cardBody: {
    padding: '14px 16px',
  },
  cardTitle: {
    fontSize: '0.92rem',
    fontWeight: 700,
    marginBottom: 6,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  cardMeta: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roomCode: {
    fontSize: '0.72rem',
    fontFamily: 'monospace',
    color: 'var(--text-muted)',
    background: 'var(--bg-tertiary)',
    padding: '2px 8px',
    borderRadius: 'var(--radius-sm)',
  },
  cardDate: {
    fontSize: '0.72rem',
    color: 'var(--text-muted)',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingTop: 80,
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: '1.3rem',
    fontWeight: 700,
  },
  emptyText: {
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
    maxWidth: 300,
  },
};
