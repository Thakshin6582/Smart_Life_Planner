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

router.get('/health', (req, res) => res.json({ status: 'ok', database: 'connected' }));
router.get('/dashboard', asyncHandler(dashboard));
router.get('/finance/summary', asyncHandler(financeSummary));
router.get('/calendar', asyncHandler(calendar));
router.get('/profile', asyncHandler(getProfile));
router.put('/profile', asyncHandler(async (req, res) => {
  const profile = req.defaultProfile;
  for (const field of ['name', 'email', 'mobile', 'photoData', 'timezone', 'selectedProfile']) {
    if (req.body[field] !== undefined) profile.set(field, req.body[field]);
  }
  await profile.save();
  res.json(profile);
}));
router.post('/notifications/read-all', asyncHandler(async (req, res) => {
  const result = await models.notifications.updateMany(
    { profile: req.defaultProfile._id, read: false },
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
