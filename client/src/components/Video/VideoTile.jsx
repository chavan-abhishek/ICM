import { useRef, useEffect } from 'react';

export default function VideoTile({ stream, username, isSelf, isMuted, size = 'normal', isScreenShare, onPin, isPinned }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;

    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }

    const timer = setTimeout(() => {
      if (video.paused) {
        video.play().catch((err) => {
          if (err.name === 'AbortError') return;
          const retryPlay = () => {
            video.play().catch(() => {});
            document.removeEventListener('click', retryPlay);
          };
          document.addEventListener('click', retryPlay);
        });
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [stream]);

  const sizeStyles = SIZE_MAP[size] || SIZE_MAP.normal;

  return (
    <div
      style={{ ...styles.tile, ...sizeStyles }}
      onClick={onPin}
      title={onPin ? 'Click to pin/unpin' : undefined}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={!!isSelf}
        style={{
          ...styles.video,
          transform: isSelf && !isScreenShare ? 'scaleX(-1)' : 'none',
          objectFit: isScreenShare ? 'contain' : 'cover',
        }}
      />

      {/* Avatar fallback when no video */}
      {!stream && (
        <div style={styles.avatarFallback}>
          <div style={styles.avatarCircle}>
            {(username || '?')[0].toUpperCase()}
          </div>
        </div>
      )}

      {/* Bottom overlay with name */}
      <div style={styles.overlay}>
        <div style={styles.nameRow}>
          {isScreenShare && <span style={styles.screenBadge}>🖥️</span>}
          <span style={styles.name}>
            {username || 'Anonymous'}
            {isSelf && ' (You)'}
          </span>
        </div>
        <div style={styles.statusIcons}>
          {isMuted && <span style={styles.mutedIcon}>🔇</span>}
          {isPinned && <span style={styles.pinIcon}>📌</span>}
        </div>
      </div>

      {/* Pin hover indicator */}
      {onPin && (
        <div style={styles.pinOverlay} className="pin-overlay">
          📌
        </div>
      )}
    </div>
  );
}

const SIZE_MAP = {
  large: {
    width: '100%',
    height: '100%',
    borderRadius: 'var(--radius-lg)',
  },
  normal: {
    width: 220,
    height: 165,
    borderRadius: 'var(--radius-md)',
  },
  small: {
    width: 140,
    height: 105,
    borderRadius: 'var(--radius-sm)',
  },
  pip: {
    width: 160,
    height: 120,
    borderRadius: 'var(--radius-md)',
  },
};

const styles = {
  tile: {
    position: 'relative',
    overflow: 'hidden',
    background: '#1a1a2e',
    border: '1px solid var(--border-glass)',
    flexShrink: 0,
    cursor: 'pointer',
    transition: 'all 0.3s ease',
  },
  video: {
    width: '100%',
    height: '100%',
    display: 'block',
  },
  avatarFallback: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #1a1a2e, #2d2d44)',
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: '50%',
    background: 'var(--gradient-primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.4rem',
    fontWeight: 700,
    color: 'white',
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: '6px 10px',
    background: 'linear-gradient(transparent, rgba(0,0,0,0.75))',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nameRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
  },
  name: {
    fontSize: '0.72rem',
    fontWeight: 600,
    color: 'white',
    textShadow: '0 1px 3px rgba(0,0,0,0.5)',
  },
  screenBadge: {
    fontSize: '0.65rem',
  },
  statusIcons: {
    display: 'flex',
    gap: 4,
  },
  mutedIcon: {
    fontSize: '0.65rem',
  },
  pinIcon: {
    fontSize: '0.65rem',
  },
  pinOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.5rem',
    background: 'rgba(0,0,0,0.4)',
    opacity: 0,
    transition: 'opacity 0.2s ease',
    pointerEvents: 'none',
  },
};
