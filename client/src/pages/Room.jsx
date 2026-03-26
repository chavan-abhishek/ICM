import { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { connectSocket, disconnectSocket, getSocket } from '../hooks/useSocket';
import { useWebRTC } from '../hooks/useWebRTC';
import InfiniteCanvas from '../components/Canvas/InfiniteCanvas';
import VideoGrid from '../components/Video/VideoGrid';
import ScreenShareOverlay from '../components/Video/ScreenShareOverlay';
import RemoteCursors from '../components/Cursors/RemoteCursors';
import Header from '../components/UI/Header';
import ChatPanel from '../components/Chat/ChatPanel';

export default function Room() {
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();
  const username = searchParams.get('user') || 'Anonymous';

  const [socket, setSocket] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [isVideoActive, setIsVideoActive] = useState(false);
  const [activeView, setActiveView] = useState('canvas'); // 'canvas' | 'screen-share'
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);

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

  // Auto-switch to screen share view when someone starts sharing
  useEffect(() => {
    if (screenSharerId && screenSharerId !== 'self') {
      setActiveView('screen-share');
    }
    if (!screenSharerId) {
      setActiveView('canvas');
    }
  }, [screenSharerId]);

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

  // Determine the screen share stream to show
  const screenShareStream = (() => {
    if (screenSharerId === 'self') {
      return screenStream;
    }
    if (screenSharerId) {
      return remoteStreams.get(screenSharerId) || null;
    }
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

      {/* Canvas is always rendered but hidden when screen share is active */}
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

      {/* View toggle pill when screen share is active */}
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
