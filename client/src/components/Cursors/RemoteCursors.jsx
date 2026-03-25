import { useState, useEffect } from 'react';

export default function RemoteCursors({ socket, panOffset, zoom }) {
    const [cursors, setCursors] = useState(new Map());

    useEffect(() => {
        if (!socket) return;

        const handleCursorMoved = ({ socketId, username, color, x, y }) => {
            setCursors((prev) => {
                const next = new Map(prev);
                next.set(socketId, { username, color, x, y });
                return next;
            });
        };

        const handleUserLeft = ({ socketId }) => {
            setCursors((prev) => {
                const next = new Map(prev);
                next.delete(socketId);
                return next;
            });
        };

        socket.on('cursor-moved', handleCursorMoved);
        socket.on('user-left', handleUserLeft);

        return () => {
            socket.off('cursor-moved', handleCursorMoved);
            socket.off('user-left', handleUserLeft);
        };
    }, [socket]);

    return (
        <div style={styles.layer}>
            {Array.from(cursors.entries()).map(([id, { username, color, x, y }]) => {
                // Transform canvas coords to screen coords
                const screenX = x * zoom + panOffset.x;
                const screenY = y * zoom + panOffset.y;

                return (
                    <div
                        key={id}
                        style={{
                            ...styles.cursor,
                            left: screenX,
                            top: screenY,
                        }}
                    >
                        {/* Cursor arrow */}
                        <svg
                            width="16"
                            height="20"
                            viewBox="0 0 16 20"
                            fill="none"
                            style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.5))' }}
                        >
                            <path
                                d="M0 0 L0 16 L4 12 L8 20 L10 19 L6 11 L12 11 Z"
                                fill={color}
                                stroke="rgba(0,0,0,0.3)"
                                strokeWidth="0.5"
                            />
                        </svg>
                        {/* Name label */}
                        <span
                            style={{
                                ...styles.label,
                                background: color,
                            }}
                        >
                            {username}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

const styles = {
    layer: {
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 50,
        overflow: 'hidden',
    },
    cursor: {
        position: 'absolute',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 2,
        transition: 'left 0.05s linear, top 0.05s linear',
    },
    label: {
        fontSize: '0.6rem',
        fontWeight: 700,
        color: 'white',
        padding: '2px 6px',
        borderRadius: 4,
        whiteSpace: 'nowrap',
        marginTop: 14,
        boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
    },
};
