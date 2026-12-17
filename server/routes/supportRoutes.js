import { Router } from 'express';
import { models } from '../models/index.js';
import { asyncHandler, HttpError } from '../utils/errors.js';

const router = Router();

router.post('/', asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!String(name || '').trim() || !String(subject || '').trim() || !String(message || '').trim()) {
    throw new HttpError(400, 'Name, subject, and message are required.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) throw new HttpError(400, 'Enter a valid email address.');
  const request = await models.support_requests.create({
    userId: req.session?.userId || undefined,
    name,
    email: normalizedEmail,
    subject,
    message,
  });
  res.status(201).json({ id: request._id, message: 'Your support request has been received.' });
}));

export default router;
