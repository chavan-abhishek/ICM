const express = require('express');
const { v4: uuidv4 } = require('uuid');
const mongoose = require('mongoose');
const Room = require('../models/Room');
const { authMiddleware, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

const inMemoryRooms = new Map();

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

// Create a new room (auth optional — attaches createdBy if logged in)
router.post('/', optionalAuth, async (req, res) => {
  try {
    const roomId = uuidv4().slice(0, 8);
    const name = req.body.name || 'Untitled Room';

    if (isDbConnected()) {
      const roomData = { roomId, name };
      if (req.user) {
        roomData.createdBy = req.user.id;
      }
      const room = await Room.create(roomData);
      console.log(`✅ Room "${room.name}" (${room.roomId}) saved to MongoDB`);
      res.status(201).json({ roomId: room.roomId, name: room.name });
    } else {
      inMemoryRooms.set(roomId, {
        roomId,
        name,
        elements: [],
        createdBy: req.user ? req.user.id : null,
        createdAt: new Date(),
        lastActive: new Date(),
      });
      console.log(`⚠️ Room "${name}" (${roomId}) saved in-memory (no DB)`);
      res.status(201).json({ roomId, name });
    }
  } catch (err) {
    console.error('Create room error:', err);
    res.status(500).json({ error: 'Failed to create room' });
  }
});

// Get my rooms (requires auth)
router.get('/my', authMiddleware, async (req, res) => {
  try {
    if (!isDbConnected()) {
      // Return in-memory rooms created by this user
      const rooms = Array.from(inMemoryRooms.values())
        .filter((r) => r.createdBy === req.user.id);
      return res.json(rooms);
    }

    const rooms = await Room.find({ createdBy: req.user.id })
      .select('roomId name thumbnail lastActive createdAt')
      .sort({ lastActive: -1 })
      .lean();

    res.json(rooms);
  } catch (err) {
    console.error('Get my rooms error:', err);
    res.status(500).json({ error: 'Failed to get rooms' });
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

// Save thumbnail for a room
router.put('/:id/thumbnail', optionalAuth, async (req, res) => {
  try {
    const { thumbnail } = req.body;
    if (!thumbnail) {
      return res.status(400).json({ error: 'Thumbnail data required' });
    }

    if (isDbConnected()) {
      const room = await Room.findOneAndUpdate(
        { roomId: req.params.id },
        { thumbnail, lastActive: new Date() },
        { new: true }
      );
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }
      res.json({ success: true });
    } else {
      const room = inMemoryRooms.get(req.params.id);
      if (room) {
        room.thumbnail = thumbnail;
        room.lastActive = new Date();
      }
      res.json({ success: true });
    }
  } catch (err) {
    console.error('Save thumbnail error:', err);
    res.status(500).json({ error: 'Failed to save thumbnail' });
  }
});

module.exports = router;
