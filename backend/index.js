import express, { json } from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import quizRoutes from './routes/quizzes.js';
import notifRoutes from './routes/notifications.js';
import resultRoutes from './routes/results.js';
import authRoutes from './routes/auth.js';
import facultyRoutes from './routes/faculty.js';

dotenv.config();

const app = express();
app.use(json());

const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(',').map((o) => o.trim())
  : '*';

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

let cachedConn = null;
async function connectDB() {
  if (cachedConn && mongoose.connection.readyState === 1) {
    return cachedConn;
  }
  cachedConn = await mongoose.connect(process.env.MONGO_URI);
  return cachedConn;
}

// Ensure DB is connected for every serverless invocation
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('MongoDB connection error:', err);
    res.status(500).json({ message: 'Database connection failed' });
  }
});

app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'AssessX API' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'AssessX API' });
});

app.use('/api', authRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/notifications', notifRoutes);
app.use('/api/results', resultRoutes);

// Only start the HTTP server when running locally (not on Vercel serverless)
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3023;
  connectDB()
    .then(() => {
      console.log('MongoDB connected');
      app.listen(PORT, () => console.log('Server running on port', PORT));
    })
    .catch((err) => {
      console.error('MongoDB connection error', err);
    });
}

export default app;
