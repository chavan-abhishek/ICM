import { useRef, useState, useCallback } from 'react';
import { screenToCanvas, generateId, pointInRect, pointInEllipse, pointNearPath, pointNearLine } from '../../utils/canvasUtils';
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
  STICKY: 'sticky',
};

export { TOOLS };

const MAX_HISTORY = 50;

export default function useCanvas({ onElementDraw, onElementErase }) {
  const [elements, setElements] = useState([]);
  const [activeTool, setActiveTool] = useState(TOOLS.PENCIL);
  const [strokeColor, setStrokeColor] = useState('#f0f0f5');
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [fillColor, setFillColor] = useState('transparent');
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [selectedElementId, setSelectedElementId] = useState(null);

  const isDrawing = useRef(false);
  const currentElement = useRef(null);
  const panStart = useRef(null);
  const lastPanOffset = useRef({ x: 0, y: 0 });
  const dragTarget = useRef(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const dragStartPos = useRef(null);

  // ─── Undo / Redo ───────────────────────────────────────────
  const historyRef = useRef([]);
  const historyIdxRef = useRef(-1);

  const pushHistory = useCallback((els) => {
    const idx = historyIdxRef.current;
    const trimmed = historyRef.current.slice(0, idx + 1);
    trimmed.push(JSON.parse(JSON.stringify(els)));
    if (trimmed.length > MAX_HISTORY) trimmed.shift();
    historyRef.current = trimmed;
    historyIdxRef.current = trimmed.length - 1;
  }, []);

  const undo = useCallback(() => {
    if (historyIdxRef.current <= 0) return;
    historyIdxRef.current -= 1;
    const snapshot = historyRef.current[historyIdxRef.current];
    setElements(JSON.parse(JSON.stringify(snapshot)));
  }, []);

  const redo = useCallback(() => {
    if (historyIdxRef.current >= historyRef.current.length - 1) return;
    historyIdxRef.current += 1;
    const snapshot = historyRef.current[historyIdxRef.current];
    setElements(JSON.parse(JSON.stringify(snapshot)));
  }, []);

  // Set elements from server
  const loadElements = useCallback((els) => {
    const loaded = els || [];
    setElements(loaded);
    pushHistory(loaded);
  }, [pushHistory]);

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
    pushHistory([]);
  }, [pushHistory]);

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
        setElements((prev) => {
          const hit = prev.find((el) => hitTest(el, pt.x, pt.y));
          if (hit) {
            onElementErase?.(hit.id);
            const next = prev.filter((el) => el.id !== hit.id);
            pushHistory(next);
            return next;
          }
          return prev;
        });
        return;
      }

      // Select tool — pick up any element
      if (activeTool === TOOLS.SELECT) {
        const hit = [...elements].reverse().find((el) => hitTest(el, pt.x, pt.y));
        if (hit) {
          dragTarget.current = hit;
          const bounds = getElementBounds(hit);
          dragOffset.current = { x: pt.x - bounds.x, y: pt.y - bounds.y };
          dragStartPos.current = { x: bounds.x, y: bounds.y };
          setSelectedElementId(hit.id);
          return;
        }
        // Clicked on empty space — deselect
        setSelectedElementId(null);
        return;
      }

      // Sticky tool — check for drag on existing sticky
      if (activeTool === TOOLS.STICKY) {
        const hit = [...elements].reverse().find((el) => hitTest(el, pt.x, pt.y));
        if (hit && hit.type === 'sticky') {
          dragTarget.current = hit;
          dragOffset.current = { x: pt.x - hit.x, y: pt.y - hit.y };
          return;
        }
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
          setElements((prev) => {
            const next = [...prev, el];
            pushHistory(next);
            return next;
          });
          onElementDraw?.(el);
        }
        return;
      }

      if (activeTool === TOOLS.STICKY) {
        const text = prompt('Sticky note text:');
        if (text) {
          const el = {
            id: generateId(),
            type: 'sticky',
            x: pt.x,
            y: pt.y,
            width: 200,
            height: 150,
            text,
            bgColor: STICKY_COLORS[Math.floor(Math.random() * STICKY_COLORS.length)],
            fontSize: 14,
          };
          setElements((prev) => {
            const next = [...prev, el];
            pushHistory(next);
            return next;
          });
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
    [activeTool, panOffset, zoom, strokeColor, strokeWidth, fillColor, getCanvasPoint, onElementDraw, onElementErase, elements, pushHistory]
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

      // Dragging element (any type)
      if (dragTarget.current) {
        const pt = getCanvasPoint(clientX, clientY);
        const id = dragTarget.current.id;
        const dx = (pt.x - dragOffset.current.x) - dragStartPos.current.x;
        const dy = (pt.y - dragOffset.current.y) - dragStartPos.current.y;
        setElements((prev) => {
          return prev.map((el) => {
            if (el.id !== id) return el;
            return moveElement(dragTarget.current, dx, dy);
          });
        });
        return { x: pt.x, y: pt.y };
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

    if (dragTarget.current) {
      const el = dragTarget.current;
      setElements((prev) => {
        const updated = prev.find((e) => e.id === el.id);
        if (updated) onElementDraw?.(updated);
        pushHistory(prev);
        return prev;
      });
      dragTarget.current = null;
      dragStartPos.current = null;
      return;
    }

    if (isDrawing.current && currentElement.current) {
      const el = currentElement.current;
      onElementDraw?.(el);
      setElements((prev) => {
        pushHistory(prev);
        return prev;
      });
    }

    isDrawing.current = false;
    currentElement.current = null;
  }, [onElementDraw, pushHistory]);

  const handleWheel = useCallback(
    (e) => {
      e.preventDefault();
      const scaleBy = 1.05;
      const direction = e.deltaY < 0 ? 1 : -1;
      const newZoom = Math.min(5, Math.max(0.1, zoom * (direction > 0 ? scaleBy : 1 / scaleBy)));

      const mx = e.clientX;
      const my = e.clientY;
      const newPanX = mx - ((mx - panOffset.x) / zoom) * newZoom;
      const newPanY = my - ((my - panOffset.y) / zoom) * newZoom;

      setZoom(newZoom);
      setPanOffset({ x: newPanX, y: newPanY });
    },
    [zoom, panOffset]
  );

  // ─── Export canvas as PNG ──────────────────────────────────
  const exportCanvas = useCallback(
    (canvasEl) => {
      if (!canvasEl) return;
      // Render at high DPI onto a temp canvas
      const tempCanvas = document.createElement('canvas');
      const dpr = 2;
      tempCanvas.width = canvasEl.offsetWidth * dpr;
      tempCanvas.height = canvasEl.offsetHeight * dpr;
      const ctx = tempCanvas.getContext('2d');
      ctx.scale(dpr, dpr);

      // Theme-aware background for export
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      ctx.fillStyle = isLight ? '#f5f5fa' : '#0a0a0f';
      ctx.fillRect(0, 0, canvasEl.offsetWidth, canvasEl.offsetHeight);

      const rc = rough.canvas(tempCanvas);
      ctx.save();
      ctx.translate(panOffset.x, panOffset.y);
      ctx.scale(zoom, zoom);
      elements.forEach((el) => {
        try { drawElement(ctx, rc, el); } catch (e) {}
      });
      ctx.restore();

      const link = document.createElement('a');
      link.download = `ICM-canvas-${Date.now()}.png`;
      link.href = tempCanvas.toDataURL('image/png');
      link.click();
    },
    [elements, panOffset, zoom]
  );

  // Render all elements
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

      drawGrid(ctx, panOffset, zoom, canvas.offsetWidth, canvas.offsetHeight);

      ctx.save();
      ctx.translate(panOffset.x, panOffset.y);
      ctx.scale(zoom, zoom);

      elements.forEach((el) => {
        try { drawElement(ctx, rc, el); } catch (e) {}
      });

      // Draw selection highlight
      if (selectedElementId) {
        const selEl = elements.find((el) => el.id === selectedElementId);
        if (selEl) {
          drawSelectionHighlight(ctx, selEl);
        }
      }

      ctx.restore();
    },
    [elements, panOffset, zoom, selectedElementId]
  );

  return {
    elements,
    activeTool,
    strokeColor,
    strokeWidth,
    fillColor,
    panOffset,
    zoom,
    selectedElementId,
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
    undo,
    redo,
    exportCanvas,
    setSelectedElementId,
  };
}

// ─── Constants ────────────────────────────────────────────────

const STICKY_COLORS = [
  '#FFEAA7', '#FDCB6E', '#F8B500',
  '#DFE6E9', '#74B9FF', '#A29BFE',
  '#55EFC4', '#00B894', '#FF7675',
];

// ─── Rendering helpers ────────────────────────────────────────

function drawGrid(ctx, panOffset, zoom, w, h) {
  const gridSize = 50 * zoom;
  if (gridSize < 10) return;

  ctx.save();
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.03)';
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
  if (el.type === 'sticky') {
    drawSticky(ctx, el);
    return;
  }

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

function drawSticky(ctx, el) {
  const { x, y, width, height, text, bgColor, fontSize } = el;
  const w = width || 200;
  const h = height || 150;
  const r = 6;

  // Shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;

  // Rounded rect background
  ctx.fillStyle = bgColor || '#FFEAA7';
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Fold indicator
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.beginPath();
  ctx.moveTo(x + w - 20, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Text
  ctx.save();
  ctx.fillStyle = '#2d3436';
  ctx.font = `${fontSize || 14}px Inter, sans-serif`;
  ctx.textBaseline = 'top';
  const padding = 12;
  const maxWidth = w - padding * 2;
  const words = (text || '').split(' ');
  let line = '';
  let lineY = y + padding;
  const lineHeight = (fontSize || 14) * 1.4;
  for (const word of words) {
    const test = line + (line ? ' ' : '') + word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x + padding, lineY);
      line = word;
      lineY += lineHeight;
      if (lineY > y + h - padding) break;
    } else {
      line = test;
    }
  }
  if (lineY <= y + h - padding) {
    ctx.fillText(line, x + padding, lineY);
  }
  ctx.restore();
}

function hitTest(el, px, py) {
  const threshold = 10;
  switch (el.type) {
    case 'pencil':
      return pointNearPath(px, py, el.points || [], threshold);
    case 'rectangle': {
      const rx = Math.min(el.x, el.x + (el.width || 0));
      const ry = Math.min(el.y, el.y + (el.height || 0));
      const rw = Math.abs(el.width || 0);
      const rh = Math.abs(el.height || 0);
      return pointInRect(px, py, rx - threshold, ry - threshold, rw + threshold * 2, rh + threshold * 2);
    }
    case 'ellipse': {
      const w = el.width || 0;
      const h = el.height || 0;
      const rx = Math.abs(w) / 2 + threshold;
      const ry2 = Math.abs(h) / 2 + threshold;
      return pointInEllipse(px, py, el.x + w / 2, el.y + h / 2, rx, ry2);
    }
    case 'line':
      return pointNearLine(px, py, el.x, el.y, el.x2 || el.x, el.y2 || el.y, threshold);
    case 'text': {
      const fontSize = el.fontSize || 16;
      const textLen = (el.text || '').length;
      const estWidth = textLen * fontSize * 0.6;
      return pointInRect(px, py, el.x - 4, el.y - fontSize, estWidth + 8, fontSize + 8);
    }
    case 'sticky':
      return pointInRect(px, py, el.x, el.y, el.width || 200, el.height || 150);
    default:
      return false;
  }
}

// Get bounding box origin for any element
function getElementBounds(el) {
  switch (el.type) {
    case 'pencil': {
      if (!el.points || el.points.length === 0) return { x: 0, y: 0 };
      const xs = el.points.map((p) => p.x);
      const ys = el.points.map((p) => p.y);
      return { x: Math.min(...xs), y: Math.min(...ys) };
    }
    case 'line':
      return { x: el.x, y: el.y };
    default:
      return { x: el.x, y: el.y };
  }
}

// Move an element by dx, dy (from its original position)
function moveElement(original, dx, dy) {
  const el = { ...original };
  switch (el.type) {
    case 'pencil':
      el.points = (original.points || []).map((p) => ({ x: p.x + dx, y: p.y + dy }));
      // Also update x/y anchor
      el.x = original.x + dx;
      el.y = original.y + dy;
      break;
    case 'line':
      el.x = original.x + dx;
      el.y = original.y + dy;
      el.x2 = (original.x2 || original.x) + dx;
      el.y2 = (original.y2 || original.y) + dy;
      break;
    default:
      el.x = original.x + dx;
      el.y = original.y + dy;
      break;
  }
  return el;
}

// Draw blue selection box around selected element
function drawSelectionHighlight(ctx, el) {
  ctx.save();
  ctx.strokeStyle = '#4a90ff';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);

  const pad = 6;
  let x, y, w, h;

  switch (el.type) {
    case 'pencil': {
      if (!el.points || el.points.length === 0) break;
      const xs = el.points.map((p) => p.x);
      const ys = el.points.map((p) => p.y);
      x = Math.min(...xs) - pad;
      y = Math.min(...ys) - pad;
      w = Math.max(...xs) - Math.min(...xs) + pad * 2;
      h = Math.max(...ys) - Math.min(...ys) + pad * 2;
      break;
    }
    case 'line': {
      const x1 = Math.min(el.x, el.x2 || el.x);
      const y1 = Math.min(el.y, el.y2 || el.y);
      const x2 = Math.max(el.x, el.x2 || el.x);
      const y2 = Math.max(el.y, el.y2 || el.y);
      x = x1 - pad;
      y = y1 - pad;
      w = x2 - x1 + pad * 2;
      h = y2 - y1 + pad * 2;
      break;
    }
    case 'text': {
      const fontSize = el.fontSize || 16;
      const textLen = (el.text || '').length;
      const estWidth = textLen * fontSize * 0.6;
      x = el.x - pad;
      y = el.y - fontSize - pad;
      w = estWidth + pad * 2;
      h = fontSize + pad * 2;
      break;
    }
    case 'rectangle':
    case 'ellipse': {
      const rx = Math.min(el.x, el.x + (el.width || 0));
      const ry = Math.min(el.y, el.y + (el.height || 0));
      x = rx - pad;
      y = ry - pad;
      w = Math.abs(el.width || 0) + pad * 2;
      h = Math.abs(el.height || 0) + pad * 2;
      break;
    }
    case 'sticky': {
      x = el.x - pad;
      y = el.y - pad;
      w = (el.width || 200) + pad * 2;
      h = (el.height || 150) + pad * 2;
      break;
    }
    default:
      ctx.restore();
      return;
  }

  ctx.strokeRect(x, y, w, h);

  // Draw corner handles
  ctx.setLineDash([]);
  ctx.fillStyle = '#4a90ff';
  const hs = 5;
  [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(([cx, cy]) => {
    ctx.fillRect(cx - hs / 2, cy - hs / 2, hs, hs);
  });

  ctx.restore();
}

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}
