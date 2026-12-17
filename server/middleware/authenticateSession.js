import { models } from '../models/index.js';
import { HttpError } from '../utils/errors.js';

export async function authenticateSession(req, res, next) {
  try {
    const userId = req.session?.userId;
    if (!userId) throw new HttpError(401, 'Please sign in to continue.');

    const user = await models.users.findById(userId);
    if (!user || req.session.sessionVersion !== user.sessionVersion) {
      await new Promise((resolve, reject) => req.session.destroy((error) => error ? reject(error) : resolve()));
      throw new HttpError(401, 'Your session has expired. Please sign in again.');
    }

    const profile = await models.profiles.findOne({ userId: user._id });
    if (!profile) throw new HttpError(403, 'Your planner profile is unavailable.');
    req.user = user;
    req.userId = user._id;
    req.defaultProfile = profile;
    next();
  } catch (error) {
    next(error);
  }
}
