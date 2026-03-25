import { useRef, useState, useCallback } from 'react';
import { screenToCanvas, generateId, pointInRect, pointInEllipse, pointNearPath } from '../../utils/canvasUtils';
import rough from 'roughjs';

const TOOLS = {
    PENCIL: 'pencil',
    RECTANGLE: 'rectangle',
    ELLIPSE: 'ellipse',
    LINE: 'line',
    TEXT: 'text',
    ERASER: 'eraser',
    SELECT: 'select',
    PAN: 'pan',
};

export { TOOLS };

export default function useCanvas({ onElementDraw, onElementErase }) {
    const [elements, setElements] = useState([]);
    const [activeTool, setActiveTool] = useState(TOOLS.PENCIL);
    const [strokeColor, setStrokeColor] = useState('#f0f0f5');
    const [strokeWidth, setStrokeWidth] = useState(2);
    const [fillColor, setFillColor] = useState('transparent');
    const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);

    const isDrawing = useRef(false);
    const currentElement = useRef(null);
    const panStart = useRef(null);
    const lastPanOffset = useRef({ x: 0, y: 0 });

    // Set elements from server
    const loadElements = useCallback((els) => {
        setElements(els || []);
    }, []);

    // Add/update element from remote
    const updateElement = useCallback((element) => {
        setElements((prev) => {
            const idx = prev.findIndex((el) => el.id === element.id);
            if (idx >= 0) {
                const next = [...prev];
                next[idx] = element;
                return next;
            }
            return [...prev, element];
        });
    }, []);

    // Remove element from remote
    const removeElement = useCallback((elementId) => {
        setElements((prev) => prev.filter((el) => el.id !== elementId));
    }, []);

    // Clear all
    const clearAll = useCallback(() => {
        setElements([]);
    }, []);

    const getCanvasPoint = useCallback(
        (clientX, clientY) => screenToCanvas(clientX, clientY, panOffset.x, panOffset.y, zoom),
        [panOffset, zoom]
    );

    const handlePointerDown = useCallback(
        (e) => {
            const { clientX, clientY } = e;
            const pt = getCanvasPoint(clientX, clientY);

            if (activeTool === TOOLS.PAN || e.button === 1) {
                panStart.current = { x: clientX, y: clientY };
                lastPanOffset.current = { ...panOffset };
                return;
            }

            if (activeTool === TOOLS.ERASER) {
                // Hit-test
                setElements((prev) => {
                    const hit = prev.find((el) => hitTest(el, pt.x, pt.y));
                    if (hit) {
                        onElementErase?.(hit.id);
                        return prev.filter((el) => el.id !== hit.id);
                    }
                    return prev;
                });
                return;
            }

            if (activeTool === TOOLS.TEXT) {
                const text = prompt('Enter text:');
                if (text) {
                    const el = {
                        id: generateId(),
                        type: 'text',
                        x: pt.x,
                        y: pt.y,
                        text,
                        color: strokeColor,
                        fontSize: Math.max(16, strokeWidth * 8),
                    };
                    setElements((prev) => [...prev, el]);
                    onElementDraw?.(el);
                }
                return;
            }

            isDrawing.current = true;

            const el = {
                id: generateId(),
                type: activeTool,
                x: pt.x,
                y: pt.y,
                strokeColor,
                strokeWidth,
                fillColor,
            };

            if (activeTool === TOOLS.PENCIL) {
                el.points = [{ x: pt.x, y: pt.y }];
            } else {
                el.x2 = pt.x;
                el.y2 = pt.y;
                el.width = 0;
                el.height = 0;
            }

            currentElement.current = el;
        },
        [activeTool, panOffset, zoom, strokeColor, strokeWidth, fillColor, getCanvasPoint, onElementDraw, onElementErase]
    );

    const handlePointerMove = useCallback(
        (e) => {
            const { clientX, clientY } = e;

            // Panning
            if (panStart.current) {
                const dx = clientX - panStart.current.x;
                const dy = clientY - panStart.current.y;
                setPanOffset({
                    x: lastPanOffset.current.x + dx,
                    y: lastPanOffset.current.y + dy,
                });
                return { isPanning: true };
            }

            if (!isDrawing.current || !currentElement.current) return null;

            const pt = getCanvasPoint(clientX, clientY);
            const el = { ...currentElement.current };

            if (el.type === TOOLS.PENCIL) {
                el.points = [...el.points, { x: pt.x, y: pt.y }];
            } else if (el.type === TOOLS.LINE) {
                el.x2 = pt.x;
                el.y2 = pt.y;
            } else {
                el.width = pt.x - el.x;
                el.height = pt.y - el.y;
            }

            currentElement.current = el;
            // Force re-render by updating elements with the current drawing
            setElements((prev) => {
                const idx = prev.findIndex((p) => p.id === el.id);
                if (idx >= 0) {
                    const next = [...prev];
                    next[idx] = el;
                    return next;
                }
                return [...prev, el];
            });

            return { x: pt.x, y: pt.y };
        },
        [getCanvasPoint]
    );

    const handlePointerUp = useCallback(() => {
        if (panStart.current) {
            panStart.current = null;
            return;
        }

        if (isDrawing.current && currentElement.current) {
            const el = currentElement.current;
            onElementDraw?.(el);
        }

        isDrawing.current = false;
        currentElement.current = null;
    }, [onElementDraw]);

    const handleWheel = useCallback(
        (e) => {
            e.preventDefault();
            const scaleBy = 1.05;
            const direction = e.deltaY < 0 ? 1 : -1;
            const newZoom = Math.min(5, Math.max(0.1, zoom * (direction > 0 ? scaleBy : 1 / scaleBy)));

            // Zoom toward cursor
            const mx = e.clientX;
            const my = e.clientY;
            const newPanX = mx - ((mx - panOffset.x) / zoom) * newZoom;
            const newPanY = my - ((my - panOffset.y) / zoom) * newZoom;

            setZoom(newZoom);
            setPanOffset({ x: newPanX, y: newPanY });
        },
        [zoom, panOffset]
    );

    // Render all elements onto the canvas
    const renderCanvas = useCallback(
        (canvas) => {
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            const rc = rough.canvas(canvas);
            const dpr = window.devicePixelRatio || 1;

            canvas.width = canvas.offsetWidth * dpr;
            canvas.height = canvas.offsetHeight * dpr;
            ctx.scale(dpr, dpr);

            ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);

            // Draw grid
            drawGrid(ctx, panOffset, zoom, canvas.offsetWidth, canvas.offsetHeight);

            ctx.save();
            ctx.translate(panOffset.x, panOffset.y);
            ctx.scale(zoom, zoom);

            elements.forEach((el) => {
                try {
                    drawElement(ctx, rc, el);
                } catch (e) {
                    // skip invalid elements
                }
            });

            ctx.restore();
        },
        [elements, panOffset, zoom]
    );

    return {
        elements,
        activeTool,
        strokeColor,
        strokeWidth,
        fillColor,
        panOffset,
        zoom,
        setActiveTool,
        setStrokeColor,
        setStrokeWidth,
        setFillColor,
        loadElements,
        updateElement,
        removeElement,
        clearAll,
        handlePointerDown,
        handlePointerMove,
        handlePointerUp,
        handleWheel,
        renderCanvas,
        setElements,
        getCanvasPoint,
    };
}

// ─── Rendering helpers ────────────────────────────────────────

function drawGrid(ctx, panOffset, zoom, w, h) {
    const gridSize = 50 * zoom;
    if (gridSize < 10) return; // Too small to show

    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;

    const offX = panOffset.x % gridSize;
    const offY = panOffset.y % gridSize;

    for (let x = offX; x < w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
    }
    for (let y = offY; y < h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }
    ctx.restore();
}

function drawElement(ctx, rc, el) {
    const opts = {
        stroke: el.strokeColor || '#f0f0f5',
        strokeWidth: el.strokeWidth || 2,
        fill: el.fillColor && el.fillColor !== 'transparent' ? el.fillColor : undefined,
        fillStyle: 'hachure',
        roughness: 1,
        seed: hashString(el.id),
    };

    switch (el.type) {
        case 'pencil': {
            if (!el.points || el.points.length < 2) return;
            ctx.save();
            ctx.strokeStyle = opts.stroke;
            ctx.lineWidth = opts.strokeWidth;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(el.points[0].x, el.points[0].y);
            for (let i = 1; i < el.points.length; i++) {
                const midX = (el.points[i - 1].x + el.points[i].x) / 2;
                const midY = (el.points[i - 1].y + el.points[i].y) / 2;
                ctx.quadraticCurveTo(el.points[i - 1].x, el.points[i - 1].y, midX, midY);
            }
            ctx.stroke();
            ctx.restore();
            break;
        }
        case 'rectangle': {
            const w = el.width || 0;
            const h = el.height || 0;
            rc.rectangle(el.x, el.y, w, h, opts);
            break;
        }
        case 'ellipse': {
            const w = el.width || 0;
            const h = el.height || 0;
            rc.ellipse(el.x + w / 2, el.y + h / 2, Math.abs(w), Math.abs(h), opts);
            break;
        }
        case 'line': {
            rc.line(el.x, el.y, el.x2, el.y2, opts);
            break;
        }
        case 'text': {
            ctx.save();
            ctx.font = `${el.fontSize || 16}px Inter, sans-serif`;
            ctx.fillStyle = el.color || '#f0f0f5';
            ctx.fillText(el.text, el.x, el.y);
            ctx.restore();
            break;
        }
        default:
            break;
    }
}

function hitTest(el, px, py) {
    const threshold = 10;
    switch (el.type) {
        case 'pencil':
            return pointNearPath(px, py, el.points || [], threshold);
        case 'rectangle':
            return pointInRect(px, py, el.x, el.y, el.width || 0, el.height || 0);
        case 'ellipse': {
            const w = el.width || 0;
            const h = el.height || 0;
            return pointInEllipse(px, py, el.x + w / 2, el.y + h / 2, Math.abs(w) / 2, Math.abs(h) / 2);
        }
        case 'line':
            return false; // simplified
        case 'text':
            return pointInRect(px, py, el.x, el.y - 20, 200, 30);
        default:
            return false;
    }
}

function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = (hash << 5) - hash + str.charCodeAt(i);
        hash |= 0;
    }
    return Math.abs(hash);
}
