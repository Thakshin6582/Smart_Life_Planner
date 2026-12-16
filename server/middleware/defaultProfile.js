import { models } from '../models/index.js';
import { HttpError } from '../utils/errors.js';

export async function attachDefaultProfile(req, res, next) {
  try {
    const profile = await models.profiles.findOne({ isDefault: true });
    if (!profile) throw new HttpError(503, 'The local planner profile is not available.');
    req.defaultProfile = profile;
    next();
  } catch (error) {
    next(error);
  }
}
