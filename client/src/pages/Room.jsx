import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { connectSocket, disconnectSocket, getSocket } from '../hooks/useSocket';
import { useWebRTC } from '../hooks/useWebRTC';
import InfiniteCanvas from '../components/Canvas/InfiniteCanvas';
import VideoGrid from '../components/Video/VideoGrid';
import RemoteCursors from '../components/Cursors/RemoteCursors';
import Header from '../components/UI/Header';

export default function Room() {
    const { roomId } = useParams();
    const [searchParams] = useSearchParams();
    const username = searchParams.get('user') || 'Anonymous';

    const [socket, setSocket] = useState(null);
    const [participants, setParticipants] = useState([]);
    const [isVideoActive, setIsVideoActive] = useState(false);
    const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);

    const {
        localStream,
        remoteStreams,
        isCamOn,
        isMicOn,
        startVideo,
        stopVideo,
        toggleCam,
        toggleMic,
    } = useWebRTC(roomId);

    // Connect socket on mount
    useEffect(() => {
        const s = connectSocket();
        setSocket(s);

        s.on('connect', () => {
            s.emit('join-room', { roomId, username });
        });

        s.on('room-state', ({ participants: p }) => {
            setParticipants(p || []);
        });

        s.on('user-joined', ({ participants: p }) => {
            setParticipants(p || []);
        });

        s.on('user-left', ({ participants: p }) => {
            setParticipants(p || []);
        });

        return () => {
            disconnectSocket();
        };
    }, [roomId, username]);

    const handleStartVideo = useCallback(async () => {
        const stream = await startVideo();
        if (stream) {
            setIsVideoActive(true);
        }
    }, [startVideo]);

    const handleStopVideo = useCallback(() => {
        stopVideo();
        setIsVideoActive(false);
    }, [stopVideo]);

    return (
        <div style={styles.room}>
            <Header
                roomId={roomId}
                participants={participants}
                username={username}
            />

            <InfiniteCanvas
                socket={socket}
                roomId={roomId}
            />

            <RemoteCursors
                socket={socket}
                panOffset={panOffset}
                zoom={zoom}
            />

            <VideoGrid
                localStream={localStream}
                remoteStreams={remoteStreams}
                username={username}
                isCamOn={isCamOn}
                isMicOn={isMicOn}
                onToggleCam={toggleCam}
                onToggleMic={toggleMic}
                onStartVideo={handleStartVideo}
                onStopVideo={handleStopVideo}
                isVideoActive={isVideoActive}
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
};
