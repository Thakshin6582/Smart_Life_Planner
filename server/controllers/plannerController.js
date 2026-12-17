import mongoose from 'mongoose';
import { models } from '../models/index.js';
import { HttpError } from '../utils/errors.js';
import { createNextOccurrence, scheduleReminder, writeActivity } from '../services/plannerService.js';

const dateFields = {
  responsibilities: ['dueDate'],
  bills: ['dueDate'],
  transactions: ['date'],
  important_dates: ['date'],
  weekly_reviews: ['weekStarting'],
};
function normalizeDates(resource, data) {
  for (const field of dateFields[resource] || []) {
    if (data[field] === '') data[field] = null;
    if (data[field] && /^\d{4}-\d{2}-\d{2}$/.test(data[field])) {
      data[field] = new Date(`${data[field]}T12:00:00`);
    }
  }
  if (resource === 'responsibilities' && data.dueDate && !data.originalDueDate) {
    data.originalDueDate = data.dueDate;
  }
  return data;
}

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function getUserResource(resource) {
  const Model = models[resource];
  if (!Model || ['users', 'support_requests', 'profiles'].includes(resource)) {
    throw new HttpError(404, 'Unknown data collection.');
  }
  return Model;
}

async function validateOwnedReferences(resource, data, userId) {
  const checks = [];
  if (resource === 'responsibilities' && data.category) {
    checks.push(models.categories.exists({ _id: data.category, userId }).then((found) => {
      if (!found) throw new HttpError(400, 'The selected category does not belong to this account.');
    }));
  }
  if (resource === 'businesses' && data.company) {
    checks.push(models.companies.exists({ _id: data.company, userId }).then((found) => {
      if (!found) throw new HttpError(400, 'The selected company does not belong to this account.');
    }));
  }
  if (resource === 'bank_accounts') {
    if (data.company) checks.push(models.companies.exists({ _id: data.company, userId }).then((found) => {
      if (!found) throw new HttpError(400, 'The selected company does not belong to this account.');
    }));
    if (data.business) checks.push(models.businesses.exists({ _id: data.business, userId }).then((found) => {
      if (!found) throw new HttpError(400, 'The selected business does not belong to this account.');
    }));
  }
  if (resource === 'family_groups' && data.sharedResponsibilityIds?.length) {
    checks.push(models.responsibilities.countDocuments({ _id: { $in: data.sharedResponsibilityIds }, userId }).then((count) => {
      if (count !== new Set(data.sharedResponsibilityIds.map(String)).size) {
        throw new HttpError(400, 'Only your own responsibilities can be shared.');
      }
    }));
  }
  await Promise.all(checks);
}

function makeSearch(resource, query, userId) {
  const filter = { userId };
  for (const key of ['status', 'context', 'direction', 'type', 'frequency', 'read']) {
    if (query[key] !== undefined && !(resource === 'bills' && key === 'status' && ['Overdue', 'Due', 'Upcoming'].includes(query.status))) {
      filter[key] = key === 'read' ? query[key] === 'true' : query[key];
    }
  }
  if (resource === 'bills' && ['Overdue', 'Due', 'Upcoming'].includes(query.status)) {
    const start = startOfToday();
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    filter.status = { $ne: 'Paid' };
    if (query.status === 'Overdue') filter.dueDate = { $lt: start };
    if (query.status === 'Due') filter.dueDate = { $gte: start, $lt: end };
    if (query.status === 'Upcoming') filter.dueDate = { $gte: end };
  }
  if (query.company) filter.company = query.company;
  if (query.bankAccount) filter.account = query.bankAccount;
  if (query.from || query.to) {
    const field = resource === 'bills' ? 'dueDate' : resource === 'transactions' || resource === 'important_dates' ? 'date' : 'dueDate';
    filter[field] = {};
    if (query.from) filter[field].$gte = new Date(`${query.from}T00:00:00`);
    if (query.to) {
      const end = /^\d{4}-\d{2}-\d{2}$/.test(query.to)
        ? new Date(`${query.to}T23:59:59.999`)
        : new Date(query.to);
      filter[field].$lte = end;
    }
  }
  if (query.search) {
    const searchText = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const searchFields = {
      profiles: ['name', 'email'],
      responsibilities: ['title', 'description', 'context'],
      categories: ['name', 'context'],
      bills: ['title', 'categoryName', 'context'],
      companies: ['name', 'legalName'],
      businesses: ['name'],
      bank_accounts: ['name', 'institution'],
      transactions: ['party', 'company', 'business', 'account', 'purpose'],
      important_dates: ['title', 'context'],
      lists: ['title', 'context'],
      reminders: ['title', 'message'],
      notifications: ['title', 'message'],
      activity_history: ['action', 'description'],
      weekly_reviews: ['completed', 'pending', 'rescheduling', 'cancelled'],
      family_groups: ['name'],
    }[resource] || [];
    if (searchFields.length) {
      filter.$or = searchFields.map((field) => ({ [field]: { $regex: searchText, $options: 'i' } }));
    }
  }
  return filter;
}

function serialize(resource, record) {
  const value = record.toObject ? record.toObject() : record;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (resource === 'responsibilities' && value.status !== 'Completed' && value.status !== 'Cancelled' && value.dueDate && new Date(value.dueDate) < today) {
    value.isOverdue = true;
  }
  if (resource === 'bills' && value.status !== 'Paid' && value.dueDate) {
    const due = new Date(value.dueDate);
    due.setHours(0, 0, 0, 0);
    if (due < today) {
      value.status = 'Overdue';
      value.isOverdue = true;
    } else if (due.getTime() === today.getTime()) {
      value.status = 'Due';
    }
  }
  return value;
}

function minorUnits(value) {
  const [whole = '0', fraction = ''] = String(value?.toString() || '0').split('.');
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0').slice(0, 2));
}

function fromMinorUnits(value) {
  return `${value / 100n}.${String(value % 100n).padStart(2, '0')}`;
}

export async function listRecords(req, res) {
  const resource = req.params.resource;
  const Model = getUserResource(resource);
  const filter = makeSearch(resource, req.query, req.userId);
  const allowedSorts = ['createdAt', 'updatedAt', 'dueDate', 'date', 'title', 'amount', 'name', 'status', 'priority'];
  const sortBy = allowedSorts.includes(req.query.sort) ? req.query.sort : 'createdAt';
  const sortOrder = req.query.order === 'asc' ? 1 : -1;
  const limit = Math.min(Math.max(Number(req.query.limit) || 200, 1), 500);
  let query = Model.find(filter).sort({ [sortBy]: sortOrder }).limit(limit);
  if (resource === 'businesses') query = query.populate('company', 'name');
  if (resource === 'bank_accounts') query = query.populate('company business', 'name');
  const records = await query;
  res.json(records.map((record) => serialize(resource, record)));
}

export async function getRecord(req, res) {
  const resource = req.params.resource;
  const Model = getUserResource(resource);
  const filter = { _id: req.params.id, userId: req.userId };
  const record = await Model.findOne(filter);
  if (!record) throw new HttpError(404, 'Record not found.');
  res.json(serialize(resource, record));
}

export async function createRecord(req, res) {
  const resource = req.params.resource;
  const Model = getUserResource(resource);
  const data = normalizeDates(resource, { ...req.body });
  data.userId = req.userId;
  data.profile = req.defaultProfile._id;
  await validateOwnedReferences(resource, data, req.userId);
  if (resource === 'bills' && data.categoryName) {
    const category = await models.categories.findOneAndUpdate(
      { userId: req.userId, profile: req.defaultProfile._id, name: data.categoryName },
      { $setOnInsert: { userId: req.userId, profile: req.defaultProfile._id, name: data.categoryName, context: data.context || 'Personal' } },
      { returnDocument: 'after', upsert: true, runValidators: true },
    );
    data.category = category._id;
  }
  if (resource === 'transactions') {
    const profile = req.defaultProfile._id;
    const userId = req.userId;
    const company = await models.companies.findOneAndUpdate(
      { userId, profile, name: data.company },
      { $setOnInsert: { userId, profile, name: data.company } },
      { returnDocument: 'after', upsert: true, runValidators: true },
    );
    const business = await models.businesses.findOneAndUpdate(
      { userId, profile, company: company._id, name: data.business },
      { $setOnInsert: { userId, profile, company: company._id, name: data.business } },
      { returnDocument: 'after', upsert: true, runValidators: true },
    );
    const bankAccount = await models.bank_accounts.findOneAndUpdate(
      { userId, profile, name: data.account, company: company._id },
      { $setOnInsert: { userId, profile, name: data.account, company: company._id, business: business._id } },
      { returnDocument: 'after', upsert: true, runValidators: true },
    );
    data.companyId = company._id;
    data.businessId = business._id;
    data.bankAccountId = bankAccount._id;
  }
  if (resource === 'responsibilities' && data.recurrence?.type && data.recurrence.type !== 'Never') data.recurrenceGroupId = new mongoose.Types.ObjectId().toString();
  if (resource === 'bills' && data.frequency !== 'One-time') data.recurrenceGroupId = new mongoose.Types.ObjectId().toString();
  if (resource === 'transactions' && data.recurrence?.type && data.recurrence.type !== 'Never') data.recurrenceGroupId = new mongoose.Types.ObjectId().toString();
  if (resource === 'important_dates' && data.repeat === 'Yearly') data.recurrenceGroupId = new mongoose.Types.ObjectId().toString();

  const record = await Model.create(data);
  if (['responsibilities', 'bills', 'transactions', 'important_dates'].includes(resource)) {
    const date = resource === 'transactions' || resource === 'important_dates' ? record.date : record.dueDate;
    await scheduleReminder(record.profile, resource, record, record.title || record.party || 'Planner reminder', date, record.reminder);
  }
  if (resource === 'responsibilities') await writeActivity(record.profile, record.userId, 'Responsibility', record._id, 'created', 'Responsibility created.');
  res.status(201).json(serialize(resource, record));
}

export async function updateRecord(req, res) {
  const resource = req.params.resource;
  const Model = getUserResource(resource);
  const filter = { _id: req.params.id, userId: req.userId };
  const record = await Model.findOne(filter);
  if (!record) throw new HttpError(404, 'Record not found.');
  const updates = normalizeDates(resource, { ...req.body });
  await validateOwnedReferences(resource, updates, req.userId);
  if (resource === 'bills' && ['Overdue', 'Due'].includes(updates.status)) updates.status = 'Upcoming';
  if (resource === 'transactions') {
    const profile = req.defaultProfile._id;
    const userId = req.userId;
    const companyName = updates.company || record.company;
    const businessName = updates.business || record.business;
    const accountName = updates.account || record.account;
    const company = await models.companies.findOneAndUpdate(
      { userId, profile, name: companyName },
      { $setOnInsert: { userId, profile, name: companyName } },
      { returnDocument: 'after', upsert: true, runValidators: true },
    );
    const business = await models.businesses.findOneAndUpdate(
      { userId, profile, company: company._id, name: businessName },
      { $setOnInsert: { userId, profile, company: company._id, name: businessName } },
      { returnDocument: 'after', upsert: true, runValidators: true },
    );
    const bankAccount = await models.bank_accounts.findOneAndUpdate(
      { userId, profile, name: accountName, company: company._id },
      { $setOnInsert: { userId, profile, name: accountName, company: company._id, business: business._id } },
      { returnDocument: 'after', upsert: true, runValidators: true },
    );
    updates.companyId = company._id;
    updates.businessId = business._id;
    updates.bankAccountId = bankAccount._id;
  }
  delete updates._id;
  delete updates.profile;
  delete updates.userId;
  const changes = {};
  for (const [key, value] of Object.entries(updates)) {
    if (['dueDate', 'date', 'status', 'title'].includes(key) && String(record[key] ?? '') !== String(value ?? '')) {
      changes[key] = { from: record[key] ?? null, to: value };
    }
    record.set(key, value);
  }
  await record.save();
  if (resource === 'responsibilities' && Object.keys(changes).length) {
    await writeActivity(record.profile, record.userId, 'Responsibility', record._id, 'updated', 'Responsibility details updated.', changes);
  }
  if (resource === 'responsibilities' && (updates.dueDate !== undefined || updates.reminder !== undefined)) {
    await models.reminders.updateMany(
      { userId: req.userId, profile: record.profile, relatedType: resource, relatedId: record._id, status: 'Scheduled' },
      { $set: { status: 'Cancelled' } },
    );
    await scheduleReminder(record.profile, resource, record, record.title, record.dueDate, record.reminder);
  }
  if (resource === 'bills' && (updates.dueDate !== undefined || updates.reminder !== undefined)) {
    await models.reminders.updateMany(
      { userId: req.userId, profile: record.profile, relatedType: resource, relatedId: record._id, status: 'Scheduled' },
      { $set: { status: 'Cancelled' } },
    );
    await scheduleReminder(record.profile, resource, record, record.title, record.dueDate, record.reminder);
  }
  if (resource === 'transactions' && (updates.date !== undefined || updates.reminder !== undefined)) {
    await models.reminders.updateMany(
      { userId: req.userId, profile: record.profile, relatedType: resource, relatedId: record._id, status: 'Scheduled' },
      { $set: { status: 'Cancelled' } },
    );
    await scheduleReminder(record.profile, resource, record, record.party, record.date, record.reminder);
  }
  if (resource === 'important_dates' && (updates.date !== undefined || updates.reminder !== undefined)) {
    await models.reminders.updateMany(
      { userId: req.userId, profile: record.profile, relatedType: resource, relatedId: record._id, status: 'Scheduled' },
      { $set: { status: 'Cancelled' } },
    );
    await scheduleReminder(record.profile, resource, record, record.title, record.date, record.reminder);
  }
  if ((resource === 'responsibilities' && ['Completed', 'Cancelled'].includes(record.status))
    || (resource === 'bills' && record.status === 'Paid')
    || (resource === 'transactions' && ['Paid', 'Received'].includes(record.status))) {
    await models.reminders.updateMany(
      { userId: req.userId, profile: record.profile, relatedType: resource, relatedId: record._id, status: 'Scheduled' },
      { $set: { status: 'Cancelled' } },
    );
  }
  if (resource === 'responsibilities' && updates.status === 'Completed') await createNextOccurrence(resource, record);
  if (resource === 'bills' && updates.status === 'Paid') {
    record.paidAt = new Date();
    await record.save();
    await createNextOccurrence(resource, record);
  }
  if (resource === 'transactions' && ['Paid', 'Received'].includes(updates.status)) await createNextOccurrence(resource, record);
  res.json(serialize(resource, record));
}

export async function deleteRecord(req, res) {
  const resource = req.params.resource;
  const Model = getUserResource(resource);
  const filter = { _id: req.params.id, userId: req.userId };
  const record = await Model.findOneAndDelete(filter);
  if (!record) throw new HttpError(404, 'Record not found.');
  if (resource === 'responsibilities') {
    await models.activity_history.create({
      profile: record.profile,
      userId: record.userId,
      entityType: 'Responsibility',
      entityId: record._id,
      action: 'deleted',
      description: `Responsibility "${record.title}" deleted.`,
    });
  }
  if (['responsibilities', 'bills', 'transactions', 'important_dates'].includes(resource)) {
    await models.reminders.updateMany(
      { userId: req.userId, profile: record.profile, relatedType: resource, relatedId: record._id, status: 'Scheduled' },
      { $set: { status: 'Cancelled' } },
    );
  }
  res.status(204).end();
}

export async function dashboard(req, res) {
  const profile = req.defaultProfile._id;
  const userId = req.userId;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const [responsibilities, bills, transactions, dates, unreadNotifications] = await Promise.all([
    models.responsibilities.find({ userId, profile }).lean(),
    models.bills.find({ userId, profile }).lean(),
    models.transactions.find({ userId, profile }).lean(),
    models.important_dates.find({ userId, profile, date: { $gte: today } }).sort({ date: 1 }).limit(10).lean(),
    models.notifications.countDocuments({ userId, profile, read: false }),
  ]);
  const openTasks = responsibilities.filter((item) => !['Completed', 'Cancelled'].includes(item.status));
  const overdueTasks = openTasks.filter((item) => item.dueDate && new Date(item.dueDate) < today);
  const unpaidBills = bills.filter((item) => item.status !== 'Paid');
  const overdueBills = unpaidBills.filter((item) => new Date(item.dueDate) < today);
  const total = (rows) => {
    return fromMinorUnits(rows.reduce((sum, item) => sum + minorUnits(item.amount), 0n));
  };
  res.json({
    counts: {
      today: openTasks.filter((item) => item.dueDate && new Date(item.dueDate) >= today && new Date(item.dueDate) < tomorrow).length,
      completed: responsibilities.filter((item) => item.status === 'Completed').length,
      overdue: overdueTasks.length + overdueBills.length,
      pendingBills: unpaidBills.length,
      totalResponsibilities: responsibilities.length,
      pendingResponsibilities: openTasks.length,
      notifications: unreadNotifications,
    },
    totals: {
      upcomingBills: total(unpaidBills.filter((item) => new Date(item.dueDate) >= today)),
      overdueBills: total(overdueBills),
      paidBills: total(bills.filter((item) => item.status === 'Paid')),
      expectedInbound: total(transactions.filter((item) => item.direction === 'Inbound' && !['Received', 'Paid'].includes(item.status))),
      plannedOutbound: total(transactions.filter((item) => item.direction === 'Outbound' && item.status !== 'Paid')),
      followUps: transactions.filter((item) => item.status === 'Follow up').length,
      paymentsDue: transactions.filter((item) => item.direction === 'Outbound' && item.status !== 'Paid').length,
      recurringBills: unpaidBills.filter((item) => item.frequency !== 'One-time').length,
      totalIncome: total(transactions.filter((item) => item.direction === 'Inbound')),
      totalExpenses: total(transactions.filter((item) => item.direction === 'Outbound')),
      receivedIncome: total(transactions.filter((item) => item.direction === 'Inbound' && item.status === 'Received')),
      paidExpenses: total(transactions.filter((item) => item.direction === 'Outbound' && item.status === 'Paid')),
    },
    todayResponsibilities: openTasks.filter((item) => item.dueDate && new Date(item.dueDate) >= today && new Date(item.dueDate) < tomorrow),
    overdueItems: [...overdueTasks.map((item) => ({ ...item, kind: 'Responsibility' })), ...overdueBills.map((item) => ({ ...item, kind: 'Bill' }))],
    upcomingDates: dates,
    completionByContext: [...new Set(responsibilities.map((item) => item.context))].map((context) => {
      const items = responsibilities.filter((item) => item.context === context);
      return { context, completed: items.filter((item) => item.status === 'Completed').length, total: items.length };
    }),
  });
}

export async function financeSummary(req, res) {
  const transactions = await models.transactions.find({ userId: req.userId, profile: req.defaultProfile._id }).lean();
  const group = (field) => {
    const groups = new Map();
    transactions.forEach((transaction) => {
      const name = transaction[field] || 'Unassigned';
      const currency = transaction.currency || 'INR';
      const key = `${name}\u0000${currency}`;
      if (!groups.has(key)) groups.set(key, { name, currency, inbound: 0n, outbound: 0n });
      const value = groups.get(key);
      if (transaction.direction === 'Inbound') value.inbound += minorUnits(transaction.amount);
      else value.outbound += minorUnits(transaction.amount);
    });
    return [...groups.values()].map((item) => ({
      name: item.name,
      currency: item.currency,
      inbound: fromMinorUnits(item.inbound),
      outbound: fromMinorUnits(item.outbound),
    }));
  };
  res.json({ byCompany: group('company'), byBankAccount: group('account') });
}

export async function calendar(req, res) {
  const profile = req.defaultProfile._id;
  const userId = req.userId;
  const start = req.query.from
    ? new Date(`${req.query.from}T00:00:00`)
    : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const end = req.query.to
    ? /^\d{4}-\d{2}-\d{2}$/.test(req.query.to)
      ? new Date(`${req.query.to}T23:59:59.999`)
      : new Date(req.query.to)
    : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0, 23, 59, 59);
  const [responsibilities, bills, importantDates, transactions] = await Promise.all([
    models.responsibilities.find({ userId, profile, dueDate: { $gte: start, $lte: end }, status: { $nin: ['Completed', 'Cancelled'] } }).lean(),
    models.bills.find({ userId, profile, dueDate: { $gte: start, $lte: end } }).lean(),
    models.important_dates.find({ userId, profile, date: { $gte: start, $lte: end } }).lean(),
    models.transactions.find({ userId, profile, date: { $gte: start, $lte: end } }).lean(),
  ]);
  res.json([
    ...responsibilities.map((item) => ({ ...item, kind: 'Task', date: item.dueDate })),
    ...bills.map((item) => ({ ...item, kind: 'Bill', date: item.dueDate })),
    ...importantDates.map((item) => ({ ...item, kind: 'Important date' })),
    ...transactions.map((item) => ({ ...item, kind: 'Transaction' })),
  ].sort((a, b) => new Date(a.date) - new Date(b.date)));
}

export async function getProfile(req, res) {
  const [profile, user] = await Promise.all([
    models.profiles.findOne({ _id: req.defaultProfile._id, userId: req.userId }).lean(),
    models.users.findById(req.userId).lean(),
  ]);
  if (!profile || !user) throw new HttpError(404, 'User profile not found.');
  res.json({
    ...profile,
    name: user.fullName || user.name || profile.name || user.email.split('@')[0],
    fullName: user.fullName || user.name || profile.name || '',
    email: user.email,
    mobile: user.mobileNumber || profile.mobile || '',
    mobileNumber: user.mobileNumber || profile.mobile || '',
    photoData: user.profilePhoto || profile.photoData || '',
    profilePhoto: user.profilePhoto || profile.photoData || '',
    timezone: user.timezone || profile.timezone || 'Asia/Kolkata',
  });
}
