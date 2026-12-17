import mongoose from 'mongoose';

const { Schema } = mongoose;
const options = { timestamps: true, minimize: false };
const profileRef = { type: Schema.Types.ObjectId, ref: 'Profile', required: true, index: true };
const userOwner = { type: Schema.Types.ObjectId, ref: 'User', index: true };
const dateField = { type: Date };

function validMoney(value, mustBePositive = false) {
  if (!value) return !mustBePositive;
  const text = value.toString();
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return false;
  const [whole, fraction = ''] = text.split('.');
  const minorUnits = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  return mustBePositive ? minorUnits > 0n : minorUnits >= 0n;
}

const moneyField = {
  type: Schema.Types.Decimal128,
  default: '0.00',
  validate: {
    validator: (value) => validMoney(value),
    message: 'Amounts must use no more than two decimal places.',
  },
};

const recurrence = {
  type: { type: String, enum: ['Never', 'Daily', 'Weekly', 'Monthly', 'Quarterly', 'Half-yearly', 'Yearly', 'Custom'], default: 'Never' },
  interval: { type: Number, min: 1, default: 1 },
  endDate: Date,
};

function register(name, schema, collection) {
  return mongoose.models[name] || mongoose.model(name, schema, collection);
}

const profileSchema = new Schema({
  userId: userOwner,
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254 },
  mobile: { type: String, trim: true, maxlength: 40 },
  photoData: { type: String, default: '', maxlength: 7000000 },
  timezone: { type: String, default: 'Asia/Kolkata' },
  selectedProfile: { type: String, enum: ['Student', 'Homemaker', 'Working Professional', 'All-in-One'], default: 'All-in-One' },
  isDefault: { type: Boolean, default: false, index: true },
}, options);

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  fullName: { type: String, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  mobileNumber: { type: String, trim: true, maxlength: 40, default: '' },
  profilePhoto: { type: String, default: '', maxlength: 7000000 },
  timezone: { type: String, default: 'Asia/Kolkata', maxlength: 100 },
  passwordHash: { type: String, required: true },
  sessionVersion: { type: Number, default: 0 },
}, options);
userSchema.index({ email: 1 }, { unique: true });

const categorySchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  name: { type: String, required: true, trim: true, maxlength: 100 },
  color: { type: String, default: '#3157d5' },
  context: { type: String, default: 'Personal' },
}, options);
categorySchema.index({ profile: 1, name: 1 }, { unique: true });

const responsibilitySchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  category: { type: Schema.Types.ObjectId, ref: 'Category' },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, default: '', maxlength: 5000 },
  context: { type: String, default: 'Personal', trim: true },
  type: { type: String, default: 'Task', trim: true },
  owner: { type: String, default: 'Me', trim: true },
  dueDate: dateField,
  dueTime: { type: String, default: '' },
  originalDueDate: dateField,
  priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  status: { type: String, enum: ['Pending', 'In Progress', 'Completed', 'On Hold', 'Cancelled'], default: 'Pending', index: true },
  recurrence,
  reminder: { type: String, default: 'At due time' },
  reminderAt: Date,
  attachmentName: { type: String, default: '' },
  recurrenceGroupId: { type: String, index: true },
  occurrenceKey: { type: String },
}, options);
responsibilitySchema.index({ profile: 1, dueDate: 1 });
responsibilitySchema.index({ recurrenceGroupId: 1, occurrenceKey: 1 }, { unique: true, sparse: true });

const billSchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  category: { type: Schema.Types.ObjectId, ref: 'Category' },
  categoryName: { type: String, required: true, trim: true, maxlength: 100 },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  amount: moneyField,
  currency: { type: String, enum: ['INR', 'USD'], default: 'INR' },
  dueDate: { type: Date, required: true, index: true },
  context: { type: String, default: 'Personal' },
  frequency: { type: String, enum: ['One-time', 'Monthly', 'Quarterly', 'Half-yearly', 'Yearly', 'Custom'], default: 'One-time' },
  status: { type: String, enum: ['Upcoming', 'Due', 'Paid', 'Overdue'], default: 'Upcoming', index: true },
  notes: { type: String, default: '', maxlength: 5000 },
  paidAt: Date,
  reminder: { type: String, default: '' },
  reminderAt: Date,
  recurrenceGroupId: { type: String, index: true },
  occurrenceKey: { type: String },
}, options);
billSchema.index({ recurrenceGroupId: 1, occurrenceKey: 1 }, { unique: true, sparse: true });

const companySchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  name: { type: String, required: true, trim: true, maxlength: 160 },
  legalName: { type: String, trim: true, maxlength: 200 },
  notes: { type: String, default: '', maxlength: 2000 },
}, options);
companySchema.index({ profile: 1, name: 1 }, { unique: true });

const businessSchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  company: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  notes: { type: String, default: '', maxlength: 2000 },
}, options);
businessSchema.index({ profile: 1, company: 1, name: 1 }, { unique: true });

const bankAccountSchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  company: { type: Schema.Types.ObjectId, ref: 'Company' },
  business: { type: Schema.Types.ObjectId, ref: 'Business' },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  institution: { type: String, trim: true, maxlength: 160 },
  accountType: { type: String, default: 'Business' },
  last4: { type: String, match: /^\d{4}$/ },
  currency: { type: String, enum: ['INR', 'USD'], default: 'INR' },
  notes: { type: String, default: '', maxlength: 2000 },
}, options);

const transactionSchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  direction: { type: String, enum: ['Inbound', 'Outbound'], required: true, index: true },
  companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
  businessId: { type: Schema.Types.ObjectId, ref: 'Business' },
  bankAccountId: { type: Schema.Types.ObjectId, ref: 'BankAccount' },
  company: { type: String, required: true, trim: true, maxlength: 160 },
  business: { type: String, required: true, trim: true, maxlength: 160 },
  party: { type: String, required: true, trim: true, maxlength: 200 },
  purpose: { type: String, default: '', maxlength: 500 },
  amount: {
    type: Schema.Types.Decimal128,
    required: true,
    validate: {
      validator: (value) => validMoney(value, true),
      message: 'Amounts must use no more than two decimal places.',
    },
  },
  currency: { type: String, enum: ['INR', 'USD'], default: 'INR' },
  account: { type: String, required: true, trim: true, maxlength: 160 },
  date: { type: Date, required: true, index: true },
  status: { type: String, default: 'Expected', trim: true },
  reminder: { type: String, default: '' },
  recurrence,
  notes: { type: String, default: '', maxlength: 5000 },
  reminderAt: Date,
  recurrenceGroupId: { type: String, index: true },
  occurrenceKey: { type: String },
}, options);
transactionSchema.index({ recurrenceGroupId: 1, occurrenceKey: 1 }, { unique: true, sparse: true });

const importantDateSchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  title: { type: String, required: true, trim: true, maxlength: 200 },
  date: { type: Date, required: true, index: true },
  context: { type: String, default: 'Personal' },
  repeat: { type: String, enum: ['Never', 'Yearly', 'Custom'], default: 'Never' },
  reminder: { type: String, default: '' },
  reminderAt: Date,
}, options);

const listSchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  title: { type: String, required: true, trim: true, maxlength: 200 },
  context: { type: String, default: 'Personal' },
  items: [{
    title: { type: String, required: true, trim: true, maxlength: 300 },
    completed: { type: Boolean, default: false },
    completedAt: Date,
  }],
}, options);

const reminderSchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  title: { type: String, required: true, trim: true },
  message: { type: String, default: '' },
  relatedType: { type: String, enum: ['responsibilities', 'bills', 'transactions', 'important_dates'], required: true },
  relatedId: { type: Schema.Types.ObjectId, required: true },
  scheduledFor: { type: Date, required: true, index: true },
  status: { type: String, enum: ['Scheduled', 'Delivered', 'Cancelled'], default: 'Scheduled', index: true },
  deliveredAt: Date,
}, options);

const notificationSchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  title: { type: String, required: true, trim: true },
  message: { type: String, default: '' },
  type: { type: String, default: 'Reminder' },
  relatedType: { type: String, default: '' },
  relatedId: Schema.Types.ObjectId,
  read: { type: Boolean, default: false, index: true },
  deliveredAt: { type: Date, default: Date.now },
}, options);

const activityHistorySchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  entityType: { type: String, required: true, index: true },
  entityId: { type: Schema.Types.ObjectId, required: true, index: true },
  action: { type: String, required: true },
  description: { type: String, default: '' },
  changes: { type: Schema.Types.Mixed, default: {} },
  occurredAt: { type: Date, default: Date.now, index: true },
}, options);

const weeklyReviewSchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  weekStarting: { type: Date, required: true },
  completed: { type: String, default: '', maxlength: 5000 },
  pending: { type: String, default: '', maxlength: 5000 },
  rescheduling: { type: String, default: '', maxlength: 5000 },
  cancelled: { type: String, default: '', maxlength: 5000 },
}, options);
weeklyReviewSchema.index({ profile: 1, weekStarting: 1 }, { unique: true });

const familyGroupSchema = new Schema({
  userId: userOwner,
  profile: profileRef,
  name: { type: String, required: true, trim: true, maxlength: 160 },
  members: [{
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    permission: { type: String, enum: ['View', 'Edit'], default: 'View' },
  }],
  sharedResponsibilityIds: [{ type: Schema.Types.ObjectId, ref: 'Responsibility' }],
}, options);

const settingsSchema = new Schema({
  userId: { ...userOwner, unique: true, sparse: true },
  profile: { type: Schema.Types.ObjectId, ref: 'Profile', required: true, unique: true },
  language: { type: String, default: 'English' },
  weekStartsOn: { type: String, enum: ['Sunday', 'Monday'], default: 'Sunday' },
  timeFormat: { type: String, enum: ['12-hour', '24-hour'], default: '12-hour' },
  theme: { type: String, default: 'System default' },
  defaultContext: { type: String, default: 'All contexts' },
  defaultTaskReminder: { type: String, default: 'At due time' },
  defaultBillReminder: { type: String, default: '2 days before' },
  quietHoursStart: { type: String, default: '22:00' },
  quietHoursEnd: { type: String, default: '07:00' },
  pushEnabled: { type: Boolean, default: true },
  localRemindersEnabled: { type: Boolean, default: true },
  soundEnabled: { type: Boolean, default: false },
}, options);

const supportRequestSchema = new Schema({
  userId: userOwner,
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  subject: { type: String, required: true, trim: true, maxlength: 200 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  status: { type: String, enum: ['New', 'In Progress', 'Resolved'], default: 'New' },
}, options);

export const models = {
  users: register('User', userSchema, 'users'),
  profiles: register('Profile', profileSchema, 'profiles'),
  responsibilities: register('Responsibility', responsibilitySchema, 'responsibilities'),
  categories: register('Category', categorySchema, 'categories'),
  bills: register('Bill', billSchema, 'bills'),
  companies: register('Company', companySchema, 'companies'),
  businesses: register('Business', businessSchema, 'businesses'),
  bank_accounts: register('BankAccount', bankAccountSchema, 'bank_accounts'),
  transactions: register('Transaction', transactionSchema, 'transactions'),
  important_dates: register('ImportantDate', importantDateSchema, 'important_dates'),
  lists: register('PlannerList', listSchema, 'lists'),
  reminders: register('Reminder', reminderSchema, 'reminders'),
  notifications: register('Notification', notificationSchema, 'notifications'),
  activity_history: register('ActivityHistory', activityHistorySchema, 'activity_history'),
  weekly_reviews: register('WeeklyReview', weeklyReviewSchema, 'weekly_reviews'),
  family_groups: register('FamilyGroup', familyGroupSchema, 'family_groups'),
  settings: register('Settings', settingsSchema, 'settings'),
  support_requests: register('SupportRequest', supportRequestSchema, 'support_requests'),
};

export const entityTypes = {
  responsibilities: 'Responsibility',
  bills: 'Bill',
  transactions: 'Transaction',
  important_dates: 'ImportantDate',
  lists: 'PlannerList',
  companies: 'Company',
  businesses: 'Business',
  bank_accounts: 'BankAccount',
  categories: 'Category',
  family_groups: 'FamilyGroup',
  weekly_reviews: 'WeeklyReview',
  settings: 'Settings',
  reminders: 'Reminder',
  notifications: 'Notification',
  activity_history: 'ActivityHistory',
};
