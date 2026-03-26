import { useState, useRef, useEffect, useCallback } from 'react';

export default function ChatPanel({ socket, roomId, username }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!socket) return;

    const handleMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
      if (!isOpen) setUnread((n) => n + 1);
    };

    socket.on('chat-message', handleMessage);
    return () => socket.off('chat-message', handleMessage);
  }, [socket, isOpen]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = useCallback(() => {
    if (!input.trim() || !socket) return;
    const msg = {
      id: Date.now().toString(),
      text: input.trim(),
      sender: username,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    socket.emit('chat-message', { roomId, message: msg });
    setMessages((prev) => [...prev, { ...msg, isSelf: true }]);
    setInput('');
  }, [input, socket, roomId, username]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  if (!isOpen) {
    return (
      <button
        className="glass"
        style={styles.floatingBtn}
        onClick={() => { setIsOpen(true); setUnread(0); }}
      >
        💬
        {unread > 0 && <span style={styles.badge}>{unread}</span>}
      </button>
    );
  }

  return (
    <div className="glass" style={styles.panel}>
      <div style={styles.header}>
        <span style={styles.headerTitle}>💬 Chat</span>
        <button
          className="btn-icon"
          onClick={() => setIsOpen(false)}
          style={{ width: 28, height: 28, fontSize: '0.75rem' }}
        >
          ✕
        </button>
      </div>

      <div style={styles.messages}>
        {messages.length === 0 && (
          <div style={styles.empty}>No messages yet. Say hi! 👋</div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              ...styles.msgBubble,
              ...(msg.isSelf ? styles.selfBubble : styles.otherBubble),
            }}
          >
            {!msg.isSelf && <span style={styles.msgSender}>{msg.sender}</span>}
            <span style={styles.msgText}>{msg.text}</span>
            <span style={styles.msgTime}>{msg.timestamp}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div style={styles.inputRow}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          style={styles.input}
        />
        <button className="btn-icon" onClick={send} style={{ width: 36, height: 36 }}>
          ➤
        </button>
      </div>
    </div>
  );
}

const styles = {
  floatingBtn: {
    position: 'absolute',
    bottom: 20,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 200,
    width: 48,
    height: 48,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.2rem',
    cursor: 'pointer',
    border: '1px solid var(--border-glass)',
    color: 'var(--text-primary)',
    transition: 'all 0.2s ease',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    background: 'var(--accent-1)',
    color: '#fff',
    fontSize: '0.6rem',
    fontWeight: 700,
    width: 18,
    height: 18,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    position: 'absolute',
    bottom: 20,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 200,
    width: 340,
    maxHeight: 420,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    border: '1px solid var(--border-glass)',
    borderRadius: 'var(--radius-lg)',
    background: 'var(--bg-glass)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    boxShadow: 'var(--shadow-lg)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 14px',
    borderBottom: '1px solid var(--border-glass)',
  },
  headerTitle: {
    fontSize: '0.8rem',
    fontWeight: 600,
    color: 'var(--text-secondary)',
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: '10px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    minHeight: 200,
    maxHeight: 300,
  },
  empty: {
    color: 'var(--text-muted)',
    fontSize: '0.75rem',
    textAlign: 'center',
    marginTop: 40,
  },
  msgBubble: {
    maxWidth: '80%',
    padding: '8px 12px',
    borderRadius: 12,
    fontSize: '0.78rem',
    lineHeight: 1.4,
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  selfBubble: {
    alignSelf: 'flex-end',
    background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))',
    color: '#fff',
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    alignSelf: 'flex-start',
    background: 'rgba(255,255,255,0.06)',
    color: 'var(--text-primary)',
    borderBottomLeftRadius: 4,
  },
  msgSender: {
    fontSize: '0.65rem',
    fontWeight: 600,
    color: 'var(--accent-2)',
    marginBottom: 1,
  },
  msgText: {
    wordBreak: 'break-word',
  },
  msgTime: {
    fontSize: '0.55rem',
    opacity: 0.6,
    alignSelf: 'flex-end',
  },
  inputRow: {
    display: 'flex',
    gap: 8,
    padding: '10px 12px',
    borderTop: '1px solid var(--border-glass)',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid var(--border-glass)',
    borderRadius: 'var(--radius-sm)',
    padding: '8px 12px',
    color: 'var(--text-primary)',
    fontSize: '0.78rem',
    outline: 'none',
  },
};
