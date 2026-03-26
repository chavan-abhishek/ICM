import { useRef, useEffect, useCallback, useState } from 'react';
import { getSocket } from './useSocket';

export function useWebRTC(roomId) {
  const [localStream, setLocalStream] = useState(null);
  const [screenStream, setScreenStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState(new Map());
  const [isCamOn, setIsCamOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [screenSharerId, setScreenSharerId] = useState(null); // who is sharing screen
  const peersRef = useRef(new Map());
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const socket = getSocket();

  const createPeer = useCallback(
    (targetId, initiator) => {
      const existingPc = peersRef.current.get(targetId);
      if (existingPc && existingPc.connectionState !== 'closed' && existingPc.connectionState !== 'failed') {
        return existingPc;
      }

      if (existingPc) {
        existingPc.close();
        peersRef.current.delete(targetId);
      }

      console.log(`[WebRTC] Creating ${initiator ? 'INITIATOR' : 'RESPONDER'} peer for ${targetId}`);

      const config = {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
        ],
      };

      const pc = new RTCPeerConnection(config);

      if (localStreamRef.current) {
        const tracks = localStreamRef.current.getTracks();
        console.log(`[WebRTC] Adding ${tracks.length} local tracks:`,
          tracks.map(t => `${t.kind}(enabled=${t.enabled})`).join(', '));
        tracks.forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      } else {
        console.warn('[WebRTC] No local stream when creating peer!');
      }

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          socket.emit('webrtc-ice-candidate', {
            target: targetId,
            candidate: e.candidate,
          });
        }
      };

      pc.ontrack = (e) => {
        console.log(`[WebRTC] Received ${e.track.kind} track from ${targetId}, streams: ${e.streams.length}`);
        if (e.streams && e.streams[0]) {
          const remoteStream = e.streams[0];
          setRemoteStreams((prev) => {
            const next = new Map(prev);
            next.set(targetId, remoteStream);
            return next;
          });
        }
      };

      pc.oniceconnectionstatechange = () => {
        console.log(`[WebRTC] ICE state with ${targetId}: ${pc.iceConnectionState}`);
        if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') {
          removePeer(targetId);
        }
        if (pc.iceConnectionState === 'connected') {
          console.log(`[WebRTC] ✅ Connected to ${targetId}!`);
        }
      };

      pc.onconnectionstatechange = () => {
        console.log(`[WebRTC] Connection state with ${targetId}: ${pc.connectionState}`);
      };

      peersRef.current.set(targetId, pc);

      if (initiator) {
        pc.createOffer()
          .then((offer) => pc.setLocalDescription(offer))
          .then(() => {
            console.log(`[WebRTC] Sent offer to ${targetId}`);
            socket.emit('webrtc-offer', {
              target: targetId,
              offer: pc.localDescription,
            });
          })
          .catch((err) => console.error('[WebRTC] Offer error:', err));
      }

      return pc;
    },
    [socket]
  );

  const removePeer = useCallback((targetId) => {
    const pc = peersRef.current.get(targetId);
    if (pc) {
      pc.close();
      peersRef.current.delete(targetId);
    }
    setRemoteStreams((prev) => {
      const next = new Map(prev);
      next.delete(targetId);
      return next;
    });
    // If this peer was sharing screen, clear it
    setScreenSharerId((prev) => (prev === targetId ? null : prev));
  }, []);

  const startVideo = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      socket.emit('video-ready', { roomId });
      return stream;
    } catch (err) {
      console.error('[WebRTC] Failed to get media:', err);
      return null;
    }
  }, [socket, roomId]);

  const stopVideo = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenStream(null);
    }
    peersRef.current.forEach((pc) => pc.close());
    peersRef.current.clear();
    setRemoteStreams(new Map());
    setIsScreenSharing(false);
    setScreenSharerId(null);
  }, []);

  const toggleCam = useCallback(() => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsCamOn(videoTrack.enabled);
      }
    }
  }, []);

  const toggleMic = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMicOn(audioTrack.enabled);
      }
    }
  }, []);

  // ─── Screen Sharing ───────────────────────────────────────
  const startScreenShare = useCallback(async () => {
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = displayStream;
      setScreenStream(displayStream);
      const screenTrack = displayStream.getVideoTracks()[0];

      // Replace video track in all peer connections
      peersRef.current.forEach((pc) => {
        const senders = pc.getSenders();
        const videoSender = senders.find((s) => s.track && s.track.kind === 'video');
        if (videoSender) videoSender.replaceTrack(screenTrack);
      });

      setIsScreenSharing(true);
      setScreenSharerId('self');

      // Notify others that we are screen sharing
      socket.emit('screen-share-started', { roomId });

      screenTrack.onended = () => {
        stopScreenShare();
      };
    } catch (err) {
      console.error('[WebRTC] Screen share error:', err);
    }
  }, [socket, roomId]);

  const stopScreenShare = useCallback(() => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenStream(null);
    }

    // Restore camera track
    if (localStreamRef.current) {
      const camTrack = localStreamRef.current.getVideoTracks()[0];
      if (camTrack) {
        peersRef.current.forEach((pc) => {
          const senders = pc.getSenders();
          const videoSender = senders.find((s) => s.track && s.track.kind === 'video');
          if (videoSender) videoSender.replaceTrack(camTrack);
        });
      }
    }

    setIsScreenSharing(false);
    setScreenSharerId(null);

    // Notify others that screen sharing stopped
    socket.emit('screen-share-stopped', { roomId });
  }, [socket, roomId]);

  // Listen for WebRTC signaling events
  useEffect(() => {
    const handleVideoReady = ({ socketId }) => {
      if (localStreamRef.current) {
        createPeer(socketId, true);
      }
    };

    const handleOffer = async ({ sender, offer }) => {
      const pc = createPeer(sender, false);
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc-answer', {
          target: sender,
          answer: pc.localDescription,
        });
      } catch (err) {
        console.error('[WebRTC] Error handling offer:', err);
      }
    };

    const handleAnswer = async ({ sender, answer }) => {
      const pc = peersRef.current.get(sender);
      if (pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        } catch (err) {
          console.error('[WebRTC] Error handling answer:', err);
        }
      }
    };

    const handleIce = async ({ sender, candidate }) => {
      const pc = peersRef.current.get(sender);
      if (pc) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error('[WebRTC] Error adding ICE candidate:', err);
        }
      }
    };

    const handleUserLeft = ({ socketId }) => {
      removePeer(socketId);
    };

    // Screen share events from other users
    const handleScreenShareStarted = ({ socketId }) => {
      console.log(`[WebRTC] Peer ${socketId} started screen sharing`);
      setScreenSharerId(socketId);
    };

    const handleScreenShareStopped = ({ socketId }) => {
      console.log(`[WebRTC] Peer ${socketId} stopped screen sharing`);
      setScreenSharerId((prev) => (prev === socketId ? null : prev));
    };

    socket.on('video-ready', handleVideoReady);
    socket.on('webrtc-offer', handleOffer);
    socket.on('webrtc-answer', handleAnswer);
    socket.on('webrtc-ice-candidate', handleIce);
    socket.on('user-left', handleUserLeft);
    socket.on('screen-share-started', handleScreenShareStarted);
    socket.on('screen-share-stopped', handleScreenShareStopped);

    return () => {
      socket.off('video-ready', handleVideoReady);
      socket.off('webrtc-offer', handleOffer);
      socket.off('webrtc-answer', handleAnswer);
      socket.off('webrtc-ice-candidate', handleIce);
      socket.off('user-left', handleUserLeft);
      socket.off('screen-share-started', handleScreenShareStarted);
      socket.off('screen-share-stopped', handleScreenShareStopped);
    };
  }, [socket, createPeer, removePeer]);

  useEffect(() => {
    return () => {
      stopVideo();
    };
  }, [stopVideo]);

  return {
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
  };
}