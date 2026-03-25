/**
 * Transform a screen-space point to canvas-space given pan/zoom.
 */
export function screenToCanvas(screenX, screenY, panX, panY, zoom) {
    return {
        x: (screenX - panX) / zoom,
        y: (screenY - panY) / zoom,
    };
}

/**
 * Transform a canvas-space point to screen-space.
 */
export function canvasToScreen(canvasX, canvasY, panX, panY, zoom) {
    return {
        x: canvasX * zoom + panX,
        y: canvasY * zoom + panY,
    };
}

/**
 * Check if a point is near a line segment (within threshold).
 */
export function pointNearLine(px, py, x1, y1, x2, y2, threshold = 8) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) {
        const d = Math.hypot(px - x1, py - y1);
        return d <= threshold;
    }
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const closestX = x1 + t * dx;
    const closestY = y1 + t * dy;
    return Math.hypot(px - closestX, py - closestY) <= threshold;
}

/**
 * Check if a point is inside a rectangle.
 */
export function pointInRect(px, py, x, y, w, h) {
    return px >= x && px <= x + w && py >= y && py <= y + h;
}

/**
 * Check if a point is inside an ellipse.
 */
export function pointInEllipse(px, py, cx, cy, rx, ry) {
    return ((px - cx) ** 2) / (rx ** 2) + ((py - cy) ** 2) / (ry ** 2) <= 1;
}

/**
 * Check if a point is near a freehand path (array of {x,y} points).
 */
export function pointNearPath(px, py, points, threshold = 8) {
    for (let i = 1; i < points.length; i++) {
        if (pointNearLine(px, py, points[i - 1].x, points[i - 1].y, points[i].x, points[i].y, threshold)) {
            return true;
        }
    }
    return false;
}

/**
 * Generate a unique element ID
 */
let _counter = 0;
export function generateId() {
    return `el-${Date.now()}-${_counter++}`;
}
