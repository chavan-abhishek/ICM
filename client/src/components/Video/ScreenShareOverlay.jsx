import { useRef, useEffect } from 'react';

export default function ScreenShareOverlay({ stream, sharerName, onBackToCanvas, isSelf, onStopSharing }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;
    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }
    const timer = setTimeout(() => {
      if (video.paused) video.play().catch(() => {});
    }, 100);
    return () => clearTimeout(timer);
  }, [stream]);

  return (
    <div style={styles.overlay}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isSelf}
        style={styles.video}
      />

      {/* Top bar */}
      <div style={styles.topBar}>
        <div style={styles.sharerInfo}>
          <span style={styles.screenIcon}>🖥️</span>
          <span style={styles.sharerName}>
            {isSelf ? 'You are' : `${sharerName} is`} presenting
          </span>
        </div>
        <div style={styles.topActions}>
          <button
            className="btn-icon"
            onClick={onBackToCanvas}
            style={styles.actionBtn}
            title="Back to canvas"
          >
            🎨 Canvas
          </button>
          {isSelf && (
            <button
              className="btn-icon danger"
              onClick={onStopSharing}
              style={{ ...styles.actionBtn, background: 'rgba(255,107,157,0.2)' }}
              title="Stop presenting"
            >
              ⏹ Stop
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'absolute',
    inset: 0,
    zIndex: 50,
    background: '#000',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  video: {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    display: 'block',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 20px',
    background: 'linear-gradient(rgba(0,0,0,0.7), transparent)',
    zIndex: 60,
  },
  sharerInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  screenIcon: {
    fontSize: '1.1rem',
  },
  sharerName: {
    fontSize: '0.85rem',
    fontWeight: 600,
    color: 'white',
  },
  topActions: {
    display: 'flex',
    gap: 8,
  },
  actionBtn: {
    width: 'auto',
    height: 36,
    padding: '0 14px',
    fontSize: '0.75rem',
    fontWeight: 600,
    gap: 6,
    display: 'flex',
    alignItems: 'center',
    color: 'white',
  },
};
