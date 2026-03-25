import { useRef, useEffect } from 'react';

export default function VideoTile({ stream, username, isSelf, isMuted }) {
    const videoRef = useRef(null);

    useEffect(() => {
        if (videoRef.current && stream) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);

    return (
        <div style={styles.tile}>
            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted={isSelf}
                style={{
                    ...styles.video,
                    transform: isSelf ? 'scaleX(-1)' : 'none',
                }}
            />
            <div style={styles.overlay}>
                <span style={styles.name}>
                    {username || 'Anonymous'}
                    {isSelf && ' (You)'}
                </span>
                {isMuted && <span style={styles.mutedBadge}>🔇</span>}
            </div>
        </div>
    );
}

const styles = {
    tile: {
        position: 'relative',
        width: 160,
        height: 120,
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        background: 'var(--bg-tertiary)',
        border: '1px solid var(--border-glass)',
        flexShrink: 0,
    },
    video: {
        width: '100%',
        height: '100%',
        objectFit: 'cover',
    },
    overlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: '4px 8px',
        background: 'linear-gradient(transparent, rgba(0,0,0,0.7))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    name: {
        fontSize: '0.68rem',
        fontWeight: 600,
        color: 'white',
        textShadow: '0 1px 3px rgba(0,0,0,0.5)',
    },
    mutedBadge: {
        fontSize: '0.7rem',
    },
};
