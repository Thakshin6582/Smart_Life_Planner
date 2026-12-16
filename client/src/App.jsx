import React, { useEffect, useRef, useState } from 'react';
import Login from './Login.jsx';
import { api } from './services/api.js';
import wireframe from './wireframe.html?raw';

const source = new DOMParser().parseFromString(wireframe, 'text/html');
const wireframeStyles = source.querySelector('style').textContent;
const template = new DOMParser().parseFromString(source.body.innerHTML, 'text/html');
template.querySelectorAll('script').forEach((script) => script.remove());
template.querySelectorAll('[onclick]').forEach((element) => {
  element.dataset.prototypeClick = element.getAttribute('onclick');
  element.removeAttribute('onclick');
});
const appMarkup = template.body.innerHTML;

const entryTypes = ['tasks', 'bills', 'dates', 'lists', 'transactions'];
const pageTitles = {
  profiles: 'Life Profile',
  home: 'My Day',
  add: 'Add Responsibility',
  tasks: 'My Responsibilities',
  bills: 'Bills & Renewals',
  money: 'Money In & Money Out',
  calendar: 'Calendar',
  dates: 'Important Dates',
  lists: 'My Lists',
  progress: 'My Progress',
  notifications: 'Notifications',
  recovery: 'Overdue Recovery',
  family: 'Family Sharing',
  settings: 'Profile & Settings',
  spec: 'Functional Coverage',
};

const profiles = {
  Student: {
    categories: ['Classes & timetable', 'Assignments', 'Exams & assessments', 'Study sessions', 'Projects', 'College / school fees', 'Books & learning materials', 'Applications & deadlines', 'Personal & family'],
    templates: ['Daily class timetable', 'Assignment tracker', 'Exam preparation plan', 'Weekly study goals', 'Fee payment reminders', 'Project submission checklist'],
    hint: 'Student view: prioritising classes, assignments, exams and study commitments.',
  },
  Homemaker: {
    categories: ['Daily household routines', 'Grocery & shopping', 'Electricity / water / gas bills', 'Rent & household payments', 'Family calendar', "Children's school activities", 'Appointments & health visits', 'Home maintenance', 'Important family dates'],
    templates: ['Daily home routine', 'Weekly grocery checklist', 'Monthly household bills', 'School calendar', 'Family birthday reminders', 'Home maintenance schedule'],
    hint: 'Homemaker view: prioritising household routines, family coordination and home payments.',
  },
  'Working Professional': {
    categories: ['Work tasks & deadlines', 'Meetings & calendar', 'Follow-ups & calls', 'Project / delivery milestones', 'Learning & career goals', 'Salary / personal finance reminders', 'Insurance & loan payments', 'Domain / software renewals', 'Personal & family'],
    templates: ['Daily work planner', 'Meeting follow-up list', 'Weekly priorities', 'Monthly bill tracker', 'Insurance renewal reminders', 'Professional development plan'],
    hint: 'Working Professional view: prioritising work commitments, meetings, follow-ups and personal administration.',
  },
  'All-in-One': {
    categories: ['Home', 'Study', 'Work', 'Personal', 'Family', 'Bills & renewals', 'Important dates', 'Lists & routines'],
    templates: ['Daily responsibilities', 'Monthly bills', 'Important dates', 'Weekly life review', 'Shopping lists', 'Recurring routines'],
    hint: 'Showing responsibilities across all selected life areas.',
  },
};

function emptyEntries() {
  return { tasks: [], bills: [], dates: [], lists: [], transactions: [] };
}

async function loadBillsFiltered() {
  const status = document.querySelector('#bills .tabs .tab.active')?.textContent.trim();
  const params = new URLSearchParams();
  if (status && status !== 'All') params.set('status', status === 'Due' ? 'Due' : status);
  const records = await api.list('bills', `?${params}`);
  const container = document.getElementById('billRows');
  if (!container) return;
  container.replaceChildren();
  records.forEach((record) => renderBill(fromApi('bills', record), false));
  if (!records.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 6;
    cell.textContent = `No ${status === 'All' ? '' : `${status.toLowerCase()} `}bills.`;
    row.append(cell);
    container.append(row);
  }
}

function dateOnly(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function localDateString(value) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

function moneyNumber(value) {
  if (value && typeof value === 'object' && '$numberDecimal' in value) return Number(value.$numberDecimal);
  return Number(value) || 0;
}

function fromApi(resource, record) {
  const common = { ...record, id: record._id };
  if (resource === 'responsibilities') {
    return { ...common, date: dateOnly(record.dueDate), time: record.dueTime, repeat: record.recurrence?.type || 'Never', notes: record.description || '' };
  }
  if (resource === 'bills') {
    return { ...common, category: record.categoryName, amount: moneyNumber(record.amount), date: dateOnly(record.dueDate) };
  }
  if (resource === 'important_dates') {
    return { ...common, date: dateOnly(record.date) };
  }
  if (resource === 'transactions') {
    return { ...common, amount: moneyNumber(record.amount), date: dateOnly(record.date), recurrence: record.recurrence?.type || 'One-time' };
  }
  return common;
}

function toApi(resource, entry) {
  const common = { ...entry };
  delete common.id;
  delete common._id;
  delete common.isOverdue;
  if (resource === 'tasks') {
    return {
      title: entry.title,
      context: entry.context,
      dueDate: entry.date || null,
      dueTime: entry.time || '',
      type: entry.type || 'Task',
      priority: entry.priority || 'Medium',
      status: entry.status || 'Pending',
      recurrence: { type: entry.repeat || 'Never' },
      reminder: entry.reminder || '',
      description: entry.notes || '',
      attachmentName: entry.attachmentName || '',
    };
  }
  if (resource === 'bills') {
    return {
      title: entry.title,
      categoryName: entry.category,
      amount: entry.amount || 0,
      currency: entry.currency || 'INR',
      dueDate: entry.date,
      context: entry.context,
      frequency: entry.frequency || 'One-time',
      status: ['Overdue', 'Due'].includes(entry.status) ? 'Upcoming' : entry.status || 'Upcoming',
      notes: entry.notes || '',
      reminder: entry.reminder || '',
    };
  }
  if (resource === 'dates') {
    return { title: entry.title, date: entry.date, context: entry.context, repeat: entry.repeat, reminder: entry.reminder };
  }
  if (resource === 'lists') return { title: entry.title, context: entry.context, items: entry.items };
  if (resource === 'transactions') {
    return {
      direction: entry.direction,
      company: entry.company,
      business: entry.business,
      party: entry.party,
      purpose: entry.purpose || '',
      amount: entry.amount,
      currency: entry.currency || 'INR',
      account: entry.account,
      date: entry.date,
      status: entry.status,
      reminder: entry.reminder || '',
      recurrence: { type: entry.recurrence === 'One-time' ? 'Never' : entry.recurrence || 'Never' },
      notes: entry.notes || '',
    };
  }
  return common;
}

function todayString() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

function formatDate(value) {
  if (!value) return 'No date';
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatMoney(value, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatMoneyTotals(entries) {
  const grouped = entries.reduce((totals, entry) => {
    const currency = entry.currency || 'INR';
    totals[currency] = (totals[currency] || 0) + Math.round((Number(entry.amount) || 0) * 100);
    return totals;
  }, {});
  return Object.entries(grouped)
    .map(([currency, minorUnits]) => formatMoney(minorUnits / 100, currency))
    .join(' · ') || formatMoney(0);
}

function statusClass(status) {
  if (status === 'Paid' || status === 'Received' || status === 'Completed') return 'pill green';
  if (status === 'Overdue') return 'pill red';
  return 'pill amber';
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = String(value ?? '');
}

function actionButton(label, action, resource, id) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn small';
  button.textContent = label;
  button.dataset.entityAction = action;
  button.dataset.resource = resource;
  button.dataset.entryId = id;
  return button;
}

function App() {
  const [loggedIn, setLoggedIn] = useState(sessionStorage.getItem('smart-life-planner.demo-session') === 'account-v2');
  const [activePage, setActivePage] = useState('home');
  const [feedback, setFeedback] = useState('');
  const moneyFilter = useRef('All');
  const initialized = useRef(false);
  const entriesRef = useRef(emptyEntries());
  const profilePhotoRef = useRef('');
  const savedProfilePhotoRef = useRef('');
  const photoActionRef = useRef('');
  const calendarMonth = useRef(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const calendarSelection = useRef(new Date());
  const calendarView = useRef('Month');
  const calendarRecords = useRef([]);

  useEffect(() => {
    if (!loggedIn || initialized.current) return;
    initialized.current = true;
    loadPlanner();
  }, [loggedIn]);

  useEffect(() => {
    if (!loggedIn) return undefined;
    const timer = window.setInterval(async () => {
      try {
        const [notifications, dashboard] = await Promise.all([api.list('notifications'), api.dashboard()]);
        renderNotifications(notifications);
        setText('notificationCount', dashboard.counts.notifications);
      } catch (error) {
        console.error('Unable to refresh planner notifications.', error);
      }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [loggedIn]);

  function notify(message) {
    setFeedback(message);
    window.setTimeout(() => setFeedback(''), 3500);
  }

  async function loadPlanner() {
    try {
      ensureManagementPanel();
      const [tasks, bills, dates, lists, transactions, profile, calendarItems, settings, companies, businesses, accounts, notifications, dashboard, reviews, families, financeSummary] = await Promise.all([
        api.list('responsibilities'),
        api.list('bills'),
        api.list('important_dates'),
        api.list('lists'),
        api.list('transactions'),
        api.profile(),
        api.calendar(),
        api.list('settings'),
        api.list('companies'),
        api.list('businesses'),
        api.list('bank_accounts'),
        api.list('notifications'),
        api.dashboard(),
        api.list('weekly_reviews'),
        api.list('family_groups'),
        api.financeSummary(),
      ]);
      const entries = {
        tasks: tasks.map((item) => fromApi('responsibilities', item)),
        bills: bills.map((item) => fromApi('bills', item)),
        dates: dates.map((item) => fromApi('important_dates', item)),
        lists: lists.map((item) => fromApi('lists', item)),
        transactions: transactions.map((item) => fromApi('transactions', item)),
      };
      entriesRef.current = entries;
      renderSavedEntries(entries);
      renderCalendarRecords(calendarItems);
      renderUpcomingRecords();
      renderManagementRecords({ companies, businesses, accounts });
      renderFinancialSummary(financeSummary);
      renderNotifications(notifications);
      applyProfile(profile);
      applySettings(settings[0]);
      renderWeeklyProgress(entries.tasks, reviews);
      renderFamilyGroups(families);
      setText('notificationCount', dashboard.counts.notifications);
    } catch (error) {
      console.error('Unable to load planner data from the API.', error);
      notify(`Unable to connect to the planner API: ${error.message}`);
    }
  }

  function ensureManagementPanel() {
    const greeting = document.querySelector('#home .page-head h1');
    if (greeting) greeting.id = 'dashboardGreeting';
    const topActions = document.querySelector('.top-actions');
    if (topActions && !document.getElementById('profileIdentity')) {
      const identity = document.createElement('button');
      identity.type = 'button';
      identity.className = 'profile-identity';
      identity.id = 'profileIdentity';
      identity.dataset.action = 'open-profile';
      identity.setAttribute('aria-label', 'Open profile settings');
      const avatar = document.createElement('span');
      avatar.className = 'profile-avatar';
      avatar.id = 'profileAvatar';
      const name = document.createElement('span');
      name.className = 'profile-identity-name';
      name.id = 'profileIdentityName';
      name.textContent = 'My profile';
      identity.append(avatar, name);
      topActions.prepend(identity);
    }
    const taskSearch = document.querySelector('#tasks input.search');
    if (taskSearch) taskSearch.id = 'responsibilitySearch';
    const taskSelects = document.querySelectorAll('#tasks .row select');
    if (taskSelects[0]) taskSelects[0].id = 'responsibilityContext';
    if (taskSelects[1]) taskSelects[1].id = 'responsibilityType';
    if (taskSelects[2]) taskSelects[2].id = 'responsibilitySort';
    document.querySelectorAll('#calendar .row button').forEach((button, index) => {
      button.dataset.calendarStep = index === 0 ? '-1' : index === 1 ? '0' : '1';
    });
    document.querySelectorAll('#calendar .grid.two .checkline input').forEach((input, index) => {
      input.dataset.calendarFilter = ['Task', 'Bill', 'Event', 'Important date', 'context'][index];
    });
    const settingPage = document.getElementById('settings');
    const profileCard = settingPage?.querySelector('.grid.two .card:first-child');
    if (profileCard) {
      const inputs = profileCard.querySelectorAll('input');
      if (inputs[0]) inputs[0].id = 'settingName';
      if (inputs[1]) inputs[1].id = 'settingEmail';
      if (inputs[2]) inputs[2].id = 'settingMobile';
      if (inputs[3]) {
        inputs[3].id = 'settingPhoto';
        inputs[3].accept = 'image/*';
        if (inputs[3].dataset.photoChangeBound !== 'true') {
          inputs[3].dataset.photoChangeBound = 'true';
          inputs[3].addEventListener('change', () => selectProfilePhoto(inputs[3]));
        }
        let preview = document.getElementById('profilePhotoPreview')?.closest('.profile-photo-preview-row');
        if (!preview) {
          const preview = document.createElement('div');
          preview.className = 'profile-photo-preview-row';
          const avatar = document.createElement('span');
          avatar.className = 'profile-avatar profile-avatar-large';
          avatar.id = 'profilePhotoPreview';
          const remove = document.createElement('button');
          remove.className = 'btn small';
          remove.type = 'button';
          remove.textContent = 'Remove photo';
          const status = document.createElement('span');
          status.className = 'tiny';
          status.id = 'profilePhotoStatus';
          status.setAttribute('role', 'status');
          status.setAttribute('aria-live', 'polite');
          preview.append(avatar, remove, status);
          inputs[3].closest('.field')?.append(preview);
        }
        preview = document.getElementById('profilePhotoPreview')?.closest('.profile-photo-preview-row');
        const removeButton = preview?.querySelector('button');
        if (removeButton) {
          removeButton.removeAttribute('data-action');
          if (removeButton.dataset.photoRemoveBound !== 'true') {
            removeButton.dataset.photoRemoveBound = 'true';
            removeButton.addEventListener('click', () => removeProfilePhoto(removeButton));
          }
        }
      }
      const timezone = profileCard.querySelector('select');
      if (timezone) timezone.id = 'settingTimezone';
      const save = profileCard.querySelector('button');
      if (save) save.dataset.action = 'save-profile';
    }
    const preferenceCard = settingPage?.querySelectorAll('.grid.two .card')[1];
    if (preferenceCard) {
      preferenceCard.querySelectorAll('select').forEach((input, index) => {
        input.id = ['settingLanguage', 'settingWeekStart', 'settingTimeFormat', 'settingTheme', 'settingContext'][index];
      });
      if (!preferenceCard.querySelector('[data-action="save-settings"]')) {
        const save = document.createElement('button');
        save.className = 'btn primary';
        save.type = 'button';
        save.dataset.action = 'save-settings';
        save.textContent = 'Save preferences';
        preferenceCard.append(save);
      }
    }
    const notificationCard = document.querySelector('#notifications .card:last-child');
    if (notificationCard) {
      notificationCard.querySelectorAll('select').forEach((input, index) => {
        input.id = index === 0 ? 'reminderTaskDefault' : 'reminderBillDefault';
      });
      notificationCard.querySelectorAll('input[type="time"]').forEach((input, index) => {
        input.id = index === 0 ? 'quietHoursStart' : 'quietHoursEnd';
      });
      notificationCard.querySelectorAll('input[type="checkbox"]').forEach((input, index) => {
        input.id = ['pushEnabled', 'localRemindersEnabled', 'soundEnabled'][index];
      });
      const save = notificationCard.querySelector('button');
      if (save) save.dataset.action = 'save-reminder-settings';
    }
    const reviewButton = [...document.querySelectorAll('#progress button')].find((button) => button.textContent.trim() === 'Save weekly review');
    if (reviewButton) reviewButton.dataset.action = 'save-weekly-review';
    document.querySelectorAll('#progress .card textarea').forEach((input, index) => {
      input.id = ['reviewCompleted', 'reviewPending', 'reviewRescheduling', 'reviewCancelled'][index];
    });
    const familyButton = [...document.querySelectorAll('#family button')].find((button) => button.textContent.includes('Create family group'));
    if (familyButton) familyButton.dataset.action = 'create-family-group';
    const markRead = [...document.querySelectorAll('#notifications button')].find((button) => button.textContent.trim() === 'Mark all read');
    if (markRead) markRead.dataset.action = 'mark-notifications-read';
    const logout = [...document.querySelectorAll('#settings button')].find((button) => button.textContent.trim() === 'Log out');
    if (logout) logout.dataset.action = 'logout';
    const securityActions = new Map([
      ['Change password', 'demo-password-info'],
      ['Manage shared permissions', 'go-family'],
      ['Export my data', 'export-data'],
      ['Delete account', 'demo-delete-info'],
    ]);
    document.querySelectorAll('#settings button').forEach((button) => {
      const action = securityActions.get(button.textContent.trim());
      if (action) button.dataset.action = action;
    });

    if (document.getElementById('businessManagement')) return;
    const form = document.getElementById('moneyEntryForm');
    if (!form) return;
    form.insertAdjacentHTML('beforebegin', `
      <h2 class="section-title">Company, business and bank-account management</h2>
      <div id="businessManagement" class="grid three">
        <div class="card"><h2>Companies</h2><form id="companyForm"><div class="field"><label>Company name *</label><input id="companyName" required maxlength="160"></div><div class="field"><label>Legal name</label><input id="companyLegalName" maxlength="200"></div><button class="btn primary" type="submit">Save company</button></form><div id="companyRows" class="stack" style="margin-top:12px"></div></div>
        <div class="card"><h2>Businesses</h2><form id="businessForm"><div class="field"><label>Company *</label><select id="businessCompany" required></select></div><div class="field"><label>Business / brand *</label><input id="businessName" required maxlength="160"></div><button class="btn primary" type="submit">Save business</button></form><div id="businessRows" class="stack" style="margin-top:12px"></div></div>
        <div class="card"><h2>Bank accounts</h2><form id="accountForm"><div class="field"><label>Account name *</label><input id="accountName" required maxlength="160"></div><div class="field"><label>Institution</label><input id="accountInstitution" maxlength="160"></div><div class="field"><label>Company</label><select id="accountCompany"><option value="">Not linked</option></select></div><div class="field"><label>Business</label><select id="accountBusiness"><option value="">Not linked</option></select></div><div class="field"><label>Last four digits (optional)</label><input id="accountLast4" inputmode="numeric" pattern="[0-9]{4}" maxlength="4"></div><button class="btn primary" type="submit">Save bank account</button></form><div id="accountRows" class="stack" style="margin-top:12px"></div></div>
      </div>`);
    form.insertAdjacentHTML('beforebegin', '<div class="card" style="margin-top:16px"><h2>Financial summaries</h2><div class="grid two"><div><h3>Company-wise</h3><div id="companyFinancialSummary" class="stack"></div></div><div><h3>Bank-account-wise</h3><div id="accountFinancialSummary" class="stack"></div></div></div></div>');
  }

  function renderFinancialSummary(summary) {
    const renderRows = (id, rows, label) => {
      const container = document.getElementById(id);
      if (!container) return;
      container.replaceChildren();
      if (!rows.length) {
        container.textContent = 'Transactions will be summarized here.';
        return;
      }
      rows.forEach((item) => {
        const row = document.createElement('div');
        row.className = 'task';
        row.textContent = `${label(item)} · In ${formatMoney(moneyNumber(item.inbound), item.currency)} · Out ${formatMoney(moneyNumber(item.outbound), item.currency)}`;
        container.append(row);
      });
    };
    renderRows('companyFinancialSummary', summary.byCompany || [], (item) => item.name);
    renderRows('accountFinancialSummary', summary.byBankAccount || [], (item) => item.name);
  }

  function renderManagementRecords({ companies, businesses, accounts }) {
    const companySelect = document.getElementById('businessCompany');
    if (companySelect) {
      companySelect.replaceChildren();
      companies.forEach((company) => {
        const option = document.createElement('option');
        option.value = company._id;
        option.textContent = company.name;
        companySelect.append(option);
      });
    }
    for (const selectId of ['accountCompany']) {
      const select = document.getElementById(selectId);
      if (!select) continue;
      const selectedValue = select.value;
      select.replaceChildren(new Option('Not linked', ''));
      companies.forEach((company) => select.add(new Option(company.name, company._id)));
      select.value = selectedValue;
    }
    const businessSelect = document.getElementById('accountBusiness');
    if (businessSelect) {
      const selectedValue = businessSelect.value;
      const companyId = document.getElementById('accountCompany')?.value;
      businessSelect.replaceChildren(new Option('Not linked', ''));
      businesses.filter((business) => !companyId || String(business.company?._id || business.company) === companyId)
        .forEach((business) => {
          const option = new Option(business.name, business._id);
          option.dataset.companyId = String(business.company?._id || business.company);
          businessSelect.add(option);
        });
      businessSelect.value = selectedValue;
    }
    const renderRows = (targetId, records, resource, labelFor) => {
      const target = document.getElementById(targetId);
      if (!target) return;
      target.replaceChildren();
      records.forEach((record) => {
        const row = document.createElement('div');
        row.className = 'task';
        const label = document.createElement('span');
        label.textContent = labelFor(record);
        const actions = document.createElement('div');
        actions.className = 'task-right';
        actions.append(actionButton('Edit', 'edit', resource, record._id), actionButton('Delete', 'delete', resource, record._id));
        row.append(label, actions);
        target.append(row);
      });
    };
    renderRows('companyRows', companies, 'companies', (item) => item.name);
    renderRows('businessRows', businesses, 'businesses', (item) => `${item.name}${item.company?.name ? ` · ${item.company.name}` : ''}`);
    renderRows('accountRows', accounts, 'bank_accounts', (item) => `${item.name}${item.institution ? ` · ${item.institution}` : ''}${item.last4 ? ` · •••• ${item.last4}` : ''}`);
  }

  function renderNotifications(notifications) {
    const container = document.getElementById('notificationRows');
    if (!container) return;
    container.replaceChildren();
    if (!notifications.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = 'No notifications yet. Reminders will appear here when you add dated responsibilities.';
      container.append(empty);
      return;
    }
    notifications.forEach((notification) => {
      const item = document.createElement('div');
      item.className = 'task';
      const detail = document.createElement('div');
      const title = document.createElement('b');
      title.textContent = notification.title;
      const message = document.createElement('div');
      message.className = 'task-meta';
      message.textContent = notification.message || notification.type;
      detail.append(title, message);
      if (!notification.read) {
        const unread = document.createElement('span');
        unread.className = 'pill amber';
        unread.textContent = 'New';
        item.append(detail, unread);
      } else item.append(detail);
      container.append(item);
    });
  }

  function renderWeeklyProgress(tasks, reviews) {
    const container = document.getElementById('weeklyCompletion');
    if (!container) return;
    container.replaceChildren();
    const weeks = new Map();
    tasks.forEach((task) => {
      const created = new Date(task.createdAt || Date.now());
      const day = created.getDay();
      created.setDate(created.getDate() - ((day + 6) % 7));
      const key = dateOnly(created);
      if (!weeks.has(key)) weeks.set(key, { completed: 0, total: 0 });
      const week = weeks.get(key);
      week.total += 1;
      if (task.status === 'Completed') week.completed += 1;
    });
    const sortedWeeks = [...weeks.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-8);
    if (!sortedWeeks.length && !reviews.length) {
      container.classList.add('empty');
      container.textContent = 'Your completion history will appear here after you add responsibilities.';
      return;
    }
    container.classList.remove('empty');
    sortedWeeks.forEach(([week, counts]) => {
      const row = document.createElement('div');
      row.className = 'task';
      const label = document.createElement('span');
      label.textContent = `Week of ${formatDate(week)}`;
      const progress = document.createElement('progress');
      progress.max = counts.total;
      progress.value = counts.completed;
      progress.setAttribute('aria-label', `${counts.completed} of ${counts.total} completed`);
      const count = document.createElement('span');
      count.className = 'tiny';
      count.textContent = `${counts.completed}/${counts.total}`;
      row.append(label, progress, count);
      container.append(row);
    });
    reviews.slice(0, 4).forEach((review) => {
      const row = document.createElement('div');
      row.className = 'notice';
      row.textContent = `Weekly review · ${formatDate(dateOnly(review.weekStarting))}`;
      container.append(row);
    });
  }

  function renderFamilyGroups(families) {
    const groupCard = document.querySelector('#family .grid.two .card');
    if (!groupCard) return;
    let content = groupCard.querySelector('.empty, .family-content');
    if (!content) return;
    content.classList.add('family-content');
    content.replaceChildren();
    content.classList.remove('empty');
    if (!families.length) {
      content.classList.add('empty');
      content.append(document.createTextNode('No family group yet'));
      const create = document.createElement('button');
      create.className = 'btn primary';
      create.style.marginTop = '12px';
      create.dataset.action = 'create-family-group';
      create.textContent = 'Create family group';
      content.append(document.createElement('br'), create);
      return;
    }
    families.forEach((family) => {
      const title = document.createElement('h3');
      title.textContent = family.name;
      content.append(title);
      family.members.forEach((member, index) => {
        const row = document.createElement('div');
        row.className = 'task';
        const label = document.createElement('span');
        label.textContent = `${member.name}${member.email ? ` · ${member.email}` : ''} · ${member.permission}`;
        const changePermission = document.createElement('button');
        changePermission.className = 'btn small';
        changePermission.type = 'button';
        changePermission.dataset.action = 'change-family-permission';
        changePermission.dataset.entryId = family._id;
        changePermission.dataset.memberIndex = String(index);
        changePermission.textContent = 'Change permission';
        const removeMember = document.createElement('button');
        removeMember.className = 'btn small';
        removeMember.type = 'button';
        removeMember.dataset.action = 'remove-family-member';
        removeMember.dataset.entryId = family._id;
        removeMember.dataset.memberIndex = String(index);
        removeMember.textContent = 'Remove';
        row.append(label, changePermission, removeMember);
        content.append(row);
      });
      const addMember = document.createElement('button');
      addMember.className = 'btn small';
      addMember.dataset.action = 'add-family-member';
      addMember.dataset.entryId = family._id;
      addMember.textContent = 'Add member';
      const deleteGroup = actionButton('Delete group', 'delete', 'family_groups', family._id);
      content.append(addMember, deleteGroup);
    });
  }

  function renderCalendarRecords(records) {
    calendarRecords.current = records;
    const calendar = document.getElementById('calendarItems');
    calendar?.replaceChildren();
    calendar?.classList.remove('empty');
    const visibleRecords = filterCalendarRecords(records);
    visibleRecords.forEach((record) => {
      const date = dateOnly(record.date || record.dueDate);
      const kind = record.kind || 'Task';
      appendCalendarItem(record.title || record.party || 'Transaction', date, record.context || record.company || '', kind);
    });
    renderCalendarMonth(visibleRecords);
    if (calendar && !visibleRecords.length) {
      calendar.classList.add('empty');
      calendar.textContent = 'Nothing scheduled in this view. Add a responsibility, bill or important date to see it here.';
    }
  }

  function filterCalendarRecords(records) {
    const filters = [...document.querySelectorAll('#calendar [data-calendar-filter]')];
    if (!filters.length) return records;
    const enabled = new Set(filters.filter((input) => input.checked).map((input) => input.dataset.calendarFilter));
    if (enabled.has('context') && !enabled.has('Task') && !enabled.has('Bill') && !enabled.has('Event') && !enabled.has('Important date')) return records;
    return records.filter((record) => {
      const kind = record.kind || 'Task';
      return enabled.has(kind) || (kind === 'Task' && (record.type === 'Event' || record.type === 'Meeting') && enabled.has('Event'));
    });
  }

  function renderUpcomingRecords() {
    const container = document.getElementById('dashboardUpcoming');
    if (!container) return;
    container.replaceChildren();
    container.classList.remove('empty');
    const upcoming = [
      ...entriesRef.current.tasks.map((item) => ({ ...item, kind: 'Task', date: item.date })),
      ...entriesRef.current.bills.map((item) => ({ ...item, kind: 'Bill', date: item.date })),
      ...entriesRef.current.dates.map((item) => ({ ...item, kind: 'Important date', date: item.date })),
    ].filter((item) => item.date && item.date >= todayString() && (item.status !== 'Completed' && item.status !== 'Cancelled'))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 8);
    upcoming.forEach((item) => appendUpcomingItem(item.title, item.date, item.context, item.kind));
    if (!upcoming.length) {
      container.classList.add('empty');
      container.textContent = 'Your upcoming items will appear here.';
    }
  }

  function renderCalendarMonth(records) {
    const calendar = document.querySelector('#calendar .calendar');
    if (!calendar) return;
    const month = calendarMonth.current;
    const selection = calendarSelection.current;
    const selectedDay = new Date(selection.getFullYear(), selection.getMonth(), selection.getDate());
    const displayStart = calendarView.current === 'Month'
      ? new Date(month.getFullYear(), month.getMonth(), 1)
      : new Date(selectedDay);
    if (calendarView.current === 'Week') displayStart.setDate(displayStart.getDate() - displayStart.getDay());
    const year = displayStart.getFullYear();
    const monthIndex = displayStart.getMonth();
    const monthHeading = document.querySelector('#calendar .row h2');
    if (monthHeading) {
      monthHeading.textContent = calendarView.current === 'Month'
        ? month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
        : calendarView.current === 'Day'
          ? selectedDay.toLocaleDateString('en-IN', { dateStyle: 'full' })
          : `Week of ${displayStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;
    }
    calendar.replaceChildren();
    const weekdayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const displayedWeekdays = calendarView.current === 'Day'
      ? [weekdayNames[selectedDay.getDay()]]
      : weekdayNames;
    displayedWeekdays.forEach((name) => {
      const label = document.createElement('div');
      label.className = 'dayname';
      label.textContent = name;
      calendar.append(label);
    });
    const firstWeekday = calendarView.current === 'Month' ? new Date(year, monthIndex, 1).getDay() : 0;
    const daysThisMonth = calendarView.current === 'Month' ? new Date(year, monthIndex + 1, 0).getDate() : calendarView.current === 'Week' ? 7 : 1;
    const totalCells = calendarView.current === 'Month' ? Math.ceil((firstWeekday + daysThisMonth) / 7) * 7 : daysThisMonth;
    const marked = new Set(records.map((record) => dateOnly(record.date || record.dueDate)));
    const today = todayString();
    for (let index = 0; index < totalCells; index += 1) {
      const date = calendarView.current === 'Month'
        ? new Date(year, monthIndex, index - firstWeekday + 1)
        : new Date(displayStart.getFullYear(), displayStart.getMonth(), displayStart.getDate() + index);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const cell = document.createElement('div');
      cell.className = `day${key === today ? ' today' : ''}`;
      const number = document.createElement('span');
      number.textContent = String(date.getDate());
      if (date.getMonth() !== monthIndex) number.className = 'muted';
      cell.append(number);
      if (marked.has(key)) {
        const dot = document.createElement('span');
        dot.className = 'dot';
        cell.append(dot);
      }
      calendar.append(cell);
    }
  }

  function applyProfile(profile) {
    setProfile(profile.selectedProfile || 'All-in-One', false);
    profilePhotoRef.current = profile.photoData || '';
    savedProfilePhotoRef.current = profile.photoData || '';
    photoActionRef.current = '';
    const fields = {
      settingName: profile.name,
      settingEmail: profile.email || '',
      settingMobile: profile.mobile || '',
      settingTimezone: profile.timezone || 'Asia/Kolkata',
    };
    Object.entries(fields).forEach(([id, value]) => {
      const input = document.getElementById(id);
      if (input) input.value = value;
    });
    updateProfileDisplay(profile.name, profilePhotoRef.current);
    setPhotoStatus(profilePhotoRef.current ? 'Profile photo saved.' : '');
  }

  function setPhotoStatus(message) {
    const status = document.getElementById('profilePhotoStatus');
    if (status) status.textContent = message;
  }

  function updateProfileDisplay(name, photoData) {
    const fullName = name?.trim() || 'My profile';
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    setText('dashboardGreeting', name?.trim() ? `${greeting}, ${name.trim()}!` : `${greeting}!`);
    setText('profileIdentityName', fullName);
    for (const id of ['profileAvatar', 'profilePhotoPreview']) {
      const avatar = document.getElementById(id);
      if (!avatar) continue;
      avatar.replaceChildren();
      if (photoData) {
        const image = document.createElement('img');
        image.src = photoData;
        image.alt = `${fullName}'s profile photo`;
        avatar.append(image);
      } else {
        avatar.textContent = fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'P';
      }
    }
  }

  function resizeProfilePhoto(file) {
    if (!file.type.startsWith('image/')) return Promise.reject(new Error('Choose an image file for your profile photo.'));
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const canvas = document.createElement('canvas');
        const size = 512;
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('Your browser could not process this profile photo.'));
          return;
        }
        const cropSize = Math.min(image.naturalWidth, image.naturalHeight);
        const cropX = (image.naturalWidth - cropSize) / 2;
        const cropY = (image.naturalHeight - cropSize) / 2;
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, size, size);
        context.drawImage(image, cropX, cropY, cropSize, cropSize, 0, 0, size, size);
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error('Your browser could not encode this profile photo.'));
            return;
          }
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Unable to read the selected profile photo.'));
          reader.readAsDataURL(blob);
        }, 'image/jpeg', 0.84);
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('This image could not be opened. Try another photo format.'));
      };
      image.src = objectUrl;
    });
  }

  function readProfilePhoto(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Unable to read the selected profile photo.'));
      reader.readAsDataURL(file);
    });
  }

  async function selectProfilePhoto(input) {
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      input.value = '';
      return notify('Choose an image file for your profile photo.');
    }
    if (file.size > 1_000_000) {
      input.value = '';
      return notify('Choose a profile photo smaller than 1 MB.');
    }
    try {
      const originalPhoto = await readProfilePhoto(file);
      profilePhotoRef.current = originalPhoto;
      photoActionRef.current = 'added';
      updateProfileDisplay(document.getElementById('settingName')?.value, originalPhoto);
      setPhotoStatus('Profile photo uploaded. Click Save profile to save it.');
      try {
        const resizedPhoto = await resizeProfilePhoto(file);
        profilePhotoRef.current = resizedPhoto;
        photoActionRef.current = 'added';
        updateProfileDisplay(document.getElementById('settingName')?.value, resizedPhoto);
      } catch (error) {
        console.warn('Using the original profile image because it could not be resized.', error);
      }
      setPhotoStatus('Profile photo uploaded. Click Save profile to save it.');
      notify('Profile photo uploaded. Click Save profile to save it.');
    } catch (error) {
      input.value = '';
      notify(error.message);
    }
  }

  function applySettings(settings) {
    if (!settings) return;
    const values = {
      settingLanguage: settings.language,
      settingWeekStart: settings.weekStartsOn,
      settingTimeFormat: settings.timeFormat,
      settingTheme: settings.theme,
      settingContext: settings.defaultContext,
      reminderTaskDefault: settings.defaultTaskReminder,
      reminderBillDefault: settings.defaultBillReminder,
      quietHoursStart: settings.quietHoursStart,
      quietHoursEnd: settings.quietHoursEnd,
    };
    Object.entries(values).forEach(([id, value]) => {
      const input = document.getElementById(id);
      if (input) input.value = value;
    });
    for (const [id, value] of [['pushEnabled', settings.pushEnabled], ['localRemindersEnabled', settings.localRemindersEnabled], ['soundEnabled', settings.soundEnabled]]) {
      const checkbox = document.getElementById(id);
      if (checkbox) checkbox.checked = Boolean(value);
    }
  }

  function showPage(id) {
    if (!pageTitles[id]) return;
    setActivePage(id);
    document.querySelectorAll('.page').forEach((page) => page.classList.toggle('active', page.id === id));
    document.querySelectorAll('[data-page]').forEach((button) => {
      button.classList.toggle('active', button.dataset.page === id);
    });
    const title = document.getElementById('topTitle');
    if (title) title.textContent = pageTitles[id];
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function persistEntry(type, entry) {
    try {
      const resource = type === 'tasks' ? 'responsibilities' : type === 'dates' ? 'important_dates' : type;
      const saved = fromApi(resource, await api.create(resource, toApi(type, entry)));
      entriesRef.current[type].push(saved);
      return saved;
    } catch (error) {
      console.error('Unable to save planner entry.', error);
      notify(`Unable to save this entry: ${error.message}`);
      return null;
    }
  }

  async function updateEntry(type, id, updates) {
    try {
      const resource = type === 'tasks' ? 'responsibilities' : type === 'dates' ? 'important_dates' : type;
      const current = entriesRef.current[type].find((item) => item.id === id);
      if (!current) throw new Error('The saved entry could not be found.');
      const saved = fromApi(resource, await api.update(resource, id, toApi(type, { ...current, ...updates })));
      entriesRef.current[type] = entriesRef.current[type].map((item) => item.id === id ? saved : item);
      return saved;
    } catch (error) {
      console.error('Unable to update planner entry.', error);
      notify(`Unable to update this entry: ${error.message}`);
      return null;
    }
  }

  function setProfile(name, persist = true) {
    const selected = profiles[name] ? name : 'All-in-One';
    const data = profiles[selected];
    const hint = document.getElementById('profileHint');
    const selectedText = document.getElementById('selectedProfileText');
    if (hint) hint.textContent = data.hint;
    if (selectedText) selectedText.textContent = `Current profile: ${selected}`;
    document.querySelectorAll('.profile-choice').forEach((button) => {
      button.style.borderColor = button.dataset.profile === selected ? 'var(--brand)' : 'var(--line)';
    });

    const categories = document.getElementById('profileCategoryPanel');
    if (categories) {
      const list = document.createElement('div');
      list.className = 'context-list';
      data.categories.forEach((category) => {
        const chip = document.createElement('span');
        chip.className = 'context';
        chip.textContent = category;
        list.append(chip);
      });
      categories.replaceChildren(list);
    }
    const templates = document.getElementById('profileTemplatePanel');
    if (templates) {
      templates.replaceChildren(...data.templates.map((text) => {
        const notice = document.createElement('div');
        notice.className = 'notice';
        notice.textContent = text;
        return notice;
      }));
    }
    if (persist) {
      api.updateProfile({ selectedProfile: selected })
        .then(() => notify(`Life profile set to ${selected}.`))
        .catch((error) => notify(`Unable to update your life profile: ${error.message}`));
    }
  }

  function removeEmpty(container) {
    if (container?.classList.contains('empty')) {
      container.classList.remove('empty');
      container.replaceChildren();
    }
    container?.querySelector('.empty')?.remove();
    container?.querySelector('.empty-row')?.remove();
  }

  function appendCalendarItem(titleText, date, context, kind) {
    if (!date) return;
    const container = document.getElementById('calendarItems');
    if (!container) return;
    removeEmpty(container);
    const row = document.createElement('div');
    row.className = 'task';
    const icon = document.createElement('span');
    icon.textContent = kind === 'Bill' ? '₹' : kind === 'Important date' ? '♡' : '☑';
    const body = document.createElement('div');
    const title = document.createElement('b');
    title.textContent = titleText;
    const meta = document.createElement('div');
    meta.className = 'task-meta';
    meta.textContent = `${formatDate(date)} · ${context}`;
    body.append(title, meta);
    row.append(icon, body);
    container.append(row);
  }

  function appendUpcomingItem(titleText, date, context, kind) {
    if (!date || date < todayString()) return;
    const container = document.getElementById('dashboardUpcoming');
    if (!container) return;
    removeEmpty(container);
    const row = document.createElement('div');
    row.className = 'task';
    const icon = document.createElement('div');
    icon.textContent = kind === 'Bill' ? '₹' : kind === 'Important date' ? '♡' : '◷';
    const body = document.createElement('div');
    const title = document.createElement('b');
    title.textContent = titleText;
    const meta = document.createElement('div');
    meta.className = 'task-meta';
    meta.textContent = `${formatDate(date)} · ${context}`;
    body.append(title, meta);
    row.append(icon, body);
    container.append(row);
  }

  function createTaskRow(entry) {
    const row = document.createElement('div');
    row.className = 'task';
    row.dataset.taskId = entry.id;
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = entry.status === 'Completed';
    const body = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = entry.title;
    if (checkbox.checked) title.style.textDecoration = 'line-through';
    const meta = document.createElement('div');
    meta.className = 'task-meta';
    meta.textContent = [entry.context, entry.date ? formatDate(entry.date) : 'No due date', entry.time, entry.type, entry.repeat]
      .filter(Boolean)
      .join(' · ');
    body.append(title, meta);
    row.append(checkbox, body);
    const right = document.createElement('div');
    right.className = 'task-right';
    const priority = document.createElement('span');
    priority.className = entry.priority === 'High' ? 'pill red' : entry.priority === 'Medium' ? 'pill amber' : 'pill';
    priority.textContent = entry.priority;
    const status = document.createElement('div');
    status.className = `${entry.isOverdue ? 'pill red' : 'tiny'} task-state`;
    status.textContent = entry.isOverdue ? 'Overdue' : entry.status;
    right.append(priority, status);
    row.append(right);
    checkbox.addEventListener('change', async () => {
      const nextStatus = checkbox.checked ? 'Completed' : 'Pending';
      if (!await updateEntry('tasks', entry.id, { status: nextStatus })) {
        checkbox.checked = !checkbox.checked;
        return;
      }
      document.querySelectorAll('.task[data-task-id]').forEach((taskRow) => {
        if (taskRow.dataset.taskId !== entry.id) return;
        const taskCheckbox = taskRow.querySelector('input[type="checkbox"]');
        const taskStatus = taskRow.querySelector('.task-state');
        const taskTitle = taskRow.querySelector('.task-title');
        if (taskCheckbox) taskCheckbox.checked = nextStatus === 'Completed';
        if (taskStatus) taskStatus.textContent = nextStatus;
        if (taskTitle) taskTitle.style.textDecoration = nextStatus === 'Completed' ? 'line-through' : '';
      });
      updateSummary(entriesRef.current);
      await loadPlanner();
      notify(nextStatus === 'Completed' ? 'Responsibility completed.' : 'Responsibility reopened.');
    });
    const actions = document.createElement('div');
    actions.className = 'task-right';
    actions.append(actionButton('Status', 'cycle-status', 'tasks', entry.id), actionButton('Edit', 'edit', 'tasks', entry.id), actionButton('Delete', 'delete', 'tasks', entry.id));
    row.append(actions);
    return row;
  }

  function renderTask(entry) {
    const list = document.getElementById('responsibilityRows');
    removeEmpty(list);
    list?.append(createTaskRow(entry));
    if (entry.date === todayString() && !['Completed', 'Cancelled'].includes(entry.status)) {
      const dashboard = document.getElementById('dashboardTasks');
      removeEmpty(dashboard);
      dashboard?.append(createTaskRow(entry));
    }
    appendCalendarItem(entry.title, entry.date, entry.context, 'Task');
    appendUpcomingItem(entry.title, entry.date, entry.context, 'Task');
  }

  function renderBill(entry, includeCalendar = true) {
    const rows = document.getElementById('billRows');
    removeEmpty(rows);
    const row = document.createElement('tr');
    const status = entry.status !== 'Paid' && entry.date < todayString() ? 'Overdue' : entry.status;
    const values = [
      [entry.title, entry.context],
      [entry.category],
      [entry.amount ? formatMoney(entry.amount, entry.currency) : '—'],
      [formatDate(entry.date)],
      [status],
    ];
    values.forEach(([text, detail], index) => {
      const cell = document.createElement('td');
      if (index === 0) {
        const title = document.createElement('b');
        title.textContent = text;
        const context = document.createElement('div');
        context.className = 'tiny';
        context.textContent = detail;
        cell.append(title, context);
      } else if (index === 4) {
        const badge = document.createElement('span');
        badge.className = statusClass(status);
        badge.textContent = status;
        cell.append(badge);
      } else {
        cell.textContent = text;
      }
      row.append(cell);
    });
    const actions = document.createElement('td');
    if (entry.status !== 'Paid') {
      const markPaid = actionButton('Mark paid', 'mark-bill-paid', 'bills', entry.id);
      actions.append(markPaid);
    }
    actions.append(actionButton('Edit', 'edit', 'bills', entry.id), actionButton('Delete', 'delete', 'bills', entry.id));
    row.append(actions);
    rows?.append(row);
    if (includeCalendar) {
      appendCalendarItem(entry.title, entry.date, entry.context, 'Bill');
      appendUpcomingItem(entry.title, entry.date, entry.context, 'Bill');
    }
  }

  function renderDate(entry) {
    const list = document.getElementById('importantDateRows');
    removeEmpty(list);
    const row = document.createElement('div');
    row.className = 'task';
    const icon = document.createElement('span');
    icon.textContent = '♡';
    const body = document.createElement('div');
    const title = document.createElement('b');
    title.textContent = entry.title;
    const meta = document.createElement('div');
    meta.className = 'task-meta';
    meta.textContent = `${formatDate(entry.date)} · ${entry.context} · ${entry.repeat}`;
    body.append(title, meta);
    row.append(icon, body);
    const actions = document.createElement('div');
    actions.className = 'task-right';
    actions.append(actionButton('Edit', 'edit', 'dates', entry.id), actionButton('Delete', 'delete', 'dates', entry.id));
    row.append(actions);
    list?.append(row);
    appendCalendarItem(entry.title, entry.date, entry.context, 'Important date');
    appendUpcomingItem(entry.title, entry.date, entry.context, 'Important date');
  }

  function renderList(entry) {
    const container = document.getElementById('listRows');
    removeEmpty(container);
    const card = document.createElement('div');
    card.className = 'card';
    const title = document.createElement('h2');
    title.textContent = entry.title;
    const detail = document.createElement('p');
    detail.className = 'muted tiny';
    detail.textContent = `${entry.items.length} items · ${entry.context}`;
    card.append(title, detail);
    entry.items.forEach((item, index) => {
      const line = document.createElement('label');
      line.className = 'checkline';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = item.completed;
      checkbox.addEventListener('change', async () => {
        try {
          const savedList = entriesRef.current.lists.find((saved) => saved.id === entry.id);
          if (!savedList) throw new Error('The saved list could not be found.');
          const items = savedList.items.map((savedItem, itemIndex) => itemIndex === index
            ? { ...savedItem, completed: checkbox.checked }
            : savedItem);
          const saved = await updateEntry('lists', entry.id, { items });
          if (!saved) checkbox.checked = !checkbox.checked;
          else notify('Checklist updated.');
        } catch (error) {
          console.error('Unable to save list item.', error);
          notify(`Unable to save this list item: ${error.message}`);
          checkbox.checked = !checkbox.checked;
        }
      });
      line.append(checkbox, document.createTextNode(item.title));
      card.append(line);
    });
    const actions = document.createElement('div');
    actions.className = 'row';
    actions.append(actionButton('Edit', 'edit', 'lists', entry.id), actionButton('Delete', 'delete', 'lists', entry.id));
    card.append(actions);
    container?.append(card);
  }

  function createMoneyRow(entry) {
    const rows = document.getElementById('moneyRows');
    removeEmpty(rows);
    const row = document.createElement('tr');
    row.dataset.entryId = entry.id;
    row.dataset.kind = entry.direction;
    const cells = [
      [entry.direction === 'Inbound' ? 'pill green' : 'pill red', entry.direction === 'Inbound' ? 'In' : 'Out'],
      [null, entry.company],
      [null, entry.business],
      [entry.direction === 'Inbound' ? 'money-in' : 'money-out', entry.party + (entry.purpose ? ` · ${entry.purpose}` : '')],
      [entry.direction === 'Inbound' ? 'money-in' : 'money-out', formatMoney(entry.amount)],
      [null, entry.account],
      [null, formatDate(entry.date)],
      [statusClass(entry.status), entry.status],
    ];
    cells.forEach(([className, text]) => {
      const cell = document.createElement('td');
      if (className?.startsWith('pill')) {
        const badge = document.createElement('span');
        badge.className = className;
        badge.textContent = text;
        cell.append(badge);
      } else {
        if (className) cell.className = className;
        cell.textContent = text;
      }
      row.append(cell);
    });
    const actionCell = document.createElement('td');
    if (entry.status !== 'Received' && entry.status !== 'Paid') {
      const action = document.createElement('button');
      action.className = 'btn small';
      action.textContent = entry.direction === 'Inbound' ? 'Received' : 'Paid';
      action.addEventListener('click', () => markMoneyDone(action));
      actionCell.append(action);
    } else {
      actionCell.textContent = 'Confirmed';
    }
    row.append(actionCell);
    const edit = actionButton('Edit', 'edit', 'transactions', entry.id);
    const remove = actionButton('Delete', 'delete', 'transactions', entry.id);
    actionCell.append(edit, remove);
    rows?.prepend(row);
    refreshMoneyRows();
  }

  function updateSummary(entries = entriesRef.current) {
    const today = todayString();
    const overdueTasks = entries.tasks.filter((entry) => !['Completed', 'Cancelled'].includes(entry.status) && entry.date && entry.date < today);
    const overdueBills = entries.bills.filter((entry) => entry.status !== 'Paid' && entry.date < today);
    const overdueCount = overdueTasks.length + overdueBills.length;
    const todayTasks = entries.tasks.filter((entry) => !['Completed', 'Cancelled'].includes(entry.status) && entry.date === today);
    const completed = entries.tasks.filter((entry) => entry.status === 'Completed').length;
    const pending = entries.tasks.filter((entry) => !['Completed', 'Cancelled'].includes(entry.status)).length;
    setText('todayCount', todayTasks.length.toString().padStart(2, '0'));
    setText('completedCount', completed.toString().padStart(2, '0'));
    setText('overdueCount', overdueCount.toString().padStart(2, '0'));
    setText('overdueLabel', overdueCount);
    setText('overdueMessage', overdueCount ? 'Some responsibilities need your attention.' : 'No overdue responsibilities.');
    setText('billCount', entries.bills.filter((entry) => entry.status !== 'Paid').length.toString().padStart(2, '0'));
    setText('createdCount', entries.tasks.length.toString().padStart(2, '0'));
    setText('progressCompletedCount', completed.toString().padStart(2, '0'));
    setText('pendingCount', pending.toString().padStart(2, '0'));
    setText('progressOverdueCount', overdueCount.toString().padStart(2, '0'));

    const upcomingBills = entries.bills.filter((entry) => entry.status !== 'Paid' && entry.date >= today);
    setText('upcomingBillsTotal', formatMoneyTotals(upcomingBills));
    setText('overdueBillsTotal', formatMoneyTotals(overdueBills));
    setText('paidBillsTotal', formatMoneyTotals(entries.bills.filter((entry) => entry.status === 'Paid')));
    setText('renewalsSoonCount', entries.bills.filter((entry) => entry.frequency !== 'One-time' && entry.status !== 'Paid').length);
    setText('expectedInbound', formatMoneyTotals(entries.transactions.filter((entry) => entry.direction === 'Inbound' && entry.status !== 'Received')));
    setText('plannedOutbound', formatMoneyTotals(entries.transactions.filter((entry) => entry.direction === 'Outbound' && entry.status !== 'Paid')));
    setText('followUpsCount', entries.transactions.filter((entry) => entry.status === 'Follow up').length);
    setText('paymentsDueCount', entries.transactions.filter((entry) => entry.direction === 'Outbound' && entry.status !== 'Paid').length);

    const recovery = document.getElementById('recoveryRows');
    if (recovery) {
      recovery.replaceChildren();
      const overdueItems = [
        ...overdueTasks.map((entry) => ({ ...entry, kind: 'Responsibility' })),
        ...overdueBills.map((entry) => ({ ...entry, kind: 'Bill' })),
      ];
      if (overdueItems.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty';
        empty.textContent = 'No overdue responsibilities. You are all caught up.';
        recovery.append(empty);
      } else {
        overdueItems.forEach((entry) => {
          const item = document.createElement('div');
          item.className = 'task';
          const content = document.createElement('div');
          const title = document.createElement('b');
          title.textContent = entry.title;
          const meta = document.createElement('div');
          meta.className = 'task-meta';
          meta.textContent = `${entry.kind} · ${formatDate(entry.date)} · ${entry.context}`;
          content.append(title, meta);
          const resource = entry.kind === 'Bill' ? 'bills' : 'tasks';
          item.append(content, actionButton('Edit / reschedule', 'edit', resource, entry.id));
          recovery.append(item);
        });
      }
    }

    const progress = document.getElementById('contextProgress');
    if (progress && entries.tasks.length) {
      progress.replaceChildren();
      [...new Set(entries.tasks.map((entry) => entry.context))].forEach((context) => {
        const contextTasks = entries.tasks.filter((entry) => entry.context === context);
        const row = document.createElement('div');
        row.className = 'task';
        const name = document.createElement('b');
        name.textContent = context;
        const count = document.createElement('span');
        count.className = 'muted';
        count.textContent = `${contextTasks.filter((entry) => entry.status === 'Completed').length} / ${contextTasks.length} completed`;
        row.append(name, count);
        progress.append(row);
      });
    }
  }

  function renderSavedEntries(entries) {
    ['responsibilityRows', 'dashboardTasks', 'billRows', 'importantDateRows', 'listRows', 'moneyRows', 'recoveryRows', 'contextProgress'].forEach((id) => {
      const container = document.getElementById(id);
      if (!container) return;
      container.replaceChildren();
      container.classList.remove('empty');
    });
    entries.tasks.forEach(renderTask);
    entries.bills.forEach(renderBill);
    entries.dates.forEach(renderDate);
    entries.lists.forEach(renderList);
    entries.transactions.forEach(createMoneyRow);
    updateSummary(entries);
    if (!entries.tasks.length) {
      for (const [id, message] of [
        ['responsibilityRows', 'No responsibilities yet. Add one using the button above.'],
        ['dashboardTasks', 'No responsibilities yet. Add one to get started.'],
        ['contextProgress', 'Your context progress will appear here as you complete responsibilities.'],
      ]) {
        const container = document.getElementById(id);
        if (container) {
          container.classList.add('empty');
          container.textContent = message;
        }
      }
      if (event.target.dataset.calendarFilter) renderCalendarRecords(calendarRecords.current);
    }
    if (!entries.bills.length) {
      const row = document.createElement('tr');
      row.className = 'empty-row';
      const cell = document.createElement('td');
      cell.colSpan = 6;
      const message = document.createElement('div');
      message.className = 'empty';
      message.textContent = 'No bills yet. Enter your first bill below.';
      cell.append(message);
      row.append(cell);
      document.getElementById('billRows')?.append(row);
    }
    if (!entries.dates.length) {
      const container = document.getElementById('importantDateRows');
      if (container) {
        container.classList.add('empty');
        container.textContent = 'No important dates yet. Add one to get started.';
      }
    }
    if (!entries.lists.length) {
      const container = document.getElementById('listRows');
      if (container) {
        container.classList.add('empty');
        container.textContent = 'No lists yet. Create your first list above.';
      }
    }
    if (!entries.transactions.length) {
      const row = document.createElement('tr');
      row.className = 'empty-row';
      const cell = document.createElement('td');
      cell.colSpan = 9;
      const message = document.createElement('div');
      message.className = 'empty';
      message.textContent = 'No transactions yet. Enter your first transaction below.';
      cell.append(message);
      row.append(cell);
      document.getElementById('moneyRows')?.append(row);
    }
  }

  function refreshMoneyRows() {
    document.querySelectorAll('#moneyRows tr').forEach((row) => {
      if (row.classList.contains('empty-row')) return;
      row.style.display = moneyFilter.current === 'All' || row.dataset.kind === moneyFilter.current ? '' : 'none';
    });
  }

  async function markMoneyDone(button) {
    const row = button.closest('tr');
    if (!row) return;
    const newStatus = row.dataset.kind === 'Inbound' ? 'Received' : 'Paid';
    if (!await updateEntry('transactions', row.dataset.entryId, { status: newStatus })) return;
    const badge = document.createElement('span');
    badge.className = 'pill green';
    badge.textContent = `${newStatus} (manual)`;
    row.cells[7].replaceChildren(badge);
    button.disabled = true;
    button.textContent = 'Confirmed';
    updateSummary(entriesRef.current);
    await loadPlanner();
    notify(`Transaction marked ${newStatus.toLowerCase()}.`);
  }

  async function editRecord(resource, id) {
    const resourceMap = { tasks: 'responsibilities', dates: 'important_dates' };
    const endpoint = resourceMap[resource] || resource;
    const localType = resource === 'responsibilities' ? 'tasks' : resource === 'important_dates' ? 'dates' : resource;
    const cached = entriesRef.current[localType]?.find((item) => item.id === id);
    const item = cached || await api.get(endpoint, id);
    let update;
    if (resource === 'tasks' || resource === 'responsibilities') {
      const title = window.prompt('Responsibility title', item.title);
      if (title === null) return;
      const date = window.prompt('Due date (YYYY-MM-DD, blank for none)', item.date || '');
      if (date === null) return;
      const priority = window.prompt('Priority: Low, Medium or High', item.priority || 'Medium');
      if (priority === null) return;
      if (!['Low', 'Medium', 'High'].includes(priority)) return notify('Priority must be Low, Medium or High.');
      update = { ...item, title: title.trim(), date, priority };
      if (!await updateEntry('tasks', id, update)) return;
    } else if (resource === 'bills') {
      const title = window.prompt('Bill or renewal name', item.title);
      if (title === null) return;
      const amount = window.prompt('Amount', String(item.amount ?? '0'));
      if (amount === null || !Number.isFinite(Number(amount)) || Number(amount) < 0) return notify('Enter a valid non-negative amount.');
      const date = window.prompt('Due date (YYYY-MM-DD)', item.date || dateOnly(item.dueDate));
      if (date === null) return;
      if (!await updateEntry('bills', id, { ...item, title: title.trim(), amount: Number(amount), date })) return;
    } else if (resource === 'dates' || resource === 'important_dates') {
      const title = window.prompt('Important date title', item.title);
      if (title === null) return;
      const date = window.prompt('Date (YYYY-MM-DD)', item.date || dateOnly(item.date));
      if (date === null) return;
      if (!await updateEntry('dates', id, { ...item, title: title.trim(), date })) return;
    } else if (resource === 'lists') {
      const title = window.prompt('List name', item.title);
      if (title === null) return;
      const currentItems = item.items.map((listItem) => `${listItem.completed ? '[x] ' : ''}${listItem.title}`).join('\n');
      const editedItems = window.prompt('List items, one per line (prefix completed items with [x])', currentItems);
      if (editedItems === null) return;
      const oldItems = new Map(item.items.map((listItem) => [listItem.title, listItem.completed]));
      const items = editedItems.split(/\r?\n/).map((text) => {
        const completed = /^\s*\[x\]\s*/i.test(text);
        const itemTitle = text.replace(/^\s*\[x\]\s*/i, '').trim();
        return itemTitle ? { title: itemTitle, completed: oldItems.has(itemTitle) ? oldItems.get(itemTitle) : completed } : null;
      }).filter(Boolean);
      if (!await updateEntry('lists', id, { ...item, title: title.trim(), items })) return;
    } else if (resource === 'transactions') {
      const party = window.prompt('Client, vendor or payee', item.party);
      if (party === null) return;
      const amount = window.prompt('Amount', String(item.amount));
      if (amount === null || !Number.isFinite(Number(amount)) || Number(amount) <= 0) return notify('Enter a valid amount greater than zero.');
      const date = window.prompt('Expected receipt / payment date (YYYY-MM-DD)', item.date);
      if (date === null) return;
      if (!await updateEntry('transactions', id, { ...item, party: party.trim(), amount: Number(amount), date })) return;
    } else {
      const name = window.prompt('Name', item.name);
      if (name === null) return;
      update = { name: name.trim() };
      if (resource === 'businesses') {
        update.company = item.company?._id || item.company;
      }
      if (resource === 'bank_accounts') {
        update.institution = item.institution || '';
        update.last4 = item.last4 || undefined;
      }
      await api.update(endpoint, id, update);
    }
    await loadPlanner();
    notify('Changes saved.');
  }

  async function deleteRecord(resource, id) {
    const labels = { tasks: 'responsibility', responsibilities: 'responsibility', bills: 'bill', dates: 'important date', important_dates: 'important date', lists: 'list', transactions: 'transaction', companies: 'company', businesses: 'business', bank_accounts: 'bank account', family_groups: 'family group' };
    if (!window.confirm(`Delete this ${labels[resource] || 'record'}? This cannot be undone.`)) return;
    const endpoint = resource === 'tasks' ? 'responsibilities' : resource === 'dates' ? 'important_dates' : resource;
    await api.remove(endpoint, id);
    await loadPlanner();
    notify('Record deleted.');
  }

  async function saveProfile() {
    const photoWasSaved = Boolean(savedProfilePhotoRef.current);
    const photoAction = photoActionRef.current;
    const profile = await api.updateProfile({
      name: document.getElementById('settingName').value.trim(),
      email: document.getElementById('settingEmail').value.trim(),
      mobile: document.getElementById('settingMobile').value.trim(),
      timezone: document.getElementById('settingTimezone').value,
      photoData: profilePhotoRef.current,
    });
    applyProfile(profile);
    const photoIsSaved = Boolean(profile.photoData);
    setPhotoStatus(photoIsSaved ? 'Profile photo saved.' : photoWasSaved || photoAction === 'removed' ? 'Profile photo removed.' : '');
    notify(photoIsSaved ? 'Profile and photo saved.' : photoWasSaved || photoAction === 'removed' ? 'Profile saved and photo removed.' : 'Profile saved.');
  }

  async function removeProfilePhoto(button) {
    if (button.disabled) return;
    button.disabled = true;
    setPhotoStatus('Removing profile photo…');
    try {
      const profile = await api.updateProfile({ photoData: '' });
      if (!Object.prototype.hasOwnProperty.call(profile, 'photoData')) {
        throw new Error('The server did not confirm the removal. Restart the backend and try again.');
      }
      if (profile.photoData) {
        throw new Error('The server still has a profile photo. Restart the backend and try again.');
      }
      profilePhotoRef.current = '';
      savedProfilePhotoRef.current = '';
      photoActionRef.current = 'removed';
      updateProfileDisplay(document.getElementById('settingName')?.value, '');
      const input = document.getElementById('settingPhoto');
      if (input) input.value = '';
      setPhotoStatus('Profile photo removed.');
      notify('Profile photo removed.');
    } catch (error) {
      setPhotoStatus(`Unable to remove profile photo: ${error.message}`);
      notify(`Unable to remove profile photo: ${error.message}`);
    } finally {
      button.disabled = false;
    }
  }

  async function saveSettings(values) {
    const settings = await api.list('settings');
    const saved = settings.length
      ? await api.update('settings', settings[0]._id, values)
      : await api.create('settings', values);
    applySettings(saved);
  }

  async function handleAction(button) {
    const action = button.dataset.action;
    if (action === 'logout') {
      sessionStorage.removeItem('smart-life-planner.demo-session');
      initialized.current = false;
      setLoggedIn(false);
      return;
    }
    if (action === 'demo-password-info') {
      return notify('The demonstration login has no account password. Login credentials are not stored or sent to the server.');
    }
    if (action === 'demo-delete-info') {
      return notify('No server account or login credentials exist in this demonstration; planner data has not been deleted.');
    }
    if (action === 'go-family') {
      showPage('family');
      return;
    }
    if (action === 'open-profile') {
      showPage('settings');
      return;
    }
    if (action === 'export-data') {
      const collections = ['profiles', 'responsibilities', 'categories', 'bills', 'companies', 'businesses', 'bank_accounts', 'transactions', 'important_dates', 'lists', 'reminders', 'notifications', 'activity_history', 'weekly_reviews', 'family_groups', 'settings'];
      const records = await Promise.all(collections.map(async (collection) => [collection, await api.list(collection)]));
      const blob = new Blob([JSON.stringify(Object.fromEntries(records), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `smart-life-planner-${todayString()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      return notify('Your planner data export was downloaded.');
    }
    if (action === 'save-profile') return saveProfile();
    if (action === 'save-settings') {
      return saveSettings({
        language: document.getElementById('settingLanguage').value,
        weekStartsOn: document.getElementById('settingWeekStart').value,
        timeFormat: document.getElementById('settingTimeFormat').value,
        theme: document.getElementById('settingTheme').value,
        defaultContext: document.getElementById('settingContext').value,
      }).then(() => notify('Application preferences saved.'));
    }
    if (action === 'save-reminder-settings') {
      return saveSettings({
        defaultTaskReminder: document.getElementById('reminderTaskDefault').value,
        defaultBillReminder: document.getElementById('reminderBillDefault').value,
        quietHoursStart: document.getElementById('quietHoursStart').value,
        quietHoursEnd: document.getElementById('quietHoursEnd').value,
        pushEnabled: document.getElementById('pushEnabled').checked,
        localRemindersEnabled: document.getElementById('localRemindersEnabled').checked,
        soundEnabled: document.getElementById('soundEnabled').checked,
      }).then(() => notify('Reminder preferences saved.'));
    }
    if (action === 'mark-notifications-read') {
      await api.readAllNotifications();
      await loadPlanner();
      return notify('Notifications marked as read.');
    }
    if (action === 'save-weekly-review') {
      const monday = new Date();
      monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
      const weekStarting = dateOnly(monday);
      const reviews = await api.list('weekly_reviews');
      const data = {
        weekStarting,
        completed: document.getElementById('reviewCompleted').value.trim(),
        pending: document.getElementById('reviewPending').value.trim(),
        rescheduling: document.getElementById('reviewRescheduling').value.trim(),
        cancelled: document.getElementById('reviewCancelled').value.trim(),
      };
      if (reviews.some((review) => dateOnly(review.weekStarting) === weekStarting)) {
        const saved = reviews.find((review) => dateOnly(review.weekStarting) === weekStarting);
        await api.update('weekly_reviews', saved._id, data);
      } else await api.create('weekly_reviews', data);
      await loadPlanner();
      return notify('Weekly review saved.');
    }
    if (action === 'create-family-group') {
      const name = window.prompt('Family group name');
      if (!name?.trim()) return;
      await api.create('family_groups', { name: name.trim(), members: [] });
      await loadPlanner();
      return notify('Family group created for this local demonstration.');
    }
    if (action === 'add-family-member') {
      const name = window.prompt('Member name');
      if (!name?.trim()) return;
      const email = window.prompt('Member email (optional)', '') || '';
      const permission = window.prompt('Permission: View or Edit', 'View');
      if (!['View', 'Edit'].includes(permission)) return notify('Permission must be View or Edit.');
      const group = await api.get('family_groups', button.dataset.entryId);
      await api.update('family_groups', group._id, { members: [...group.members, { name: name.trim(), email, permission }] });
      await loadPlanner();
      return notify('Family member added.');
    }
    if (action === 'change-family-permission' || action === 'remove-family-member') {
      const family = await api.get('family_groups', button.dataset.entryId);
      const index = Number(button.dataset.memberIndex);
      if (!Number.isInteger(index) || !family.members[index]) return;
      const members = [...family.members];
      if (action === 'remove-family-member') {
        if (!window.confirm(`Remove ${members[index].name} from this local family group?`)) return;
        members.splice(index, 1);
      } else {
        const permission = window.prompt('Permission: View or Edit', members[index].permission);
        if (!['View', 'Edit'].includes(permission)) return notify('Permission must be View or Edit.');
        members[index] = { ...members[index], permission };
      }
      await api.update('family_groups', family._id, { members });
      await loadPlanner();
      return notify(action === 'remove-family-member' ? 'Member removed.' : 'Member permission updated.');
    }
    if (action === 'edit') return editRecord(button.dataset.resource, button.dataset.entryId);
    if (action === 'delete') return deleteRecord(button.dataset.resource, button.dataset.entryId);
    if (action === 'cycle-status') {
      const task = entriesRef.current.tasks.find((item) => item.id === button.dataset.entryId);
      if (!task) return;
      const statuses = ['Pending', 'In Progress', 'Completed', 'Cancelled'];
      const nextStatus = statuses[(statuses.indexOf(task.status) + 1) % statuses.length];
      if (!await updateEntry('tasks', task.id, { status: nextStatus })) return;
      await loadPlanner();
      return notify(`Responsibility status changed to ${nextStatus}.`);
    }
    if (action === 'mark-bill-paid') {
      if (!await updateEntry('bills', button.dataset.entryId, { status: 'Paid' })) return;
      await loadPlanner();
      return notify('Bill marked as paid.');
    }
    if (button.dataset.entityAction === 'edit') return editRecord(button.dataset.resource, button.dataset.entryId);
    if (button.dataset.entityAction === 'delete') return deleteRecord(button.dataset.resource, button.dataset.entryId);
  }

  async function handleClick(event) {
    const target = event.target instanceof Element ? event.target : event.target.parentElement;
    const button = target.closest('button');
    if (!button) return;
    if (button.closest('.profile-photo-preview-row') && button.textContent.trim() === 'Remove photo') {
      event.preventDefault();
      await removeProfilePhoto(button);
      return;
    }
    if (button.dataset.action) {
      try {
        await handleAction(button);
      } catch (error) {
        console.error('Unable to complete the requested action.', error);
        notify(`Unable to complete this action: ${error.message}`);
      }
      return;
    }
    if (button.dataset.entityAction) {
      try {
        await handleAction(button);
      } catch (error) {
        console.error('Unable to update this record.', error);
        notify(`Unable to update this record: ${error.message}`);
      }
      return;
    }
    if (button.dataset.scrollTo) {
      document.getElementById(button.dataset.scrollTo)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (button.dataset.page) {
      showPage(button.dataset.page);
      return;
    }

    const prototypeAction = button.dataset.prototypeClick || '';
    const pageMatch = prototypeAction.match(/^showPage\(['"]([^'"]+)['"]\)/);
    const profileMatch = prototypeAction.match(/^setProfile\(['"]([^'"]+)['"]\)/);
    if (pageMatch) showPage(pageMatch[1]);
    if (profileMatch) setProfile(profileMatch[1]);
    if (prototypeAction.includes("getElementById('moneyEntryForm')")) {
      document.getElementById('moneyEntryForm')?.scrollIntoView({ behavior: 'smooth' });
    }
    if (prototypeAction.includes('markMoneyDone')) await markMoneyDone(button);

    const moneyKind = button.dataset.moneyFilter;
    if (moneyKind) {
      moneyFilter.current = moneyKind;
      refreshMoneyRows();
    }
    const context = button.closest('.context');
    if (context) {
      context.closest('.context-list')?.querySelectorAll('.context').forEach((item) => {
        item.classList.toggle('selected', item === context);
      });
    }
    const tab = button.closest('.tab');
    if (tab) {
      tab.closest('.tabs')?.querySelectorAll('.tab').forEach((item) => item.classList.toggle('active', item === tab));
      if (tab.closest('#tasks .tabs')) loadTasksFiltered();
      if (tab.closest('#bills .tabs')) loadBillsFiltered();
      if (tab.closest('#calendar .tabs')) {
        calendarView.current = tab.textContent.trim();
        if (calendarView.current === 'Month') {
          calendarSelection.current = new Date(calendarMonth.current);
        }
        loadCurrentCalendar().catch((error) => notify(`Unable to load calendar: ${error.message}`));
      }
    }
    if (button.dataset.calendarStep !== undefined) {
      const step = Number(button.dataset.calendarStep);
      if (step === 0) calendarSelection.current = new Date();
      else if (calendarView.current === 'Month') {
        calendarMonth.current.setMonth(calendarMonth.current.getMonth() + step);
        calendarSelection.current = new Date(calendarMonth.current);
      } else {
        calendarSelection.current.setDate(calendarSelection.current.getDate() + step * (calendarView.current === 'Week' ? 7 : 1));
        calendarMonth.current = new Date(calendarSelection.current.getFullYear(), calendarSelection.current.getMonth(), 1);
      }
      loadCurrentCalendar().catch((error) => notify(`Unable to load calendar: ${error.message}`));
    }
  }

  async function loadTasksFiltered() {
    const search = document.getElementById('responsibilitySearch')?.value.trim() || '';
    const status = document.querySelector('#tasks .tabs .tab.active')?.textContent.trim();
    const context = document.getElementById('responsibilityContext')?.value;
    const type = document.getElementById('responsibilityType')?.value;
    const sort = document.getElementById('responsibilitySort')?.value;
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (context && context !== 'All contexts') params.set('context', context);
    if (type && type !== 'All types') params.set('type', type);
    if (status && status !== 'All') params.set('status', status === 'Pending' ? 'Pending' : status);
    if (sort === 'Priority') params.set('sort', 'priority');
    else if (sort === 'Recently added') params.set('sort', 'createdAt');
    else params.set('sort', 'dueDate');
    params.set('order', sort === 'Recently added' ? 'desc' : 'asc');
    const records = await api.list('responsibilities', `?${params}`);
    const container = document.getElementById('responsibilityRows');
    if (!container) return;
    container.replaceChildren();
    records.forEach((record) => container.append(createTaskRow(fromApi('responsibilities', record))));
    if (!records.length) {
      container.classList.add('empty');
      container.textContent = 'No responsibilities match these filters.';
    } else container.classList.remove('empty');
  }

  async function loadCurrentCalendar() {
    const selection = calendarSelection.current;
    let start;
    let end;
    if (calendarView.current === 'Month') {
      start = new Date(calendarMonth.current.getFullYear(), calendarMonth.current.getMonth(), 1);
      end = new Date(calendarMonth.current.getFullYear(), calendarMonth.current.getMonth() + 1, 0);
    } else if (calendarView.current === 'Week') {
      start = new Date(selection.getFullYear(), selection.getMonth(), selection.getDate() - selection.getDay());
      end = new Date(start);
      end.setDate(end.getDate() + 6);
    } else {
      start = new Date(selection.getFullYear(), selection.getMonth(), selection.getDate());
      end = new Date(start);
    }
    const records = await api.calendar(`?from=${localDateString(start)}&to=${localDateString(end)}`);
    renderCalendarRecords(records);
  }

  function handleInput(event) {
    if (event.target.id === 'responsibilitySearch') {
      loadTasksFiltered().catch((error) => notify(`Unable to search responsibilities: ${error.message}`));
    }
  }

  function handleChange(event) {
    if (['responsibilityContext', 'responsibilityType', 'responsibilitySort'].includes(event.target.id)) {
      loadTasksFiltered().catch((error) => notify(`Unable to filter responsibilities: ${error.message}`));
    }
    if (event.target.id === 'accountCompany') {
      const businessSelect = document.getElementById('accountBusiness');
      if (businessSelect) {
        [...businessSelect.options].forEach((option, index) => {
          option.hidden = index > 0 && event.target.value && option.dataset.companyId !== event.target.value;
        });
        if (businessSelect.selectedOptions[0]?.hidden) businessSelect.value = '';
      }
    }
  }

  async function handleSubmit(event) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const formId = form.id;
    const entries = {
      responsibilityForm: {
        type: 'tasks',
        entry: {
          title: document.getElementById('rTitle').value.trim(),
          context: document.getElementById('rContext').value,
          date: document.getElementById('rDate').value,
          time: document.getElementById('rTime').value,
          type: document.getElementById('rType').value,
          priority: document.getElementById('rPriority').value,
          repeat: document.getElementById('rRepeat').value,
          reminder: document.getElementById('rReminder').value,
          notes: document.querySelector('#responsibilityForm textarea')?.value.trim() || '',
          attachmentName: document.querySelector('#responsibilityForm input[type="file"]')?.files?.[0]?.name || '',
          status: 'Pending',
        },
      },
      billForm: {
        type: 'bills',
        entry: {
          title: document.getElementById('billName').value.trim(),
          category: document.getElementById('billCategory').value.trim(),
          amount: Number(document.getElementById('billAmount').value) || 0,
          currency: document.getElementById('billCurrency').value.startsWith('USD') ? 'USD' : 'INR',
          date: document.getElementById('billDate').value,
          context: document.getElementById('billContext').value,
          frequency: document.getElementById('billFrequency').value,
          status: document.getElementById('billStatus').value,
          notes: document.getElementById('billNotes').value.trim(),
        },
      },
      dateForm: {
        type: 'dates',
        entry: {
          title: document.getElementById('dateTitle').value.trim(),
          date: document.getElementById('dateDate').value,
          context: document.getElementById('dateContext').value,
          repeat: document.getElementById('dateRepeat').value,
          reminder: document.getElementById('dateReminder').value,
        },
      },
      listForm: {
        type: 'lists',
        entry: {
          title: document.getElementById('listTitle').value.trim(),
          context: document.getElementById('listContext').value,
          items: document.getElementById('listItems').value
            .split(/\r?\n/)
            .map((title) => title.trim())
            .filter(Boolean)
            .map((title) => ({ title, completed: false })),
        },
      },
      moneyForm: {
        type: 'transactions',
        entry: {
          direction: document.getElementById('mDirection').value,
          company: document.getElementById('mCompany').value.trim(),
          business: document.getElementById('mBusiness').value.trim(),
          party: document.getElementById('mParty').value.trim(),
          purpose: document.getElementById('mPurpose').value.trim(),
          amount: Number(document.getElementById('mAmount').value),
          account: document.getElementById('mAccount').value.trim(),
          date: document.getElementById('mDate').value,
          status: document.getElementById('mStatus').value,
          reminder: document.getElementById('mReminder').value,
          recurrence: document.getElementById('mRecurrence').value,
          notes: document.getElementById('mNotes').value.trim(),
        },
      },
    };

    try {
      if (entries[formId]) {
        event.preventDefault();
        const { type, entry } = entries[formId];
        if ((type !== 'transactions' && !entry.title)
          || (type === 'bills' && (!entry.category || !entry.date))
          || (type === 'dates' && !entry.date)) return;
        if (type === 'transactions' && (!entry.company || !entry.business || !entry.party || !entry.account || !entry.date || entry.amount <= 0)) {
          return notify('Complete all required transaction fields and enter an amount greater than zero.');
        }
        const saved = await persistEntry(type, entry);
        if (!saved) return;
        form.reset();
        await loadPlanner();
        if (type === 'tasks') showPage('tasks');
        return notify('Saved successfully.');
      }
      if (['companyForm', 'businessForm', 'accountForm'].includes(formId)) {
        event.preventDefault();
        let resource;
        let data;
        if (formId === 'companyForm') {
          resource = 'companies';
          data = { name: document.getElementById('companyName').value.trim(), legalName: document.getElementById('companyLegalName').value.trim() };
        } else if (formId === 'businessForm') {
          resource = 'businesses';
          data = { company: document.getElementById('businessCompany').value, name: document.getElementById('businessName').value.trim() };
        } else {
          resource = 'bank_accounts';
          data = {
            name: document.getElementById('accountName').value.trim(),
            institution: document.getElementById('accountInstitution').value.trim(),
            company: document.getElementById('accountCompany').value || undefined,
            business: document.getElementById('accountBusiness').value || undefined,
            last4: document.getElementById('accountLast4').value || undefined,
          };
        }
        await api.create(resource, data);
        form.reset();
        await loadPlanner();
        return notify(`${resource.replace('_', ' ')} saved.`);
      }
    } catch (error) {
      console.error('Unable to save planner data.', error);
      notify(`Unable to save: ${error.message}`);
    }
  }

  if (!loggedIn) {
    return <Login onLogin={() => setLoggedIn(true)} />;
  }

  return (
    <>
      <style>{`${wireframeStyles}
        .planner-feedback{position:fixed;z-index:1000;right:20px;top:20px;max-width:min(420px,calc(100vw - 40px));padding:13px 16px;border:1px solid var(--line);border-radius:11px;background:#fff;color:var(--ink);box-shadow:0 10px 28px #1720331a;font-size:13px}
        #businessManagement .task-right{flex-direction:row;gap:5px}
        #weeklyCompletion progress{width:min(120px,24vw);accent-color:var(--brand)}
        .profile-identity{display:flex;align-items:center;gap:8px;max-width:210px;padding:4px 9px 4px 4px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-size:13px;font-weight:650;cursor:pointer}
        .profile-identity-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .profile-avatar{width:34px;height:34px;flex:0 0 34px;display:grid;place-items:center;overflow:hidden;border-radius:50%;background:var(--brand-soft);color:var(--brand);font-size:12px;font-weight:750}
        .profile-avatar img{width:100%;height:100%;object-fit:cover}
        .profile-avatar-large{width:56px;height:56px;flex-basis:56px;font-size:16px}
        .profile-photo-preview-row{display:flex;align-items:center;gap:12px;margin-top:8px}
        @media(max-width:560px){.profile-identity{max-width:42px;padding:4px}.profile-identity-name{display:none}.profile-avatar{width:32px;height:32px;flex-basis:32px}.top-actions{gap:6px}}
      `}</style>
      {feedback && <div className="planner-feedback" role="status">{feedback}</div>}
      <div
        data-active-page={activePage}
        onClick={handleClick}
        onInput={handleInput}
        onChange={handleChange}
        onSubmit={handleSubmit}
        dangerouslySetInnerHTML={{ __html: appMarkup }}
      />
    </>
  );
}

export default App;
