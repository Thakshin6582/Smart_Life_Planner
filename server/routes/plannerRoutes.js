import { Router } from 'express';
import { models } from '../models/index.js';
import {
  calendar,
  createRecord,
  dashboard,
  deleteRecord,
  financeSummary,
  getProfile,
  getRecord,
  listRecords,
  updateRecord,
} from '../controllers/plannerController.js';
import { asyncHandler, HttpError } from '../utils/errors.js';

const router = Router();
const photoMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

function validateProfilePhoto(value) {
  if (typeof value !== 'string' || value.length > 7000000) {
    throw new HttpError(400, 'Profile photo must be 5 MB or smaller.');
  }
  if (value === '') return;
  const match = value.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match || !photoMimeTypes.has(match[1])) {
    throw new HttpError(400, 'Profile photo must be a JPG, JPEG, PNG, or WebP image.');
  }
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length > 5 * 1024 * 1024) throw new HttpError(400, 'Profile photo must be 5 MB or smaller.');
  const validSignature = match[1] === 'image/jpeg'
    ? bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    : match[1] === 'image/png'
      ? bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!validSignature) throw new HttpError(400, 'The uploaded file is not a valid image.');
}

router.get('/health', (req, res) => res.json({ status: 'ok', database: 'connected' }));
router.get('/dashboard', asyncHandler(dashboard));
router.get('/finance/summary', asyncHandler(financeSummary));
router.get('/calendar', asyncHandler(calendar));
router.get('/profile', asyncHandler(getProfile));
router.put('/profile', asyncHandler(async (req, res) => {
  const profile = req.defaultProfile;
  const user = await models.users.findById(req.userId);
  if (!user) throw new HttpError(404, 'User profile not found.');

  const name = req.body.fullName ?? req.body.name;
  const mobile = req.body.mobileNumber ?? req.body.mobile;
  const photo = req.body.profilePhoto ?? req.body.photoData;
  const timezone = req.body.timezone;
  if (name !== undefined) {
    const fullName = String(name).trim();
    if (!fullName || fullName.length > 120) throw new HttpError(400, 'Enter a name between 1 and 120 characters.');
    user.name = fullName;
    user.fullName = fullName;
    profile.name = fullName;
  }
  if (mobile !== undefined) {
    const mobileNumber = String(mobile).trim();
    if (mobileNumber.length > 40) throw new HttpError(400, 'Mobile number must be 40 characters or fewer.');
    user.mobileNumber = mobileNumber;
    profile.mobile = mobileNumber;
  }
  if (photo !== undefined) {
    validateProfilePhoto(photo);
    user.profilePhoto = photo;
    profile.photoData = photo;
  }
  if (timezone !== undefined) {
    const timezoneName = String(timezone).trim();
    try {
      new Intl.DateTimeFormat('en', { timeZone: timezoneName });
    } catch {
      throw new HttpError(400, 'Choose a valid timezone.');
    }
    user.timezone = timezoneName;
    profile.timezone = timezoneName;
  }
  if (req.body.selectedProfile !== undefined) profile.selectedProfile = req.body.selectedProfile;
  await user.save();
  await profile.save();
  res.json({
    ...profile.toObject(),
    name: user.fullName || user.name,
    fullName: user.fullName || user.name,
    email: user.email,
    mobile: user.mobileNumber,
    mobileNumber: user.mobileNumber,
    photoData: user.profilePhoto,
    profilePhoto: user.profilePhoto,
    timezone: user.timezone,
  });
}));
router.post('/notifications/read-all', asyncHandler(async (req, res) => {
  const result = await models.notifications.updateMany(
    { userId: req.userId, profile: req.defaultProfile._id, read: false },
    { $set: { read: true } },
  );
  res.json({ updated: result.modifiedCount });
}));

router.get('/:resource/:id', asyncHandler(getRecord));
router.put('/:resource/:id', asyncHandler(updateRecord));
router.patch('/:resource/:id', asyncHandler(updateRecord));
router.delete('/:resource/:id', asyncHandler(deleteRecord));
router.get('/:resource', asyncHandler(listRecords));
router.post('/:resource', asyncHandler(createRecord));

router.use((req, res, next) => next(new HttpError(404, 'API endpoint not found.')));

export default router;
