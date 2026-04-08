require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const connectDB = require('./config/db');
const roomsRouter = require('./routes/rooms');
const authRouter = require('./routes/auth');
const canvasHandler = require('./socket/canvasHandler');
const signalingHandler = require('./socket/signalingHandler');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || 'http://localhost:5173',
        methods: ['GET', 'POST'],
    },
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// REST Routes
app.use('/api/auth', authRouter);
app.use('/api/rooms', roomsRouter);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Socket.IO
io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);
    canvasHandler(io, socket);
    signalingHandler(io, socket);
});

// Start server
const PORT = process.env.PORT || 5001;

async function start() {
    if (process.env.MONGO_URI) {
        try {
            await connectDB();
            console.log('✅ MongoDB connected');
        } catch (err) {
            console.warn(`⚠️  MongoDB unavailable — running with in-memory storage only`);
        }
    } else {
        console.log('ℹ️  No MONGO_URI set — running with in-memory storage only');
    }

    server.listen(PORT, () => {
        console.log(`🚀 ICM Server running on port ${PORT}`);
    });
}

start();

