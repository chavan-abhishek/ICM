const Room = require('../models/Room');

// In-memory store for active rooms: { roomId: { participants: Map<socketId, { username, color }>, elements: [] } }
const activeRooms = new Map();

const COLORS = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#82E0AA',
    '#F1948A', '#85C1E9', '#F0B27A', '#A3E4D7', '#D7BDE2',
];

function getRandomColor() {
    return COLORS[Math.floor(Math.random() * COLORS.length)];
}

module.exports = function canvasHandler(io, socket) {
    // Join a room
    socket.on('join-room', async ({ roomId, username }) => {
        socket.join(roomId);
        socket.roomId = roomId;
        socket.username = username || `User-${socket.id.slice(0, 4)}`;
        socket.userColor = getRandomColor();

        // Initialize active room if not exists
        if (!activeRooms.has(roomId)) {
            // Load from DB
            let elements = [];
            try {
                const room = await Room.findOne({ roomId });
                if (room) elements = room.elements || [];
            } catch (e) {
                console.error('Error loading room:', e);
            }
            activeRooms.set(roomId, {
                participants: new Map(),
                elements,
            });
        }

        const room = activeRooms.get(roomId);
        room.participants.set(socket.id, {
            username: socket.username,
            color: socket.userColor,
            socketId: socket.id,
        });

        // Send existing elements to the new joiner
        socket.emit('room-state', {
            elements: room.elements,
            participants: Array.from(room.participants.values()),
        });

        // Notify others in the room
        socket.to(roomId).emit('user-joined', {
            socketId: socket.id,
            username: socket.username,
            color: socket.userColor,
            participants: Array.from(room.participants.values()),
        });

        console.log(`${socket.username} joined room ${roomId}`);
    });

    // Draw/update an element
    socket.on('draw-element', ({ roomId, element }) => {
        const room = activeRooms.get(roomId);
        if (!room) return;

        // Update or add element
        const idx = room.elements.findIndex((el) => el.id === element.id);
        if (idx >= 0) {
            room.elements[idx] = element;
        } else {
            room.elements.push(element);
        }

        // Broadcast to others in the room
        socket.to(roomId).emit('element-updated', { element });
    });

    // Cursor movement
    socket.on('cursor-move', ({ roomId, x, y }) => {
        socket.to(roomId).emit('cursor-moved', {
            socketId: socket.id,
            username: socket.username,
            color: socket.userColor,
            x,
            y,
        });
    });

    // Erase element
    socket.on('erase-element', ({ roomId, elementId }) => {
        const room = activeRooms.get(roomId);
        if (!room) return;

        room.elements = room.elements.filter((el) => el.id !== elementId);
        socket.to(roomId).emit('element-erased', { elementId });
    });

    // Clear canvas
    socket.on('clear-canvas', ({ roomId }) => {
        const room = activeRooms.get(roomId);
        if (!room) return;

        room.elements = [];
        socket.to(roomId).emit('canvas-cleared');
    });

    // Chat message
    socket.on('chat-message', ({ roomId, message }) => {
        socket.to(roomId).emit('chat-message', message);
    });

    // Save canvas to DB periodically or on disconnect
    const saveRoom = async (roomId) => {
        const room = activeRooms.get(roomId);
        if (!room) return;
        try {
            await Room.findOneAndUpdate(
                { roomId },
                { elements: room.elements },
                { upsert: true }
            );
        } catch (e) {
            console.error('Error saving room:', e);
        }
    };

    // Handle disconnect
    socket.on('disconnect', () => {
        const { roomId, username } = socket;
        if (!roomId) return;

        const room = activeRooms.get(roomId);
        if (room) {
            room.participants.delete(socket.id);

            // Notify others
            socket.to(roomId).emit('user-left', {
                socketId: socket.id,
                username,
                participants: Array.from(room.participants.values()),
            });

            // Save to DB
            saveRoom(roomId);

            // Clean up empty rooms
            if (room.participants.size === 0) {
                activeRooms.delete(roomId);
            }
        }

        console.log(`${username} left room ${roomId}`);
    });
};
