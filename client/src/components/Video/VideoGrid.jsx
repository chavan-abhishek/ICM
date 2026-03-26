import { useState, useCallback } from 'react';
import VideoTile from './VideoTile';

export default function VideoGrid({
  localStream,
  screenStream,
  remoteStreams,
  username,
  isCamOn,
  isMicOn,
  isScreenSharing,
  screenSharerId,
  onToggleCam,
  onToggleMic,
  onStartVideo,
  onStopVideo,
  onStartScreenShare,
  onStopScreenShare,
  isVideoActive,
}) {
  const [viewMode, setViewMode] = useState('sidebar'); // 'sidebar' | 'fullscreen'
  const [pinnedId, setPinnedId] = useState(null);

  // Build participant list
  const remoteEntries = Array.from(remoteStreams.entries());
  const allParticipants = [];

  // Add self
  if (localStream) {
    allParticipants.push({
      id: 'self',
      stream: localStream,
      username,
      isSelf: true,
      isMuted: !isMicOn,
    });
  }

  // Add remote peers
  remoteEntries.forEach(([id, stream]) => {
    allParticipants.push({
      id,
      stream,
      username: `Peer ${id.slice(0, 4)}`,
      isSelf: false,
      isScreenShare: screenSharerId === id,
    });
  });

  const pinnedParticipant = pinnedId
    ? allParticipants.find((p) => p.id === pinnedId)
    : null;

  const unpinnedParticipants = pinnedId
    ? allParticipants.filter((p) => p.id !== pinnedId)
    : allParticipants;

  const handlePin = useCallback((id) => {
    setPinnedId((prev) => (prev === id ? null : id));
  }, []);

  // Not joined yet — show the join button
  if (!isVideoActive && !localStream) {
    return (
      <div style={styles.startBtn}>
        <button className="glass" style={styles.joinVideoBtn} onClick={onStartVideo}>
          <span style={{ fontSize: '1.4rem' }}>📹</span>
          <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Join Video</span>
        </button>
      </div>
    );
  }

  // --- FULLSCREEN MODE ---
  if (viewMode === 'fullscreen') {
    return (
      <div style={styles.fullscreenOverlay}>
        {/* Main area */}
        <div style={styles.fullscreenMain}>
          {pinnedParticipant ? (
            <VideoTile
              stream={pinnedParticipant.stream}
              username={pinnedParticipant.username}
              isSelf={pinnedParticipant.isSelf}
              isMuted={pinnedParticipant.isMuted}
              isScreenShare={pinnedParticipant.isScreenShare}
              size="large"
            />
          ) : allParticipants.length === 1 ? (
            <VideoTile
              stream={allParticipants[0].stream}
              username={allParticipants[0].username}
              isSelf={allParticipants[0].isSelf}
              isMuted={allParticipants[0].isMuted}
              size="large"
            />
          ) : (
            <div style={styles.meetGrid}>
              {allParticipants.map((p) => (
                <div key={p.id} style={styles.meetGridItem}>
                  <VideoTile
                    stream={p.stream}
                    username={p.username}
                    isSelf={p.isSelf}
                    isMuted={p.isMuted}
                    isScreenShare={p.isScreenShare}
                    size="large"
                    onPin={() => handlePin(p.id)}
                    isPinned={pinnedId === p.id}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Side strip of thumbnails when pinned */}
        {pinnedParticipant && unpinnedParticipants.length > 0 && (
          <div style={styles.fullscreenSidebar}>
            {unpinnedParticipants.map((p) => (
              <VideoTile
                key={p.id}
                stream={p.stream}
                username={p.username}
                isSelf={p.isSelf}
                isMuted={p.isMuted}
                isScreenShare={p.isScreenShare}
                size="small"
                onPin={() => handlePin(p.id)}
              />
            ))}
          </div>
        )}

        {/* Floating controls bar */}
        <div className="glass" style={styles.fullscreenControls}>
          <button className={`btn-icon ${!isMicOn ? 'danger' : ''}`} onClick={onToggleMic} style={styles.ctrlBtn} title="Mic">
            {isMicOn ? '🎤' : '🔇'}
          </button>
          <button className={`btn-icon ${!isCamOn ? 'danger' : ''}`} onClick={onToggleCam} style={styles.ctrlBtn} title="Camera">
            {isCamOn ? '📷' : '📷'}
          </button>
          <button
            className={`btn-icon ${isScreenSharing ? 'active' : ''}`}
            onClick={isScreenSharing ? onStopScreenShare : onStartScreenShare}
            style={styles.ctrlBtn}
            title={isScreenSharing ? 'Stop sharing' : 'Share screen'}
          >
            🖥️
          </button>
          <div style={styles.ctrlDivider} />
          <button
            className="btn-icon"
            onClick={() => setViewMode('sidebar')}
            style={styles.ctrlBtn}
            title="Back to canvas"
          >
            🎨
          </button>
          <button
            className="btn-icon danger"
            onClick={() => { onStopVideo(); setViewMode('sidebar'); }}
            style={{ ...styles.ctrlBtn, background: 'rgba(255,107,157,0.15)' }}
            title="Leave call"
          >
            📵
          </button>
        </div>
      </div>
    );
  }

  // --- SIDEBAR MODE (default) ---
  return (
    <div style={styles.sidebarWrapper}>
      {/* Header */}
      <div style={styles.sidebarHeader}>
        <span style={styles.headerTitle}>
          📹 {allParticipants.length} in call
        </span>
        <div style={styles.headerActions}>
          <button
            className="btn-icon"
            onClick={() => setViewMode('fullscreen')}
            style={{ width: 28, height: 28, fontSize: '0.75rem' }}
            title="Fullscreen video"
          >
            ⛶
          </button>
        </div>
      </div>

      {/* Pinned / main view */}
      {pinnedParticipant && (
        <div style={styles.pinnedArea}>
          <VideoTile
            stream={pinnedParticipant.stream}
            username={pinnedParticipant.username}
            isSelf={pinnedParticipant.isSelf}
            isMuted={pinnedParticipant.isMuted}
            isScreenShare={pinnedParticipant.isScreenShare}
            size="normal"
            onPin={() => handlePin(pinnedParticipant.id)}
            isPinned
          />
        </div>
      )}

      {/* Thumbnail grid */}
      <div style={styles.thumbGrid}>
        {(pinnedParticipant ? unpinnedParticipants : allParticipants).map((p) => (
          <VideoTile
            key={p.id}
            stream={p.stream}
            username={p.username}
            isSelf={p.isSelf}
            isMuted={p.isMuted}
            isScreenShare={p.isScreenShare}
            size={pinnedParticipant ? 'small' : 'pip'}
            onPin={() => handlePin(p.id)}
            isPinned={pinnedId === p.id}
          />
        ))}
      </div>

      {/* Control bar */}
      <div style={styles.controlBar}>
        <button className={`btn-icon ${!isMicOn ? 'danger' : ''}`} onClick={onToggleMic} style={styles.ctrlBtn} title="Mic">
          {isMicOn ? '🎤' : '🔇'}
        </button>
        <button className={`btn-icon ${!isCamOn ? 'danger' : ''}`} onClick={onToggleCam} style={styles.ctrlBtn} title="Camera">
          {isCamOn ? '📷' : '📷'}
        </button>
        <button
          className={`btn-icon ${isScreenSharing ? 'active' : ''}`}
          onClick={isScreenSharing ? onStopScreenShare : onStartScreenShare}
          style={styles.ctrlBtn}
          title={isScreenSharing ? 'Stop sharing' : 'Share screen'}
        >
          🖥️
        </button>
        <div style={styles.ctrlDivider} />
        <button
          className="btn-icon danger"
          onClick={onStopVideo}
          style={{ ...styles.ctrlBtn, background: 'rgba(255,107,157,0.12)' }}
          title="Leave call"
        >
          📵
        </button>
      </div>
    </div>
  );
}

const styles = {
  // ─── JOIN BUTTON ──────────────────────────────────────────
  startBtn: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    zIndex: 200,
  },
  joinVideoBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    padding: '16px 24px',
    cursor: 'pointer',
    border: '1px solid var(--border-glass)',
    color: 'var(--text-primary)',
    transition: 'all 0.2s ease',
    borderRadius: 'var(--radius-lg)',
  },

  // ─── SIDEBAR MODE ────────────────────────────────────────
  sidebarWrapper: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    zIndex: 200,
    background: 'var(--bg-glass)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid var(--border-glass)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: 'var(--shadow-lg)',
    overflow: 'hidden',
    maxWidth: 380,
    display: 'flex',
    flexDirection: 'column',
  },
  sidebarHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 14px',
    borderBottom: '1px solid var(--border-glass)',
  },
  headerTitle: {
    fontSize: '0.78rem',
    fontWeight: 600,
    color: 'var(--text-secondary)',
  },
  headerActions: {
    display: 'flex',
    gap: 4,
  },
  pinnedArea: {
    padding: 8,
    borderBottom: '1px solid var(--border-glass)',
  },
  thumbGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
    padding: 8,
    maxHeight: 300,
    overflowY: 'auto',
  },
  controlBar: {
    display: 'flex',
    justifyContent: 'center',
    gap: 8,
    padding: '10px 14px',
    borderTop: '1px solid var(--border-glass)',
  },

  // ─── FULLSCREEN MODE ─────────────────────────────────────
  fullscreenOverlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 1000,
    background: '#0a0a0f',
    display: 'flex',
    flexDirection: 'row',
  },
  fullscreenMain: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    overflow: 'hidden',
  },
  meetGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: 8,
    width: '100%',
    height: '100%',
    padding: 8,
  },
  meetGridItem: {
    position: 'relative',
    width: '100%',
    height: '100%',
    minHeight: 200,
  },
  fullscreenSidebar: {
    width: 180,
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    padding: '12px 8px',
    overflowY: 'auto',
    borderLeft: '1px solid rgba(255,255,255,0.06)',
    background: 'rgba(10,10,15,0.95)',
  },

  // ─── CONTROLS ─────────────────────────────────────────────
  fullscreenControls: {
    position: 'fixed',
    bottom: 20,
    left: '50%',
    transform: 'translateX(-50%)',
    display: 'flex',
    gap: 8,
    padding: '10px 20px',
    borderRadius: 'var(--radius-full)',
    zIndex: 1010,
  },
  ctrlBtn: {
    width: 40,
    height: 40,
  },
  ctrlDivider: {
    width: 1,
    background: 'var(--border-glass)',
    margin: '4px 4px',
  },
};
