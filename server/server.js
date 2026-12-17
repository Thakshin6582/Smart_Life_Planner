import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import cron from 'node-cron';
import { connectDatabase } from './config/db.js';
import plannerRoutes from './routes/plannerRoutes.js';
import authRoutes from './routes/authRoutes.js';
import supportRoutes from './routes/supportRoutes.js';
import { deliverDueReminders, generateRecurringImportantDates } from './services/plannerService.js';
import { errorHandler } from './utils/errors.js';
import { authenticateSession } from './middleware/authenticateSession.js';

const app = express();
const port = Number(process.env.PORT) || 5000;
const sessionSecret = String(process.env.SESSION_SECRET || '');
if (sessionSecret.length < 32 || sessionSecret.startsWith('replace-with-')) {
  throw new Error('Set SESSION_SECRET to a private random value of at least 32 characters in server/.env.');
}

app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,
}));
app.use(express.json({ limit: '9mb' }));
app.use(session({
  name: 'smart-life-planner.sid',
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGO_URI,
    collectionName: 'sessions',
    ttl: 7 * 24 * 60 * 60,
  }),
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
}));
app.use('/api/auth', authRoutes);
app.use('/api/support', supportRoutes);
app.use('/api', authenticateSession, plannerRoutes);
app.use(errorHandler);

try {
  await connectDatabase();
  cron.schedule('* * * * *', () => {
    deliverDueReminders().catch((error) => console.error('Reminder scheduler failed:', error));
  });
  cron.schedule('0 1 * * *', () => {
    generateRecurringImportantDates().catch((error) => console.error('Recurring date generation failed:', error));
  });
  app.listen(port, 'localhost', () => {
    console.log(`Smart Life Planner API listening at http://localhost:${port}/api`);
  });
} catch (error) {
  console.error('Unable to start the API server or connect to MongoDB:', error.message);
  process.exitCode = 1;
}
