import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { connectSocket, disconnectSocket, getSocket } from '../hooks/useSocket';
import { useWebRTC } from '../hooks/useWebRTC';
import { useAuth } from '../context/AuthContext';
import InfiniteCanvas from '../components/Canvas/InfiniteCanvas';
import VideoGrid from '../components/Video/VideoGrid';
import ScreenShareOverlay from '../components/Video/ScreenShareOverlay';
import RemoteCursors from '../components/Cursors/RemoteCursors';
import Header from '../components/UI/Header';
import ChatPanel from '../components/Chat/ChatPanel';

export default function Room() {
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();
  const { user, token } = useAuth();

  // Use auth username if logged in, otherwise fall back to URL param
  const username = user?.username || searchParams.get('user') || 'Anonymous';

  const [socket, setSocket] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [isVideoActive, setIsVideoActive] = useState(false);
  const [activeView, setActiveView] = useState('canvas');
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef(null);

  const {
    localStream,
    screenStream,
    remoteStreams,
    isCamOn,
    isMicOn,
    isScreenSharing,
    screenSharerId,
    startVideo,
    stopVideo,
    toggleCam,
    toggleMic,
    startScreenShare,
    stopScreenShare,
  } = useWebRTC(roomId);

  // Connect socket
  useEffect(() => {
    const s = connectSocket();
    setSocket(s);

    s.on('connect', () => {
      s.emit('join-room', { roomId, username });
    });

    s.on('room-state', ({ participants: p }) => setParticipants(p || []));
    s.on('user-joined', ({ participants: p }) => setParticipants(p || []));
    s.on('user-left', ({ participants: p }) => setParticipants(p || []));

    return () => disconnectSocket();
  }, [roomId, username]);

  // Auto-switch to screen share view
  useEffect(() => {
    if (screenSharerId && screenSharerId !== 'self') {
      setActiveView('screen-share');
    }
    if (!screenSharerId) {
      setActiveView('canvas');
    }
  }, [screenSharerId]);

  // Save canvas thumbnail on unmount
  useEffect(() => {
    return () => {
      saveThumbnail();
    };
  }, []);

  const saveThumbnail = useCallback(() => {
    try {
      const canvas = document.querySelector('canvas');
      if (!canvas) return;

      // Create a smaller thumbnail
      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = 400;
      thumbCanvas.height = 300;
      const ctx = thumbCanvas.getContext('2d');
      ctx.drawImage(canvas, 0, 0, 400, 300);
      const dataUrl = thumbCanvas.toDataURL('image/jpeg', 0.6);

      // Send to server
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      // Use sendBeacon for reliability on page unload
      const blob = new Blob(
        [JSON.stringify({ thumbnail: dataUrl })],
        { type: 'application/json' }
      );
      navigator.sendBeacon(`/api/rooms/${roomId}/thumbnail`, blob);
    } catch (err) {
      // Silent fail on thumbnail save
    }
  }, [roomId, token]);

  const handleStartVideo = useCallback(async () => {
    const stream = await startVideo();
    if (stream) setIsVideoActive(true);
  }, [startVideo]);

  const handleStopVideo = useCallback(() => {
    stopVideo();
    setIsVideoActive(false);
  }, [stopVideo]);

  const handleStartScreenShare = useCallback(async () => {
    await startScreenShare();
    setActiveView('screen-share');
  }, [startScreenShare]);

  const handleStopScreenShare = useCallback(() => {
    stopScreenShare();
    setActiveView('canvas');
  }, [stopScreenShare]);

  // Screen share stream
  const screenShareStream = (() => {
    if (screenSharerId === 'self') return screenStream;
    if (screenSharerId) return remoteStreams.get(screenSharerId) || null;
    return null;
  })();

  const screenSharerName = (() => {
    if (screenSharerId === 'self') return username;
    if (screenSharerId) {
      const p = participants.find((p) => p.socketId === screenSharerId);
      return p ? p.username : `Peer ${screenSharerId.slice(0, 4)}`;
    }
    return '';
  })();

  return (
    <div style={styles.room}>
      <Header
        roomId={roomId}
        participants={participants}
        username={username}
      />

      {/* Canvas layer */}
      <div style={{ ...styles.canvasLayer, display: activeView === 'canvas' ? 'block' : 'none' }}>
        <InfiniteCanvas socket={socket} roomId={roomId} />
        <RemoteCursors socket={socket} panOffset={panOffset} zoom={zoom} />
      </div>

      {/* Screen share overlay */}
      {activeView === 'screen-share' && screenShareStream && (
        <ScreenShareOverlay
          stream={screenShareStream}
          sharerName={screenSharerName}
          isSelf={screenSharerId === 'self'}
          onBackToCanvas={() => setActiveView('canvas')}
          onStopSharing={handleStopScreenShare}
        />
      )}

      {/* View toggle pill */}
      {screenSharerId && (
        <div className="glass" style={styles.viewToggle}>
          <button
            className={`btn-icon ${activeView === 'canvas' ? 'active' : ''}`}
            onClick={() => setActiveView('canvas')}
            style={styles.toggleBtn}
            title="Canvas view"
          >
            🎨
          </button>
          <button
            className={`btn-icon ${activeView === 'screen-share' ? 'active' : ''}`}
            onClick={() => setActiveView('screen-share')}
            style={styles.toggleBtn}
            title="Screen share view"
          >
            🖥️
          </button>
        </div>
      )}

      <VideoGrid
        localStream={localStream}
        screenStream={screenStream}
        remoteStreams={remoteStreams}
        username={username}
        isCamOn={isCamOn}
        isMicOn={isMicOn}
        isScreenSharing={isScreenSharing}
        screenSharerId={screenSharerId}
        onToggleCam={toggleCam}
        onToggleMic={toggleMic}
        onStartVideo={handleStartVideo}
        onStopVideo={handleStopVideo}
        onStartScreenShare={handleStartScreenShare}
        onStopScreenShare={handleStopScreenShare}
        isVideoActive={isVideoActive}
      />

      <ChatPanel
        socket={socket}
        roomId={roomId}
        username={username}
      />
    </div>
  );
}

const styles = {
  room: {
    width: '100%',
    height: '100%',
    position: 'relative',
    overflow: 'hidden',
    background: 'var(--bg-primary)',
  },
  canvasLayer: {
    position: 'absolute',
    inset: 0,
  },
  viewToggle: {
    position: 'absolute',
    top: 70,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 200,
    display: 'flex',
    gap: 4,
    padding: 4,
    borderRadius: 'var(--radius-full)',
  },
  toggleBtn: {
    width: 36,
    height: 36,
    fontSize: '0.9rem',
  },
};
