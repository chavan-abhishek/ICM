# Infinite Canvas Meet (ICM)

A real-time collaborative infinite canvas with built-in peer-to-peer video calling. Sketch, diagram, and brainstorm with your team — all in one place.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socket.io&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-P2P-333333?logo=webrtc&logoColor=white)

---

## ✨ Features

- **Infinite Canvas** — Pan, zoom, and draw without boundaries using HTML5 Canvas + [Rough.js](https://roughjs.com/) for a hand-drawn aesthetic
- **Drawing Tools** — Pencil, Line, Rectangle, Ellipse, Text, Eraser, and Selection tool with customizable stroke colors and widths
- **Real-time Collaboration** — All canvas strokes sync instantly across participants via Socket.IO
- **Live Cursors** — See where other participants are pointing in real-time
- **Peer-to-Peer Video Calling** — Browser-native WebRTC video/audio with camera and mic toggle controls
- **Room-based Sessions** — Create or join rooms with shareable Room IDs
- **Dark Glassmorphism UI** — Modern dark theme with glass-effect panels and smooth animations
- **Resilient Architecture** — Works with or without MongoDB (falls back to in-memory storage)

---

## 🛠️ Tech Stack

| Layer      | Technology                                                  |
|------------|-------------------------------------------------------------|
| Frontend   | React 19, Vite, React Router v7, Rough.js                  |
| Backend    | Node.js, Express.js                                        |
| Real-time  | Socket.IO (canvas sync, cursor presence, signaling)        |
| Video      | Native WebRTC `RTCPeerConnection` (STUN via Google servers) |
| Database   | MongoDB + Mongoose (optional)                               |
| Tooling    | Vite dev server with HMR, API & WebSocket proxy             |

---

## 📁 Project Structure

```
ICM/
├── client/                    # React frontend (Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── Canvas/        # InfiniteCanvas, Toolbar, useCanvas hook
│   │   │   ├── Cursors/       # RemoteCursors overlay
│   │   │   ├── UI/            # Header
│   │   │   └── Video/         # VideoGrid, VideoTile
│   │   ├── hooks/
│   │   │   ├── useSocket.js   # Socket.IO connection manager
│   │   │   └── useWebRTC.js   # WebRTC peer connection logic
│   │   ├── pages/
│   │   │   ├── Home.jsx       # Landing page — create/join rooms
│   │   │   └── Room.jsx       # Main canvas + video room
│   │   ├── utils/
│   │   │   └── canvasUtils.js # Drawing helpers
│   │   ├── App.jsx            # Route definitions
│   │   ├── main.jsx           # Entry point
│   │   └── index.css          # Global styles & design system
│   ├── vite.config.js         # Dev server, proxy config
│   └── package.json
├── server/                    # Express + Socket.IO backend
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── models/
│   │   └── Room.js            # Room schema
│   ├── routes/
│   │   └── rooms.js           # REST API for room CRUD
│   ├── socket/
│   │   ├── canvasHandler.js   # Canvas sync events
│   │   └── signalingHandler.js# WebRTC signaling relay
│   ├── index.js               # Server entry point
│   ├── .env                   # Environment variables
│   └── package.json
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9
- **MongoDB** (optional — the app runs without it using in-memory storage)

### 1. Clone the Repository

```bash
git clone https://github.com/chavan-abhishek/ICM.git
cd ICM
```

### 2. Setup the Server

```bash
cd server
npm install
```

Create a `.env` file in `server/` (or use the existing one):

```env
PORT=5001
MONGO_URI=mongodb://localhost:27017/icm
CLIENT_URL=http://localhost:5173
```

> **Note:** If `MONGO_URI` is not set or MongoDB is unavailable, the server will automatically fall back to in-memory storage.

Start the server:

```bash
npm run dev
```

The server will start on **http://localhost:5001**.

### 3. Setup the Client

Open a new terminal:

```bash
cd client
npm install
npm run dev
```

The client will start on **http://localhost:5173**.

### 4. Open the App

Navigate to **http://localhost:5173** in your browser. You can:

1. Enter your name
2. Click **Create New Room** to start a session
3. Share the **Room ID** with others to collaborate
4. Or paste a Room ID and click **Join**

---

## 🎯 Usage

### Canvas Controls

| Action             | Control                      |
|--------------------|------------------------------|
| Pan                | Select Hand tool and drag, or hold Space + drag |
| Zoom               | Scroll wheel                 |
| Draw               | Select a tool from the left toolbar |
| Change Color       | Pick from the color palette  |
| Change Stroke Width| Select from the width options|
| Clear Canvas       | Click the 🗑️ button          |

### Video Calling

- Click the **video button** to start your camera and mic
- Toggle camera/mic on and off independently
- Video tiles appear in the bottom-right corner
- Connections are peer-to-peer (no media server required)

---

## 🔌 API Endpoints

| Method | Endpoint        | Description              |
|--------|-----------------|--------------------------|
| GET    | `/api/health`   | Health check             |
| POST   | `/api/rooms`    | Create a new room        |
| GET    | `/api/rooms/:id`| Get room details         |

---

## 🧩 Socket Events

### Canvas

| Event            | Direction       | Description                        |
|------------------|-----------------|------------------------------------|
| `join-room`      | Client → Server | Join a canvas room                 |
| `canvas-draw`    | Client → Server | Broadcast a drawing element        |
| `canvas-state`   | Server → Client | Sync full canvas state on join     |
| `canvas-clear`   | Bi-directional  | Clear all elements                 |

### Video / WebRTC Signaling

| Event                  | Direction       | Description                    |
|------------------------|-----------------|--------------------------------|
| `video-ready`          | Client → Server | Notify peers that video is on  |
| `webrtc-offer`         | Client → Server | Forward SDP offer              |
| `webrtc-answer`        | Client → Server | Forward SDP answer             |
| `webrtc-ice-candidate` | Client → Server | Forward ICE candidate          |

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
