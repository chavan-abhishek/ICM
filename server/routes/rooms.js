const express = require('express');
const { v4: uuidv4 } = require('uuid');
const mongoose = require('mongoose');
const Room = require('../models/Room');

const router = express.Router();

// In-memory fallback when MongoDB is unavailable
const inMemoryRooms = new Map();

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

// Create a new room
router.post('/', async (req, res) => {
  try {
    const roomId = uuidv4().slice(0, 8);
    const name = req.body.name || 'Untitled Room';

    if (isDbConnected()) {
      const room = await Room.create({ roomId, name });
      console.log(`✅ Room "${room.name}" (${room.roomId}) saved to MongoDB`);
      res.status(201).json({ roomId: room.roomId, name: room.name });
    } else {
      inMemoryRooms.set(roomId, { roomId, name, elements: [], createdAt: new Date() });
      console.log(`⚠️ Room "${name}" (${roomId}) saved in-memory (no DB)`);
      res.status(201).json({ roomId, name });
    }
  } catch (err) {
    console.error('Create room error:', err);
    res.status(500).json({ error: 'Failed to create room' });
  }
});

// Get room info
router.get('/:id', async (req, res) => {
  try {
    if (isDbConnected()) {
      const room = await Room.findOne({ roomId: req.params.id });
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }
      res.json({
        roomId: room.roomId,
        name: room.name,
        elements: room.elements,
      });
    } else {
      const room = inMemoryRooms.get(req.params.id);
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }
      res.json(room);
    }
  } catch (err) {
    console.error('Get room error:', err);
    res.status(500).json({ error: 'Failed to get room' });
  }
});

module.exports = router;
