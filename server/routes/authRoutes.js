import { Router } from 'express';
import bcrypt from 'bcrypt';
import { models } from '../models/index.js';
import { asyncHandler, HttpError } from '../utils/errors.js';

const router = Router();
const passwordPattern = /^(?=.{8,128}$)(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).*$/;

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function validateCredentials(email, password) {
  if (!/^[^\s@]+@gmail\.com$/.test(email)) throw new HttpError(400, 'Use an email address ending in @gmail.com.');
  if (!passwordPattern.test(password)) {
    throw new HttpError(400, 'Password must be 8–128 characters and include an uppercase letter, a lowercase letter, a number, and a special character.');
  }
}

function publicUser(user, profile) {
  const fullName = user.fullName || user.name || profile.name || user.email.split('@')[0];
  return {
    id: user._id,
    name: fullName,
    fullName,
    email: user.email,
    mobileNumber: user.mobileNumber || profile.mobile || '',
    profilePhoto: user.profilePhoto || profile.photoData || '',
    timezone: user.timezone || profile.timezone || 'Asia/Kolkata',
  };
}

function regenerateSession(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.userId = String(user._id);
      req.session.sessionVersion = user.sessionVersion;
      req.session.save((saveError) => saveError ? reject(saveError) : resolve());
    });
  });
}

router.post('/register', asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || '');
  if (!name || name.length > 120) throw new HttpError(400, 'Enter a name no longer than 120 characters.');
  validateCredentials(email, password);
  if (await models.users.exists({ email })) throw new HttpError(409, 'An account already exists for this email.');

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await models.users.create({ name, fullName: name, email, passwordHash });
  let profile;
  try {
    profile = await models.profiles.create({ userId: user._id, name, email, isDefault: false });
    await models.settings.create({ userId: user._id, profile: profile._id });
    await regenerateSession(req, user);
  } catch (error) {
    await models.settings.deleteOne({ userId: user._id });
    await models.profiles.deleteOne({ userId: user._id });
    await models.users.deleteOne({ _id: user._id });
    throw error;
  }
  res.status(201).json({ user: publicUser(user, profile) });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || '');
  const user = await models.users.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }
  const profile = await models.profiles.findOne({ userId: user._id });
  if (!profile) throw new HttpError(403, 'Your planner profile is unavailable.');
  await regenerateSession(req, user);
  res.json({ user: publicUser(user, profile) });
}));

router.get('/me', asyncHandler(async (req, res) => {
  const userId = req.session?.userId;
  if (!userId) throw new HttpError(401, 'Please sign in to continue.');
  const user = await models.users.findById(userId);
  if (!user || req.session.sessionVersion !== user.sessionVersion) {
    await new Promise((resolve, reject) => req.session.destroy((error) => error ? reject(error) : resolve()));
    throw new HttpError(401, 'Your session has expired. Please sign in again.');
  }
  const profile = await models.profiles.findOne({ userId: user._id });
  if (!profile) throw new HttpError(403, 'Your planner profile is unavailable.');
  res.json({ user: publicUser(user, profile) });
}));

router.post('/logout', asyncHandler(async (req, res) => {
  await new Promise((resolve, reject) => req.session.destroy((error) => error ? reject(error) : resolve()));
  res.clearCookie('smart-life-planner.sid', { httpOnly: true, sameSite: 'lax', path: '/' });
  res.status(204).end();
}));

router.post('/change-password', asyncHandler(async (req, res) => {
  if (!req.session?.userId) throw new HttpError(401, 'Please sign in to continue.');
  const user = await models.users.findById(req.session.userId);
  if (!user || !(await bcrypt.compare(String(req.body.currentPassword || ''), user.passwordHash))) {
    throw new HttpError(401, 'Current password is incorrect.');
  }
  const password = String(req.body.password || '');
  validateCredentials(user.email, password);
  user.passwordHash = await bcrypt.hash(password, 12);
  user.sessionVersion += 1;
  await user.save();
  await regenerateSession(req, user);
  res.json({ message: 'Password changed successfully.' });
}));

router.delete('/account', asyncHandler(async (req, res) => {
  if (!req.session?.userId) throw new HttpError(401, 'Please sign in to continue.');
  const user = await models.users.findById(req.session.userId);
  if (!user || !(await bcrypt.compare(String(req.body.currentPassword || ''), user.passwordHash))) {
    throw new HttpError(401, 'Password is incorrect.');
  }
  await Promise.all(Object.values(models)
    .filter((Model) => Model !== models.users)
    .map((Model) => Model.deleteMany({ userId: user._id })));
  await models.users.deleteOne({ _id: user._id });
  await new Promise((resolve, reject) => req.session.destroy((error) => error ? reject(error) : resolve()));
  res.clearCookie('smart-life-planner.sid', { httpOnly: true, sameSite: 'lax', path: '/' });
  res.status(204).end();
}));

router.post('/reset-password', asyncHandler(async (req, res) => {
  if (process.env.NODE_ENV === 'production' || process.env.ALLOW_DEMO_PASSWORD_RESET !== 'true') {
    throw new HttpError(404, 'Password reset is unavailable.');
  }
  const email = normalizeEmail(req.body.email);
  const user = await models.users.findOne({ email });
  if (!user) throw new HttpError(404, 'No account exists for this email address.');
  const password = String(req.body.password || '');
  validateCredentials(email, password);
  const confirmPassword = String(req.body.confirmPassword || '');
  if (password !== confirmPassword) throw new HttpError(400, 'The passwords do not match.');
  user.passwordHash = await bcrypt.hash(password, 12);
  await user.save();
  res.json({ message: 'Password reset successfully.' });
}));

export default router;
