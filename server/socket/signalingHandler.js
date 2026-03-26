module.exports = function signalingHandler(io, socket) {
  // When a user starts their video, notify all others in the room
  socket.on('video-ready', ({ roomId }) => {
    console.log(`${socket.username || socket.id} started video in room ${roomId}`);
    // Notify all OTHER users in the room that this user is ready for video
    socket.to(roomId).emit('video-ready', {
      socketId: socket.id,
    });
  });

  // Relay WebRTC offer to a specific peer
  socket.on('webrtc-offer', ({ target, offer }) => {
    io.to(target).emit('webrtc-offer', {
      sender: socket.id,
      offer,
    });
  });

  // Relay WebRTC answer to a specific peer
  socket.on('webrtc-answer', ({ target, answer }) => {
    io.to(target).emit('webrtc-answer', {
      sender: socket.id,
      answer,
    });
  });

  // Relay ICE candidate to a specific peer
  socket.on('webrtc-ice-candidate', ({ target, candidate }) => {
    io.to(target).emit('webrtc-ice-candidate', {
      sender: socket.id,
      candidate,
    });
  });

  // Screen share events
  socket.on('screen-share-started', ({ roomId }) => {
    console.log(`${socket.username || socket.id} started screen sharing in room ${roomId}`);
    socket.to(roomId).emit('screen-share-started', {
      socketId: socket.id,
    });
  });

  socket.on('screen-share-stopped', ({ roomId }) => {
    console.log(`${socket.username || socket.id} stopped screen sharing in room ${roomId}`);
    socket.to(roomId).emit('screen-share-stopped', {
      socketId: socket.id,
    });
  });
};
