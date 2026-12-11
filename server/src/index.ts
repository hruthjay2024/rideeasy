import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/auth';
import rideRoutes from './routes/rides';
import paymentRoutes from './routes/payments';
import ratingRoutes from './routes/ratings';
import { setupSocketIO } from './socket';

dotenv.config();

const app = express();
const server = http.createServer(app);

export const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  },
});

app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/rides', rideRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/ratings', ratingRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'RideEasy Backend Server', timestamp: new Date() });
});

// Setup Socket.io logic
setupSocketIO(io);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`=================================`);
  console.log(`🚀 RideEasy Server running on port ${PORT}`);
  console.log(`http://localhost:${PORT}`);
  console.log(`=================================`);
});
