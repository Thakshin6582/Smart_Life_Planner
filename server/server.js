import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import cron from 'node-cron';
import { connectDatabase } from './config/db.js';
import plannerRoutes from './routes/plannerRoutes.js';
import { deliverDueReminders, generateRecurringImportantDates } from './services/plannerService.js';
import { errorHandler } from './utils/errors.js';
import { attachDefaultProfile } from './middleware/defaultProfile.js';

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}));
app.use(express.json({ limit: '2mb' }));
app.use('/api', attachDefaultProfile, plannerRoutes);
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
