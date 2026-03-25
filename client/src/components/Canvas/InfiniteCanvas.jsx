import { useRef, useEffect, useCallback } from 'react';
import useCanvas, { TOOLS } from './useCanvas';
import Toolbar from './Toolbar';

export default function InfiniteCanvas({ socket, roomId }) {
    const canvasRef = useRef(null);

    const onElementDraw = useCallback(
        (element) => {
            socket?.emit('draw-element', { roomId, element });
        },
        [socket, roomId]
    );

    const onElementErase = useCallback(
        (elementId) => {
            socket?.emit('erase-element', { roomId, elementId });
        },
        [socket, roomId]
    );

    const {
        elements,
        activeTool,
        strokeColor,
        strokeWidth,
        handlePointerDown,
        handlePointerMove,
        handlePointerUp,
        handleWheel,
        renderCanvas,
        setActiveTool,
        setStrokeColor,
        setStrokeWidth,
        loadElements,
        updateElement,
        removeElement,
        clearAll,
        panOffset,
        zoom,
        getCanvasPoint,
    } = useCanvas({ onElementDraw, onElementErase });

    // Listen for remote events
    useEffect(() => {
        if (!socket) return;

        const handleRoomState = ({ elements: els }) => {
            loadElements(els);
        };

        const handleElementUpdated = ({ element }) => {
            updateElement(element);
        };

        const handleElementErased = ({ elementId }) => {
            removeElement(elementId);
        };

        const handleCanvasCleared = () => {
            clearAll();
        };

        socket.on('room-state', handleRoomState);
        socket.on('element-updated', handleElementUpdated);
        socket.on('element-erased', handleElementErased);
        socket.on('canvas-cleared', handleCanvasCleared);

        return () => {
            socket.off('room-state', handleRoomState);
            socket.off('element-updated', handleElementUpdated);
            socket.off('element-erased', handleElementErased);
            socket.off('canvas-cleared', handleCanvasCleared);
        };
    }, [socket, loadElements, updateElement, removeElement, clearAll]);

    // Render loop
    useEffect(() => {
        let animId;
        const loop = () => {
            renderCanvas(canvasRef.current);
            animId = requestAnimationFrame(loop);
        };
        loop();
        return () => cancelAnimationFrame(animId);
    }, [renderCanvas]);

    // Resize handler
    useEffect(() => {
        const handleResize = () => {
            if (canvasRef.current) {
                canvasRef.current.style.width = '100%';
                canvasRef.current.style.height = '100%';
            }
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Cursor move broadcast
    const onPointerMove = useCallback(
        (e) => {
            const result = handlePointerMove(e);
            // Broadcast cursor position
            if (socket && roomId) {
                const pt = getCanvasPoint(e.clientX, e.clientY);
                socket.emit('cursor-move', { roomId, x: pt.x, y: pt.y });
            }
        },
        [handlePointerMove, socket, roomId, getCanvasPoint]
    );

    const onClear = useCallback(() => {
        clearAll();
        socket?.emit('clear-canvas', { roomId });
    }, [clearAll, socket, roomId]);

    const getCursorClass = () => {
        switch (activeTool) {
            case TOOLS.PAN: return 'cursor-grab';
            case TOOLS.ERASER: return 'cursor-eraser';
            case TOOLS.SELECT: return '';
            default: return 'cursor-draw';
        }
    };

    return (
        <div style={styles.canvasWrap}>
            <canvas
                ref={canvasRef}
                className={getCursorClass()}
                style={styles.canvas}
                onPointerDown={handlePointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                onWheel={handleWheel}
            />
            <Toolbar
                activeTool={activeTool}
                strokeColor={strokeColor}
                strokeWidth={strokeWidth}
                onToolChange={setActiveTool}
                onColorChange={setStrokeColor}
                onWidthChange={setStrokeWidth}
                onClear={onClear}
            />
            {/* Zoom indicator */}
            <div className="glass" style={styles.zoomBadge}>
                {Math.round(zoom * 100)}%
            </div>
        </div>
    );
}

const styles = {
    canvasWrap: {
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: 'var(--bg-primary)',
    },
    canvas: {
        width: '100%',
        height: '100%',
        display: 'block',
        touchAction: 'none',
    },
    zoomBadge: {
        position: 'absolute',
        bottom: 16,
        left: 16,
        padding: '6px 14px',
        fontSize: '0.75rem',
        fontWeight: 600,
        color: 'var(--text-secondary)',
        zIndex: 100,
        borderRadius: 'var(--radius-sm)',
    },
};
