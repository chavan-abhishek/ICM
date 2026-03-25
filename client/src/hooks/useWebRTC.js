import { useRef, useEffect, useCallback, useState } from 'react';
import { getSocket } from './useSocket';

export function useWebRTC(roomId) {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState(new Map());
  const [isCamOn, setIsCamOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const peersRef = useRef(new Map());
  const localStreamRef = useRef(null);
  const socket = getSocket();

  const createPeer = useCallback(
    (targetId, initiator) => {
      // If we already have a connection to this peer, return it
      if (peersRef.current.has(targetId)) return peersRef.current.get(targetId);

      const config = {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
        ],
      };

      const pc = new RTCPeerConnection(config);

      // Add local tracks
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      // Handle ICE candidates
      pc.onicecandidate = (e) => {
        if (e.candidate) {
          socket.emit('webrtc-ice-candidate', {
            target: targetId,
            candidate: e.candidate,
          });
        }
      };

      // Handle remote tracks
      pc.ontrack = (e) => {
        const [stream] = e.streams;
        if (stream) {
          setRemoteStreams((prev) => {
            const next = new Map(prev);
            next.set(targetId, stream);
            return next;
          });
        }
      };

      pc.oniceconnectionstatechange = () => {
        console.log(`ICE state with ${targetId}: ${pc.iceConnectionState}`);
        if (
          pc.iceConnectionState === 'disconnected' ||
          pc.iceConnectionState === 'failed'
        ) {
          removePeer(targetId);
        }
      };

      peersRef.current.set(targetId, pc);

      if (initiator) {
        pc.createOffer()
          .then((offer) => pc.setLocalDescription(offer))
          .then(() => {
            socket.emit('webrtc-offer', {
              target: targetId,
              offer: pc.localDescription,
            });
          })
          .catch(console.error);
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
  }, []);

  const startVideo = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);

      // Tell everyone in the room that our video is ready
      // so they can initiate WebRTC connections with us
      socket.emit('video-ready', { roomId });

      return stream;
    } catch (err) {
      console.error('Failed to get media:', err);
      return null;
    }
  }, [socket, roomId]);

  const stopVideo = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }
    // Close all peers
    peersRef.current.forEach((pc) => pc.close());
    peersRef.current.clear();
    setRemoteStreams(new Map());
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

  // Listen for WebRTC signaling events
  useEffect(() => {
    const handleVideoReady = ({ socketId }) => {
      // Another user started their video — if we have our video on,
      // initiate a peer connection to them (we become the initiator)
      console.log(`Peer ${socketId} is video-ready`);
      if (localStreamRef.current) {
        console.log(`Creating peer connection to ${socketId} (we are initiator)`);
        createPeer(socketId, true);
      }
    };

    const handleOffer = async ({ sender, offer }) => {
      console.log(`Received offer from ${sender}`);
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
        console.error('Error handling offer:', err);
      }
    };

    const handleAnswer = async ({ sender, answer }) => {
      console.log(`Received answer from ${sender}`);
      const pc = peersRef.current.get(sender);
      if (pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        } catch (err) {
          console.error('Error handling answer:', err);
        }
      }
    };

    const handleIce = async ({ sender, candidate }) => {
      const pc = peersRef.current.get(sender);
      if (pc) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error('Error adding ICE candidate:', err);
        }
      }
    };

    const handleUserLeft = ({ socketId }) => {
      removePeer(socketId);
    };

    socket.on('video-ready', handleVideoReady);
    socket.on('webrtc-offer', handleOffer);
    socket.on('webrtc-answer', handleAnswer);
    socket.on('webrtc-ice-candidate', handleIce);
    socket.on('user-left', handleUserLeft);

    return () => {
      socket.off('video-ready', handleVideoReady);
      socket.off('webrtc-offer', handleOffer);
      socket.off('webrtc-answer', handleAnswer);
      socket.off('webrtc-ice-candidate', handleIce);
      socket.off('user-left', handleUserLeft);
    };
  }, [socket, createPeer, removePeer]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopVideo();
    };
  }, [stopVideo]);

  return {
    localStream,
    remoteStreams,
    isCamOn,
    isMicOn,
    startVideo,
    stopVideo,
    toggleCam,
    toggleMic,
  };
}