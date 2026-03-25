import { TOOLS } from './useCanvas';

const TOOL_LIST = [
    { tool: TOOLS.SELECT, icon: '👆', label: 'Select' },
    { tool: TOOLS.PAN, icon: '✋', label: 'Pan' },
    { tool: TOOLS.PENCIL, icon: '✏️', label: 'Pencil' },
    { tool: TOOLS.LINE, icon: '📏', label: 'Line' },
    { tool: TOOLS.RECTANGLE, icon: '⬜', label: 'Rectangle' },
    { tool: TOOLS.ELLIPSE, icon: '⭕', label: 'Ellipse' },
    { tool: TOOLS.TEXT, icon: '🔤', label: 'Text' },
    { tool: TOOLS.ERASER, icon: '🧹', label: 'Eraser' },
];

const COLORS = [
    '#f0f0f5', '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFEAA7',
    '#DDA0DD', '#6c63ff', '#00d4aa', '#ff6b9d', '#F0B27A',
];

const WIDTHS = [1, 2, 4, 6, 10];

export default function Toolbar({
    activeTool,
    strokeColor,
    strokeWidth,
    onToolChange,
    onColorChange,
    onWidthChange,
    onClear,
}) {
    return (
        <div style={styles.wrapper}>
            {/* Tools */}
            <div className="glass" style={styles.panel}>
                {TOOL_LIST.map(({ tool, icon, label }) => (
                    <button
                        key={tool}
                        className={`btn-icon ${activeTool === tool ? 'active' : ''}`}
                        onClick={() => onToolChange(tool)}
                        title={label}
                        style={styles.toolBtn}
                    >
                        {icon}
                    </button>
                ))}
            </div>

            {/* Colors */}
            <div className="glass" style={styles.panel}>
                <span style={styles.panelLabel}>Color</span>
                <div style={styles.colorRow}>
                    {COLORS.map((c) => (
                        <button
                            key={c}
                            onClick={() => onColorChange(c)}
                            style={{
                                ...styles.colorSwatch,
                                background: c,
                                boxShadow: strokeColor === c ? `0 0 0 2px var(--accent-1), 0 0 0 4px var(--bg-primary)` : 'none',
                                transform: strokeColor === c ? 'scale(1.2)' : 'scale(1)',
                            }}
                        />
                    ))}
                </div>
            </div>

            {/* Stroke Width */}
            <div className="glass" style={styles.panel}>
                <span style={styles.panelLabel}>Width</span>
                <div style={styles.widthRow}>
                    {WIDTHS.map((w) => (
                        <button
                            key={w}
                            className={`btn-icon ${strokeWidth === w ? 'active' : ''}`}
                            onClick={() => onWidthChange(w)}
                            style={{ ...styles.toolBtn, fontSize: '0.7rem' }}
                        >
                            <div style={{ width: Math.min(w * 3, 20), height: Math.min(w * 2, 8), background: 'currentColor', borderRadius: 4 }} />
                        </button>
                    ))}
                </div>
            </div>

            {/* Clear */}
            <div className="glass" style={styles.panel}>
                <button
                    className="btn-icon danger"
                    onClick={onClear}
                    title="Clear all"
                    style={styles.toolBtn}
                >
                    🗑️
                </button>
            </div>
        </div>
    );
}

const styles = {
    wrapper: {
        position: 'absolute',
        left: 16,
        top: '50%',
        transform: 'translateY(-50%)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        zIndex: 100,
    },
    panel: {
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        padding: 8,
        alignItems: 'center',
    },
    panelLabel: {
        fontSize: '0.6rem',
        fontWeight: 600,
        color: 'var(--text-muted)',
        textTransform: 'uppercase',
        letterSpacing: '0.08em',
        marginBottom: 2,
    },
    toolBtn: {
        width: 38,
        height: 38,
        fontSize: '1rem',
    },
    colorRow: {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: 4,
    },
    colorSwatch: {
        width: 20,
        height: 20,
        borderRadius: '50%',
        border: '1px solid rgba(255,255,255,0.15)',
        cursor: 'pointer',
        transition: 'all 0.15s ease',
        padding: 0,
    },
    widthRow: {
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
    },
};
