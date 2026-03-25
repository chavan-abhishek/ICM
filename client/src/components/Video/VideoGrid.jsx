import { useState } from 'react';
import VideoTile from './VideoTile';

export default function VideoGrid({
    localStream,
    remoteStreams,
    username,
    isCamOn,
    isMicOn,
    onToggleCam,
    onToggleMic,
    onStartVideo,
    onStopVideo,
    isVideoActive,
}) {
    const [collapsed, setCollapsed] = useState(false);

    if (!isVideoActive && !localStream) {
        return (
            <div style={styles.startBtn}>
                <button className="glass" style={styles.joinVideoBtn} onClick={onStartVideo}>
                    <span style={{ fontSize: '1.2rem' }}>📹</span>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Join Video</span>
                </button>
            </div>
        );
    }

    const remoteEntries = Array.from(remoteStreams.entries());

    return (
        <div style={{ ...styles.wrapper, ...(collapsed ? styles.wrapperCollapsed : {}) }}>
            {/* Header */}
            <div style={styles.header}>
                <span style={styles.headerTitle}>
                    📹 Video ({1 + remoteEntries.length})
                </span>
                <button
                    className="btn-icon"
                    onClick={() => setCollapsed(!collapsed)}
                    style={{ width: 28, height: 28, fontSize: '0.7rem' }}
                >
                    {collapsed ? '▲' : '▼'}
                </button>
            </div>

            {!collapsed && (
                <>
                    {/* Video tiles */}
                    <div style={styles.grid}>
                        {localStream && (
                            <VideoTile
                                stream={localStream}
                                username={username}
                                isSelf
                                isMuted={!isMicOn}
                            />
                        )}
                        {remoteEntries.map(([id, stream]) => (
                            <VideoTile
                                key={id}
                                stream={stream}
                                username={`Peer ${id.slice(0, 4)}`}
                            />
                        ))}
                    </div>

                    {/* Controls */}
                    <div style={styles.controls}>
                        <button
                            className={`btn-icon ${!isMicOn ? 'danger' : ''}`}
                            onClick={onToggleMic}
                            title={isMicOn ? 'Mute' : 'Unmute'}
                            style={styles.controlBtn}
                        >
                            {isMicOn ? '🎤' : '🔇'}
                        </button>
                        <button
                            className={`btn-icon ${!isCamOn ? 'danger' : ''}`}
                            onClick={onToggleCam}
                            title={isCamOn ? 'Camera off' : 'Camera on'}
                            style={styles.controlBtn}
                        >
                            {isCamOn ? '📷' : '📷'}
                        </button>
                        <button
                            className="btn-icon danger"
                            onClick={onStopVideo}
                            title="Leave video"
                            style={{ ...styles.controlBtn, background: 'rgba(255,107,157,0.15)' }}
                        >
                            📵
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}

const styles = {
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
        gap: 4,
        padding: '14px 20px',
        cursor: 'pointer',
        border: '1px solid var(--border-glass)',
        color: 'var(--text-primary)',
        transition: 'all 0.2s ease',
    },
    wrapper: {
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
        maxWidth: 360,
    },
    wrapperCollapsed: {
        maxWidth: 200,
    },
    header: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '8px 12px',
        borderBottom: '1px solid var(--border-glass)',
    },
    headerTitle: {
        fontSize: '0.75rem',
        fontWeight: 600,
        color: 'var(--text-secondary)',
    },
    grid: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 4,
        padding: 8,
        maxHeight: 280,
        overflowY: 'auto',
    },
    controls: {
        display: 'flex',
        justifyContent: 'center',
        gap: 8,
        padding: '8px 12px',
        borderTop: '1px solid var(--border-glass)',
    },
    controlBtn: {
        width: 36,
        height: 36,
    },
};
