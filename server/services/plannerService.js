import { models } from '../models/index.js';

const oneMinute = 60 * 1000;

function subtractLead(date, reminder) {
  const text = String(reminder || '').toLowerCase();
  const amounts = [...text.matchAll(/(\d+)\s*(minutes?|hours?|days?|weeks?)/g)];
  const units = { minute: oneMinute, hour: oneMinute * 60, day: oneMinute * 60 * 24, week: oneMinute * 60 * 24 * 7 };
  return amounts.map((match) => {
    const unit = match[2].replace(/s$/, '');
    return new Date(new Date(date).getTime() - Number(match[1]) * units[unit]);
  });
}

export async function scheduleReminder(profile, type, record, title, date, preference) {
  if (!date) return;
  const settings = await models.settings.findOne({ profile }).lean();
  const selectedPreference = preference || (type === 'bills' ? settings?.defaultBillReminder : settings?.defaultTaskReminder);
  if (!selectedPreference || /no reminder/i.test(selectedPreference)) return;
  const text = String(selectedPreference).toLowerCase();
  const offsets = subtractLead(date, text);
  if (!offsets.length || /due date|at due time|on due date/i.test(text)) offsets.push(new Date(date));
  const uniqueTimes = [...new Set(offsets.map((item) => item.getTime()))];
  await Promise.all(uniqueTimes.map((scheduledTime) => models.reminders.create({
    userId: record.userId,
    profile,
    title,
    message: `${title} is due ${new Date(date).toLocaleDateString()}.`,
    relatedType: type,
    relatedId: record._id,
    scheduledFor: new Date(scheduledTime),
  })));
}

export async function writeActivity(profile, userId, entityType, entityId, action, description, changes = {}) {
  await models.activity_history.create({ profile, userId, entityType, entityId, action, description, changes });
}

export async function deliverDueReminders() {
  const now = new Date();
  const due = await models.reminders.find({ userId: { $exists: true }, status: 'Scheduled', scheduledFor: { $lte: now } }).limit(200);
  for (const reminder of due) {
    await models.notifications.create({
      userId: reminder.userId,
      profile: reminder.profile,
      title: reminder.title,
      message: reminder.message,
      type: 'Reminder',
      relatedType: reminder.relatedType,
      relatedId: reminder.relatedId,
    });
    reminder.status = 'Delivered';
    reminder.deliveredAt = now;
    await reminder.save();
  }
}

function nextOccurrence(dateValue, frequency) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return null;
  if (frequency === 'Daily') date.setDate(date.getDate() + 1);
  else if (frequency === 'Weekly') date.setDate(date.getDate() + 7);
  else if (['Monthly', 'Quarterly', 'Half-yearly'].includes(frequency)) {
    const months = frequency === 'Monthly' ? 1 : frequency === 'Quarterly' ? 3 : 6;
    const originalDay = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + months);
    date.setDate(Math.min(originalDay, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
  } else if (frequency === 'Yearly') {
    const originalDay = date.getDate();
    const originalMonth = date.getMonth();
    date.setFullYear(date.getFullYear() + 1);
    if (date.getMonth() !== originalMonth) date.setDate(0);
    else date.setDate(originalDay);
  }
  else return null;
  return date;
}

export async function createNextOccurrence(type, record) {
  const frequency = type === 'responsibilities'
    ? record.recurrence?.type
    : type === 'bills'
      ? record.frequency
      : type === 'important_dates'
        ? record.repeat
      : record.recurrence?.type;
  const dueDate = type === 'transactions' ? record.date : type === 'important_dates' ? record.date : type === 'bills' ? record.dueDate : record.dueDate;
  const nextDate = nextOccurrence(dueDate, frequency);
  if (!nextDate) return;

  const groupId = record.recurrenceGroupId || String(record._id);
  const occurrenceKey = nextDate.toISOString().slice(0, 10);
  const Model = models[type];
  const existing = await Model.findOne({ userId: record.userId, recurrenceGroupId: groupId, occurrenceKey });
  if (existing) return;

  const data = record.toObject();
  delete data._id;
  delete data.createdAt;
  delete data.updatedAt;
  delete data.__v;
  data.recurrenceGroupId = groupId;
  data.occurrenceKey = occurrenceKey;
  if (type !== 'important_dates') {
    data.status = type === 'bills' ? 'Upcoming' : type === 'transactions' ? 'Expected' : 'Pending';
  }
  if (type === 'bills') {
    data.dueDate = nextDate;
    data.paidAt = undefined;
  } else if (type === 'transactions') {
    data.date = nextDate;
  } else {
    data.dueDate = nextDate;
    if (type === 'responsibilities') data.originalDueDate = nextDate;
  }
  if (type === 'important_dates') data.date = nextDate;
  const nextRecord = await Model.create(data);
  const reminderDate = type === 'transactions' ? nextDate : type === 'bills' ? nextDate : nextDate;
  await scheduleReminder(record.profile, type, nextRecord, record.title || record.party || 'Planner reminder', reminderDate, record.reminder);
}

export async function generateRecurringImportantDates() {
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const records = await models.important_dates.find({ userId: { $exists: true }, repeat: 'Yearly', date: { $lte: today } }).limit(200);
  for (const record of records) await createNextOccurrence('important_dates', record);
}
