require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const cors = require('cors');
const mysql = require('mysql2/promise');

// --- Route Imports ---
const authRoutes = require('./api/auth');
const tutorRoutes = require('./api/tutors');
const sessionRoutes = require('./api/sessions');
const leaderboardRoutes = require('./api/leaderboard');
const profileRoutes = require('./api/profile');
const resourceRoutes = require('./api/resources');
const adminRoutes = require('./api/admin');
const quizRoutes = require('./api/quizzes');
const collaborateRoutes = require('./api/collaborate');
const usersRoutes = require('./api/users');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// --- Database Connection ---
const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE
};

let pool;
try {
    pool = mysql.createPool(dbConfig);
    console.log("DB Pool created.");
} catch (error) {
    console.error("DB Pool failed:", error);
}

app.use((req, res, next) => {
    req.pool = pool;
    next();
});

// --- API Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/tutors', tutorRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/collaborate', collaborateRoutes);
app.use('/api/users', usersRoutes);

// --- ⭐ NEW: WebSocket Server Setup ---
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "http://localhost:3000", // Your Frontend URL
        methods: ["GET", "POST"]
    }
});

io.on("connection", (socket) => {
    // console.log(`User connected: ${socket.id}`);

    // User joins a specific "Session Room" (roomId = sessionId)
    socket.on("join_session", (sessionId) => {
        socket.join(sessionId);
        // console.log(`User joined session room: ${sessionId}`);
    });

    // Handle sending messages
    socket.on("send_message", async (data) => {
        // data = { sessionId, senderId, receiverId, message, authorName }
        
        // 1. Broadcast to others in the room IMMEDIATELY for speed
        socket.to(data.sessionId).emit("receive_message", data);

        // 2. Save to Database (Async)
        try {
            // Include session_id in the INSERT query
            const query = `
                INSERT INTO ChatMessages (session_id, sender_id, receiver_id, message_text) 
                VALUES (?, ?, ?, ?)
            `;
            await pool.query(query, [data.sessionId, data.senderId, data.receiverId, data.message]);
        } catch (err) {
            console.error("Error saving chat message:", err);
        }
    });

    // ⭐ NEW: Handle Read Receipts (Blue Ticks)
    socket.on("mark_read", async (data) => {
        // data = { sessionId, userId } (userId is the person READING the messages)
        
        try {
            // 1. Update Database: Mark all messages received by this user in this session as read
            // We explicitly check 'is_read = FALSE' to avoid unnecessary updates
            const query = `
                UPDATE ChatMessages 
                SET is_read = TRUE 
                WHERE session_id = ? AND receiver_id = ? AND is_read = FALSE
            `;
            await pool.query(query, [data.sessionId, data.userId]);
            
            // 2. Notify the *Sender* (the other person in the room) that their messages were read
            // We broadcast to the room so the sender's UI updates instantly
            socket.to(data.sessionId).emit("messages_read_update");
            
        } catch (err) {
            console.error("Error marking messages read:", err);
        }
    });

    socket.on("disconnect", () => {
        // console.log("User Disconnected", socket.id);
    });
});

// Change 'app.listen' to 'server.listen'
server.listen(PORT, () => {
    console.log(`Server (HTTP + Socket) running on http://localhost:${PORT}`);
});