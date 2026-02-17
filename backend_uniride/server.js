// backend/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

// Import Routes (You will create these based on logic)
// const authRoutes = require('./routes/auth.routes');

const app = express();

// Connect to Database
connectDB();

// Middleware
app.use(cors()); // IMPORTANT: Allows Frontend to talk to Backend
app.use(express.json());

// Routes
// app.use('/api/auth', authRoutes);

// Health Check
app.get('/', (req, res) => res.send('API is running'));

// Socket.io Setup (Basic)
const server = require('http').createServer(app);
const io = require('socket.io')(server, {
  cors: {
    origin: "*", // In production, put your Vercel URL here
    methods: ["GET", "POST"]
  }
});

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  socket.on('disconnect', () => console.log('User disconnected'));
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));