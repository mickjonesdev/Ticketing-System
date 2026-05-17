import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import cron from 'node-cron';
import apiRoutes from './routes/api.js';
import { Activity, Comment, Notification, Ticket } from './models/Schema.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'change-this-jwt-secret-in-production';

const MONGODB_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ticket-app';
const DELETED_TICKET_RETENTION_MS = 48 * 60 * 60 * 1000;

const allowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map(o => o.trim())
  : ['http://localhost:3000'];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      callback(new Error(`CORS blocked: ${origin}`));
    },
    credentials: true,
  })
);

app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

app.use('/api', apiRoutes);

app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    cron.schedule('0 * * * *', async () => {
      const cutoff = new Date(Date.now() - DELETED_TICKET_RETENTION_MS).toISOString();
      try {
        const expiredTickets = await Ticket.find({ deletedAt: { $lte: cutoff } }).select('id');
        const expiredTicketIds = expiredTickets.map(ticket => ticket.id);

        if (expiredTicketIds.length === 0) return;

        await Promise.all([
          Ticket.deleteMany({ id: { $in: expiredTicketIds } }),
          Comment.deleteMany({ ticketId: { $in: expiredTicketIds } }),
          Activity.deleteMany({ ticketId: { $in: expiredTicketIds } }),
          Notification.deleteMany({ ticketId: { $in: expiredTicketIds } })
        ]);
      } catch (err) {
        console.error('Deleted ticket cleanup failed:', err);
      }
    });
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
  });
