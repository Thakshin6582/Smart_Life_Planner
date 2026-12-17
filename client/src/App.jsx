import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import Login from './Login.jsx';
import InfoPages from './InfoPages.jsx';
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

const timezoneOptions = [
  'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo',
  'Europe/London', 'Europe/Paris', 'America/Los_Angeles', 'America/Chicago',
  'America/New_York', 'Australia/Sydney', 'UTC',
];

function ProfilePage({ profile, user, feedback, onEdit, onDashboard }) {
  const name = profile?.fullName || profile?.name || user?.fullName || user?.name || user?.email?.split('@')[0] || 'Planner user';
  const email = profile?.email || user?.email || '';
  const mobile = profile?.mobileNumber || profile?.mobile || user?.mobileNumber || '';
  const timezone = profile?.timezone || user?.timezone || 'Asia/Kolkata';
  const photo = profile?.profilePhoto || profile?.photoData || user?.profilePhoto || '';
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
  return (
    <main className="profile-route">
      <style>{`
        .profile-route{position:relative;isolation:isolate;min-height:100vh;display:grid;place-items:center;padding:24px;background:transparent;color:var(--glass-ink);font:15px/1.5 Inter,system-ui,sans-serif}
        .profile-route-card{width:min(100%,660px);padding:clamp(22px,5vw,40px);border:1px solid #ffffffbd;border-radius:22px;background:var(--glass-surface);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);box-shadow:var(--glass-shadow)}
        .profile-route-card h1{margin:18px 0 5px;font-size:30px}.profile-route-card .muted{margin:0 0 24px;color:var(--glass-muted)}
        .profile-route-avatar{width:112px;height:112px;display:grid;place-items:center;overflow:hidden;border:4px solid #ffffffd9;border-radius:50%;background:var(--glass-accent-soft);color:var(--glass-accent-dark);font-size:30px;font-weight:750;box-shadow:0 10px 24px rgba(37,99,235,.16)}
        .profile-route-avatar img{width:100%;height:100%;object-fit:cover}.profile-route-details{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:26px 0}
        .profile-route-detail{padding:14px;border:1px solid #ffffffd1;border-radius:13px;background:#ffffff80}.profile-route-detail small{display:block;color:var(--glass-muted);margin-bottom:3px}
        .profile-route-actions{display:flex;gap:10px;flex-wrap:wrap}
        .profile-route .btn{border:1px solid var(--glass-line);border-radius:10px;padding:10px 15px;background:#ffffffa8;color:var(--glass-ink);font:650 14px Inter,system-ui,sans-serif;cursor:pointer}
        .profile-route .btn.primary{border-color:var(--primary);background:linear-gradient(135deg,#3b82f6,#1d4ed8);color:#fff}
        .profile-route-feedback{position:fixed;top:20px;right:20px;z-index:5;max-width:min(420px,calc(100vw - 40px));padding:13px 16px;border:1px solid #ffffffd1;border-radius:13px;background:#ffffffdf;backdrop-filter:blur(16px);box-shadow:0 10px 28px #1720331a;font-size:13px}
        @media(max-width:520px){.profile-route{padding:14px}.profile-route-details{grid-template-columns:1fr}.profile-route-card h1{font-size:25px}}
      `}</style>
      {feedback && <div className="profile-route-feedback" role="status">{feedback}</div>}
      <article className="profile-route-card">
        <div className="profile-route-avatar">{photo ? <img src={photo} alt={`${name}'s profile`} /> : initials || 'P'}</div>
        <h1>{name}</h1>
        <p className="muted">Your profile information</p>
        <div className="profile-route-details">
          <div className="profile-route-detail"><small>Full name</small><strong>{name}</strong></div>
          <div className="profile-route-detail"><small>Registered email</small><strong>{email || 'Not available'}</strong></div>
          <div className="profile-route-detail"><small>Mobile number</small><strong>{mobile || 'Not provided'}</strong></div>
          <div className="profile-route-detail"><small>Timezone</small><strong>{timezone}</strong></div>
        </div>
        <div className="profile-route-actions">
          <button className="btn primary" type="button" onClick={onEdit}>Edit Profile</button>
          <button className="btn" type="button" onClick={onDashboard}>Back to Dashboard</button>
        </div>
      </article>
    </main>
  );
}

function ProfileSettingsForm({
  profile,
  photoStatus,
  photoInputRef,
  onChange,
  onPhotoSelect,
  onPhotoRemove,
  onSubmit,
  onCancel,
}) {
  const initials = profile.fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
  return (
    <form className="profile-settings-form" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="settingName">Full name</label>
        <input id="settingName" autoComplete="name" value={profile.fullName} onChange={(event) => onChange('fullName', event.target.value)} required maxLength={120} />
      </div>
      <div className="field">
        <label htmlFor="settingEmail">Account email address</label>
        <input id="settingEmail" type="email" autoComplete="email" value={profile.email} readOnly />
      </div>
      <div className="field">
        <label htmlFor="settingMobile">Mobile number</label>
        <input id="settingMobile" type="tel" autoComplete="tel" value={profile.mobileNumber} onChange={(event) => onChange('mobileNumber', event.target.value)} maxLength={40} />
      </div>
      <div className="field">
        <span>Profile photo</span>
        <div className="profile-photo-preview-row">
          <span className="profile-avatar profile-avatar-large">
            {profile.profilePhoto ? <img src={profile.profilePhoto} alt="Profile preview" /> : initials || 'P'}
          </span>
          <div className="profile-photo-controls">
            <button className="btn small" type="button" onClick={() => photoInputRef.current?.click()}>
              {profile.profilePhoto ? 'Change Photo' : 'Upload Photo'}
            </button>
            {profile.profilePhoto && <button className="btn small" type="button" onClick={onPhotoRemove}>Remove Photo</button>}
            <input
              ref={photoInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              hidden
              onChange={(event) => onPhotoSelect(event)}
            />
          </div>
        </div>
        {photoStatus && <span className="tiny" role="status" aria-live="polite">{photoStatus}</span>}
      </div>
      <div className="field">
        <label htmlFor="settingTimezone">Timezone</label>
        <select id="settingTimezone" value={profile.timezone} onChange={(event) => onChange('timezone', event.target.value)}>
          {timezoneOptions.map((zone) => <option key={zone} value={zone}>{zone.replace(/_/g, ' ')}</option>)}
          {!timezoneOptions.includes(profile.timezone) && <option value={profile.timezone}>{profile.timezone.replace(/_/g, ' ')}</option>}
        </select>
      </div>
      <div className="profile-settings-actions">
        <button className="btn primary" type="submit">Save profile</button>
        <button className="btn" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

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
      owner: entry.owner || 'Me',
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
  if (['Paid', 'Received', 'Completed'].includes(status)) return 'pill green';
  if (['In Progress', 'Due'].includes(status)) return 'pill blue';
  if (status === 'On Hold') return 'pill purple';
  if (['Overdue', 'Cancelled'].includes(status)) return status === 'Cancelled' ? 'pill gray' : 'pill red';
  if (['Pending', 'Upcoming'].includes(status)) return 'pill amber';
  return 'pill gray';
}

function priorityClass(priority) {
  return `pill priority-badge priority-${String(priority || 'Medium').toLowerCase()}`;
}

function statusBadgeClass(status) {
  return `${statusClass(status)} status-pill`;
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
  const [loggedIn, setLoggedIn] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    email: '',
    mobileNumber: '',
    profilePhoto: '',
    timezone: 'Asia/Kolkata',
  });
  const [profilePhotoStatus, setProfilePhotoStatus] = useState('');
  const [settingsFormMount, setSettingsFormMount] = useState(null);
  const [activePage, setActivePage] = useState('home');
  const [feedback, setFeedback] = useState('');
  const [dialog, setDialog] = useState(null);
  const [dialogError, setDialogError] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const moneyFilter = useRef('All');
  const dashboardContextFilter = useRef('All');
  const pendingTaskUpdates = useRef(new Set());
  const initialized = useRef(false);
  const entriesRef = useRef(emptyEntries());
  const profilePhotoInputRef = useRef(null);
  const calendarMonth = useRef(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const calendarSelection = useRef(new Date());
  const calendarView = useRef('Month');
  const calendarRecords = useRef([]);

  useEffect(() => {
    let active = true;
    api.auth.me()
      .then(({ user: currentUser }) => {
        if (!active) return;
        setUser(currentUser);
        setLoggedIn(true);
      })
      .catch((error) => {
        if (error.status !== 401) console.error('Unable to restore the account session.', error);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    if (location.pathname === '/profile') {
      initialized.current = false;
      return;
    }
    if (initialized.current) return;
    initialized.current = true;
    loadPlanner();
  }, [loggedIn, location.pathname]);

  useEffect(() => {
    if (loggedIn && location.pathname === '/settings') showPage('settings');
  }, [loggedIn, location.pathname]);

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

  useEffect(() => {
    if (!loggedIn) return undefined;
    const timer = window.setInterval(() => {
      const current = profileData || user || {};
      updateProfileDisplay(
        current.fullName || current.name || current.email?.split('@')[0] || '',
        current.profilePhoto || current.photoData || '',
        current.timezone || 'Asia/Kolkata',
      );
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [loggedIn, profileData, user]);

  function notify(message) {
    setFeedback(message);
    window.setTimeout(() => setFeedback(''), 3500);
  }

  function openDialog(options) {
    setDialogError('');
    setDialog(options);
  }

  function closeProfileMenu() {
    document.getElementById('profileDropdown')?.classList.remove('is-open');
    document.querySelector('.profile-menu')?.classList.remove('is-open');
    document.getElementById('profileIdentity')?.setAttribute('aria-expanded', 'false');
  }

  async function submitDialog(event) {
    event.preventDefault();
    if (!dialog) return;
    setDialogError('');
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const nextDialog = await dialog.onSubmit(values);
      setDialog(nextDialog && typeof nextDialog === 'object' ? nextDialog : null);
    } catch (error) {
      setDialogError(error.message || 'Unable to complete this action.');
    }
  }

  async function loadPlanner() {
    ensureManagementPanel();
    let responseData;
    try {
      responseData = await Promise.all([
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
    } catch (error) {
      console.error('Unable to load planner data from the API.', error);
      notify(error.name === 'ApiConnectionError'
        ? `Unable to connect to the planner API: ${error.message}`
        : `Unable to load planner data: ${error.message}`);
      return;
    }

    try {
      const [tasks, bills, dates, lists, transactions, profile, calendarItems, settings, companies, businesses, accounts, notifications, dashboard, reviews, families, financeSummary] = responseData;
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
      console.error('Unable to render loaded planner data.', error);
      notify(`Planner data loaded, but could not be displayed: ${error.message}`);
    }
  }

  function ensureManagementPanel() {
    const greeting = document.querySelector('#home .page-head h1');
    if (greeting) {
      greeting.id = 'dashboardGreeting';
      let timeGreeting = greeting.parentElement?.querySelector('#dashboardTimeGreeting, .sub');
      if (!timeGreeting) {
        timeGreeting = document.createElement('p');
        timeGreeting.className = 'sub';
        greeting.insertAdjacentElement('afterend', timeGreeting);
      }
      timeGreeting.id = 'dashboardTimeGreeting';
    }
    const sidebar = document.querySelector('.sidebar');
    sidebar?.querySelectorAll('.nav button').forEach((button) => {
      const textNodes = [...button.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      const label = textNodes.map((node) => node.textContent.trim()).join(' ');
      if (!label) return;
      textNodes.forEach((node) => node.remove());
      let text = button.querySelector('.nav-text');
      if (!text) {
        text = document.createElement('span');
        text.className = 'nav-text';
        button.append(text);
      }
      text.textContent = label;
      button.setAttribute('aria-label', label);
      button.title = label;
    });
    const topbar = document.querySelector('.topbar');
    const topbarLeading = topbar?.firstElementChild;
    if (topbar && topbarLeading && !topbar.querySelector('.sidebar-toggle')) {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'sidebar-toggle';
      toggle.dataset.action = 'toggle-sidebar';
      const mobileNavigation = window.matchMedia('(max-width: 900px)').matches;
      const toggleLabel = mobileNavigation ? 'Open navigation' : 'Collapse sidebar';
      toggle.setAttribute('aria-label', toggleLabel);
      toggle.setAttribute('aria-expanded', String(!mobileNavigation));
      toggle.title = toggleLabel;
      toggle.textContent = '☰';
      const titleBlock = document.createElement('div');
      titleBlock.className = 'topbar-title-block';
      while (topbarLeading.firstChild) titleBlock.append(topbarLeading.firstChild);
      topbarLeading.classList.add('topbar-leading');
      topbarLeading.append(toggle, titleBlock);
    }
    const topActions = document.querySelector('.top-actions');
    const notificationsButton = topActions?.querySelector(':scope > .btn:not(.primary)');
    if (notificationsButton) {
      notificationsButton.classList.add('notification-button');
      notificationsButton.setAttribute('aria-label', 'Notifications');
    }
    if (topActions && !document.getElementById('profileIdentity')) {
      const menu = document.createElement('div');
      menu.className = 'profile-menu';
      const identity = document.createElement('button');
      identity.type = 'button';
      identity.className = 'profile-identity';
      identity.id = 'profileIdentity';
      identity.dataset.action = 'toggle-profile-menu';
      identity.setAttribute('aria-label', 'Open user profile menu');
      identity.setAttribute('aria-haspopup', 'menu');
      identity.setAttribute('aria-expanded', 'false');
      const avatar = document.createElement('span');
      avatar.className = 'profile-avatar';
      avatar.id = 'profileAvatar';
      const name = document.createElement('span');
      name.className = 'profile-identity-name';
      name.id = 'profileIdentityName';
      name.textContent = 'My profile';
      const arrow = document.createElement('span');
      arrow.className = 'profile-menu-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      const chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      chevron.setAttribute('viewBox', '0 0 24 24');
      chevron.setAttribute('width', '16');
      chevron.setAttribute('height', '16');
      chevron.setAttribute('fill', 'none');
      chevron.setAttribute('stroke', 'currentColor');
      chevron.setAttribute('stroke-width', '2');
      chevron.setAttribute('stroke-linecap', 'round');
      chevron.setAttribute('stroke-linejoin', 'round');
      const chevronPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      chevronPath.setAttribute('d', 'm6 9 6 6 6-6');
      chevron.append(chevronPath);
      arrow.append(chevron);
      identity.append(avatar, name, arrow);
      const dropdown = document.createElement('div');
      dropdown.className = 'profile-dropdown';
      dropdown.id = 'profileDropdown';
      dropdown.setAttribute('role', 'menu');
      const menuName = document.createElement('strong');
      menuName.id = 'profileDropdownName';
      const menuEmail = document.createElement('small');
      menuEmail.id = 'profileDropdownEmail';
      const divider = document.createElement('span');
      divider.className = 'profile-dropdown-divider';
      dropdown.append(menuName, menuEmail, divider);
      [
        ['View Profile', 'view-profile'],
        ['Edit Profile', 'edit-profile'],
        ['Settings', 'open-settings'],
        ['Logout', 'logout'],
      ].forEach(([label, action]) => {
        const option = document.createElement('button');
        option.type = 'button';
        option.dataset.action = action;
        option.setAttribute('role', 'menuitem');
        option.textContent = label;
        dropdown.append(option);
      });
      menu.append(identity, dropdown);
      topActions.append(menu);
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
    document.querySelectorAll('.dashboard-context-filters [data-dashboard-context]').forEach((button) => {
      button.classList.toggle('selected', button.dataset.dashboardContext === dashboardContextFilter.current);
    });
    const settingPage = document.getElementById('settings');
    const profileFormMount = settingPage?.querySelector('#profileSettingsFormMount');
    if (profileFormMount && profileFormMount !== settingsFormMount) setSettingsFormMount(profileFormMount);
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
    ].filter((item) => item.date && item.date >= todayString() && (item.status !== 'Completed' && item.status !== 'Cancelled') && contextMatches(item))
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
    const fullName = profile.fullName || profile.name || user?.fullName || user?.name || user?.email?.split('@')[0] || '';
    const normalized = {
      ...profile,
      fullName,
      name: fullName,
      email: profile.email || user?.email || '',
      mobileNumber: profile.mobileNumber ?? profile.mobile ?? user?.mobileNumber ?? '',
      profilePhoto: profile.profilePhoto ?? profile.photoData ?? user?.profilePhoto ?? '',
      timezone: profile.timezone || user?.timezone || 'Asia/Kolkata',
    };
    setProfileData(normalized);
    setUser((previous) => ({ ...previous, ...normalized }));
    setProfile(profile.selectedProfile || 'All-in-One', false);
    setProfileForm({
      fullName: normalized.fullName,
      email: normalized.email,
      mobileNumber: normalized.mobileNumber,
      profilePhoto: normalized.profilePhoto,
      timezone: normalized.timezone,
    });
    updateProfileDisplay(fullName, normalized.profilePhoto, normalized.timezone, normalized.email);
    setPhotoStatus(normalized.profilePhoto ? 'Profile photo saved.' : '');
  }

  function setPhotoStatus(message) {
    setProfilePhotoStatus(message);
  }

  function updateProfileDisplay(name, photoData, timezone = profileData?.timezone || user?.timezone || 'Asia/Kolkata', email = profileData?.email || user?.email || '') {
    const fullName = name?.trim() || user?.name || user?.email?.split('@')[0] || 'My profile';
    let hour;
    try {
      hour = Number(new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        hour12: false,
        timeZone: timezone,
      }).format(new Date())) % 24;
    } catch {
      hour = Number(new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        hour12: false,
        timeZone: 'Asia/Kolkata',
      }).format(new Date())) % 24;
    }
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    setText('dashboardGreeting', `Welcome, ${fullName}! 👋`);
    setText('dashboardTimeGreeting', `${greeting}! Let’s organise what matters today.`);
    setText('profileIdentityName', fullName);
    setText('profileDropdownName', fullName);
    setText('profileDropdownEmail', email);
    for (const id of ['profileAvatar']) {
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

  async function selectProfilePhoto(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      input.value = '';
      return notify('Choose a JPG, JPEG, PNG, or WebP profile photo.');
    }
    if (file.size > 5 * 1024 * 1024) {
      input.value = '';
      return notify('Choose a profile photo no larger than 5 MB.');
    }
    try {
      const originalPhoto = await readProfilePhoto(file);
      setProfileForm((previous) => ({ ...previous, profilePhoto: originalPhoto }));
      updateProfileDisplay(profileForm.fullName, originalPhoto);
      setPhotoStatus('Profile photo uploaded. Click Save Profile to save it.');
      try {
        const resizedPhoto = await resizeProfilePhoto(file);
        setProfileForm((previous) => ({ ...previous, profilePhoto: resizedPhoto }));
        updateProfileDisplay(profileForm.fullName, resizedPhoto);
      } catch (error) {
        console.warn('Using the original profile image because it could not be resized.', error);
      }
      setPhotoStatus('Profile photo uploaded. Click Save Profile to save it.');
      input.value = '';
      notify('Profile photo uploaded. Click Save Profile to save it.');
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
    row.className = 'task task-grid task-grid-row';
    row.dataset.taskId = entry.id;
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = entry.status === 'Completed';
    checkbox.disabled = pendingTaskUpdates.current.has(entry.id);
    checkbox.setAttribute('aria-label', `Mark ${entry.title} complete`);
    const checkCell = document.createElement('div');
    checkCell.className = 'task-check-cell';
    checkCell.append(checkbox);
    const body = document.createElement('div');
    body.className = 'task-details';
    const title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = entry.title;
    title.classList.toggle('is-completed', checkbox.checked);
    const meta = document.createElement('div');
    meta.className = 'task-meta';
    meta.textContent = [entry.date ? formatDate(entry.date) : 'No due date', entry.time, entry.type, entry.repeat]
      .filter(Boolean)
      .join(' · ');
    body.append(title, meta);
    const context = document.createElement('span');
    context.className = 'task-context-badge';
    context.textContent = entry.context || 'Personal';
    const priority = document.createElement('span');
    priority.className = priorityClass(entry.priority);
    priority.textContent = entry.priority || 'Medium';
    const state = document.createElement('select');
    state.className = `task-status-select ${statusClass(entry.status).replace('pill ', 'status-')}`;
    state.setAttribute('aria-label', `Status for ${entry.title}`);
    ['Pending', 'In Progress', 'Completed', 'On Hold', 'Cancelled'].forEach((value) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      state.append(option);
    });
    state.value = entry.status || 'Pending';
    state.disabled = pendingTaskUpdates.current.has(entry.id);
    const statusCell = document.createElement('div');
    statusCell.className = 'task-status-cell';
    statusCell.append(state);
    if (entry.isOverdue) {
      const overdue = document.createElement('span');
      overdue.className = 'pill red task-overdue-badge';
      overdue.textContent = 'Overdue';
      statusCell.append(overdue);
    }
    const actions = document.createElement('div');
    actions.className = 'task-grid-actions';
    actions.append(actionButton('Edit', 'edit', 'tasks', entry.id), actionButton('Delete', 'delete', 'tasks', entry.id));
    row.append(checkCell, body, context, priority, statusCell, actions);

    checkbox.addEventListener('change', async (event) => {
      const nextStatus = checkbox.checked ? 'Completed' : 'Pending';
      await saveTaskStatus(entry.id, nextStatus, entry.status || 'Pending', event.currentTarget);
    });
    state.addEventListener('change', async (event) => {
      await saveTaskStatus(entry.id, event.currentTarget.value, entry.status || 'Pending', event.currentTarget);
    });
    return row;
  }

  async function saveTaskStatus(id, nextStatus, previousStatus, control) {
    const persistedStatus = entriesRef.current.tasks.find((task) => task.id === id)?.status || previousStatus;
    if (pendingTaskUpdates.current.has(id)) {
      if (control.type === 'checkbox') control.checked = persistedStatus === 'Completed';
      else control.value = persistedStatus;
      return;
    }
    pendingTaskUpdates.current.add(id);
    document.querySelectorAll('.task-grid-row[data-task-id]').forEach((row) => {
      if (row.dataset.taskId !== id) return;
      row.querySelectorAll('input[type="checkbox"], .task-status-select').forEach((item) => { item.disabled = true; });
    });
    const saved = await updateEntry('tasks', id, { status: nextStatus });
    if (!saved) {
      pendingTaskUpdates.current.delete(id);
      syncTaskStatus(id, persistedStatus);
      return;
    }
    syncTaskStatus(id, saved.status);
    updateSummary(entriesRef.current);
    renderDashboardTasks();
    notify(`Responsibility marked ${saved.status.toLowerCase()}.`);
    await loadPlanner();
    pendingTaskUpdates.current.delete(id);
    syncTaskStatus(id, saved.status);
    await refreshTaskFilterIfActive();
  }

  function syncTaskStatus(id, status) {
    document.querySelectorAll('.task-grid-row[data-task-id]').forEach((row) => {
      if (row.dataset.taskId !== id) return;
      const checkbox = row.querySelector('input[type="checkbox"]');
      const select = row.querySelector('.task-status-select');
      const title = row.querySelector('.task-title');
      if (checkbox) {
        checkbox.checked = status === 'Completed';
        checkbox.disabled = pendingTaskUpdates.current.has(id);
      }
      if (select) {
        select.value = status;
        select.disabled = pendingTaskUpdates.current.has(id);
        select.className = `task-status-select ${statusClass(status).replace('pill ', 'status-')}`;
      }
      title?.classList.toggle('is-completed', status === 'Completed');
    });
  }

  function renderTask(entry) {
    const list = document.getElementById('responsibilityRows');
    removeEmpty(list);
    list?.append(createTaskRow(entry));
    appendCalendarItem(entry.title, entry.date, entry.context, 'Task');
    appendUpcomingItem(entry.title, entry.date, entry.context, 'Task');
  }

  function contextMatches(entry) {
    return dashboardContextFilter.current === 'All' || (entry.context || 'Personal') === dashboardContextFilter.current;
  }

  function renderDashboardTasks() {
    const dashboard = document.getElementById('dashboardTasks');
    if (!dashboard) return;
    dashboard.replaceChildren();
    dashboard.classList.remove('empty');
    const tasks = entriesRef.current.tasks.filter((entry) => (
      entry.date === todayString()
      && !['Completed', 'Cancelled'].includes(entry.status)
      && contextMatches(entry)
    ));
    if (!tasks.length) {
      dashboard.classList.add('empty');
      dashboard.textContent = 'No responsibilities match this context for today.';
      return;
    }
    tasks.forEach((entry) => dashboard.append(createTaskRow(entry)));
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
        badge.className = statusBadgeClass(status);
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
      [statusBadgeClass(entry.status), entry.status],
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
    const reportTasks = entries.tasks.filter(contextMatches);
    const reportBills = entries.bills.filter(contextMatches);
    const overdueTasks = reportTasks.filter((entry) => !['Completed', 'Cancelled'].includes(entry.status) && entry.date && entry.date < today);
    const overdueBills = reportBills.filter((entry) => entry.status !== 'Paid' && entry.date < today);
    const overdueCount = overdueTasks.length + overdueBills.length;
    const todayTasks = reportTasks.filter((entry) => !['Completed', 'Cancelled'].includes(entry.status) && entry.date === today);
    const completed = reportTasks.filter((entry) => entry.status === 'Completed').length;
    const pending = entries.tasks.filter((entry) => !['Completed', 'Cancelled'].includes(entry.status)).length;
    setText('todayCount', todayTasks.length.toString().padStart(2, '0'));
    setText('completedCount', completed.toString().padStart(2, '0'));
    setText('overdueCount', overdueCount.toString().padStart(2, '0'));
    setText('overdueLabel', overdueCount);
    setText('overdueMessage', overdueCount ? 'Some responsibilities need your attention.' : 'No overdue responsibilities.');
    setText('billCount', reportBills.filter((entry) => entry.status !== 'Paid').length.toString().padStart(2, '0'));
    setText('createdCount', entries.tasks.length.toString().padStart(2, '0'));
    setText('progressCompletedCount', completed.toString().padStart(2, '0'));
    setText('pendingCount', pending.toString().padStart(2, '0'));
    const allOverdueCount = entries.tasks.filter((entry) => !['Completed', 'Cancelled'].includes(entry.status) && entry.date && entry.date < today).length
      + entries.bills.filter((entry) => entry.status !== 'Paid' && entry.date < today).length;
    setText('progressOverdueCount', allOverdueCount.toString().padStart(2, '0'));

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
    renderDashboardTasks();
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
    badge.className = 'pill green status-pill';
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
    let fields;
    let submit;
    if (resource === 'tasks' || resource === 'responsibilities') {
      fields = [
        { name: 'title', label: 'Responsibility title', value: item.title, required: true, maxLength: 200 },
        { name: 'description', label: 'Description / notes', type: 'textarea', value: item.notes || '', maxLength: 5000 },
        { name: 'context', label: 'Context', type: 'select', value: item.context || 'Personal', options: ['Personal', 'Home', 'Study', 'Work', 'Family'] },
        { name: 'type', label: 'Responsibility type', type: 'select', value: item.type || 'Task', options: ['Task', 'Bill', 'Renewal', 'Event', 'Important date', 'Routine', 'Follow-up', 'List item'] },
        { name: 'owner', label: 'Owner', value: item.owner || 'Me', maxLength: 120 },
        { name: 'date', label: 'Due date', type: 'date', value: item.date || '' },
        { name: 'time', label: 'Due time', type: 'time', value: item.time || '' },
        { name: 'priority', label: 'Priority', type: 'select', value: item.priority || 'Medium', options: ['Low', 'Medium', 'High'] },
        { name: 'status', label: 'Status', type: 'select', value: item.status || 'Pending', options: ['Pending', 'In Progress', 'Completed', 'On Hold', 'Cancelled'] },
        { name: 'repeat', label: 'Repeat', type: 'select', value: item.repeat || 'Never', options: ['Never', 'Daily', 'Weekly', 'Monthly', 'Quarterly', 'Half-yearly', 'Yearly', 'Custom'] },
        { name: 'reminder', label: 'Reminder', type: 'select', value: item.reminder || 'At due time', options: ['At due time', '5 minutes before', '15 minutes before', '1 hour before', '1 day before', '2 days before', '7 days before', 'Custom', 'No reminder'] },
      ];
      submit = async ({ title, description, context, type, owner, date, time, priority, status, repeat, reminder }) => {
        if (!await updateEntry('tasks', id, {
          ...item,
          title: title.trim(),
          notes: description.trim(),
          context,
          type,
          owner: owner.trim(),
          date,
          time,
          priority,
          status,
          repeat,
          reminder,
        })) throw new Error('Changes were not saved.');
      };
    } else if (resource === 'bills') {
      fields = [
        { name: 'title', label: 'Bill or renewal name', value: item.title, required: true, maxLength: 200 },
        { name: 'amount', label: 'Amount', type: 'number', value: item.amount ?? 0, required: true, min: 0, step: '0.01' },
        { name: 'date', label: 'Due date', type: 'date', value: item.date || dateOnly(item.dueDate), required: true },
      ];
      submit = async ({ title, amount, date }) => {
        if (!await updateEntry('bills', id, { ...item, title: title.trim(), amount: Number(amount), date })) throw new Error('Changes were not saved.');
      };
    } else if (resource === 'dates' || resource === 'important_dates') {
      fields = [
        { name: 'title', label: 'Important date title', value: item.title, required: true, maxLength: 200 },
        { name: 'date', label: 'Date', type: 'date', value: item.date || dateOnly(item.date), required: true },
      ];
      submit = async ({ title, date }) => {
        if (!await updateEntry('dates', id, { ...item, title: title.trim(), date })) throw new Error('Changes were not saved.');
      };
    } else if (resource === 'lists') {
      const currentItems = item.items.map((listItem) => `${listItem.completed ? '[x] ' : ''}${listItem.title}`).join('\n');
      fields = [
        { name: 'title', label: 'List name', value: item.title, required: true, maxLength: 200 },
        { name: 'items', label: 'Items, one per line (prefix completed items with [x])', type: 'textarea', value: currentItems },
      ];
      submit = async ({ title, items: editedItems }) => {
        const oldItems = new Map(item.items.map((listItem) => [listItem.title, listItem.completed]));
        const items = editedItems.split(/\r?\n/).map((text) => {
          const completed = /^\s*\[x\]\s*/i.test(text);
          const itemTitle = text.replace(/^\s*\[x\]\s*/i, '').trim();
          return itemTitle ? { title: itemTitle, completed: oldItems.has(itemTitle) ? oldItems.get(itemTitle) : completed } : null;
        }).filter(Boolean);
        if (!await updateEntry('lists', id, { ...item, title: title.trim(), items })) throw new Error('Changes were not saved.');
      };
    } else if (resource === 'transactions') {
      fields = [
        { name: 'party', label: 'Client, vendor or payee', value: item.party, required: true, maxLength: 200 },
        { name: 'amount', label: 'Amount', type: 'number', value: item.amount, required: true, min: 0.01, step: '0.01' },
        { name: 'date', label: 'Expected receipt / payment date', type: 'date', value: item.date, required: true },
      ];
      submit = async ({ party, amount, date }) => {
        if (!await updateEntry('transactions', id, { ...item, party: party.trim(), amount: Number(amount), date })) throw new Error('Changes were not saved.');
      };
    } else {
      fields = [{ name: 'name', label: 'Name', value: item.name, required: true, maxLength: 160 }];
      if (resource === 'companies') fields.push({ name: 'legalName', label: 'Legal name', value: item.legalName || '', maxLength: 200 });
      if (resource === 'bank_accounts') {
        fields.push({ name: 'institution', label: 'Institution', value: item.institution || '', maxLength: 160 });
        fields.push({ name: 'last4', label: 'Last four digits', value: item.last4 || '', maxLength: 4, pattern: '[0-9]{4}' });
      }
      submit = async (values) => {
        const update = { name: values.name.trim() };
        if (resource === 'companies') update.legalName = values.legalName.trim();
        if (resource === 'businesses') update.company = item.company?._id || item.company;
        if (resource === 'bank_accounts') {
          update.institution = values.institution.trim();
          update.last4 = values.last4 || undefined;
        }
        await api.update(endpoint, id, update);
      };
    }
    openDialog({
      title: 'Edit record',
      fields,
      submitLabel: 'Save changes',
      onSubmit: async (values) => {
        await submit(values);
        notify('Changes saved.');
        await loadPlanner();
        if (resource === 'tasks' || resource === 'responsibilities') await refreshTaskFilterIfActive();
      },
    });
  }

  async function deleteRecord(resource, id) {
    const labels = { tasks: 'responsibility', responsibilities: 'responsibility', bills: 'bill', dates: 'important date', important_dates: 'important date', lists: 'list', transactions: 'transaction', companies: 'company', businesses: 'business', bank_accounts: 'bank account', family_groups: 'family group' };
    const endpoint = resource === 'tasks' ? 'responsibilities' : resource === 'dates' ? 'important_dates' : resource;
    openDialog({
      title: `Delete ${labels[resource] || 'record'}?`,
      message: 'This action cannot be undone.',
      submitLabel: 'Delete',
      destructive: true,
      onSubmit: async () => {
        await api.remove(endpoint, id);
        notify('Record deleted.');
        await loadPlanner();
        if (resource === 'tasks' || resource === 'responsibilities') await refreshTaskFilterIfActive();
      },
    });
  }

  async function saveProfile() {
    const fullName = profileForm.fullName.trim();
    const mobileNumber = profileForm.mobileNumber.trim();
    if (!fullName || fullName.length > 120) throw new Error('Enter a name between 1 and 120 characters.');
    if (mobileNumber.length > 40) throw new Error('Mobile number must be 40 characters or fewer.');
    const profile = await api.updateProfile({
      fullName,
      mobileNumber,
      timezone: profileForm.timezone,
      profilePhoto: profileForm.profilePhoto,
    });
    applyProfile(profile);
    setPhotoStatus(profileForm.profilePhoto ? 'Profile photo saved.' : '');
    notify('Profile updated successfully.');
    navigate('/profile');
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    try {
      await saveProfile();
    } catch (error) {
      console.error('Unable to update profile.', error);
      notify(error.name === 'ApiConnectionError'
        ? `Unable to connect to the planner API: ${error.message}`
        : `Unable to update profile: ${error.message}`);
    }
  }

  function removeProfilePhoto() {
    setProfileForm((previous) => ({ ...previous, profilePhoto: '' }));
    updateProfileDisplay(profileForm.fullName, '');
    setPhotoStatus('Profile photo removed. Save your profile to apply this change.');
  }

  function cancelProfileEdit() {
    if (profileData) applyProfile(profileData);
    navigate('/profile');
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
      await api.auth.logout();
      initialized.current = false;
      dashboardContextFilter.current = 'All';
      entriesRef.current = emptyEntries();
      setProfileData(null);
      setProfileForm({ fullName: '', email: '', mobileNumber: '', profilePhoto: '', timezone: 'Asia/Kolkata' });
      setProfilePhotoStatus('');
      setSettingsFormMount(null);
      setUser(null);
      setLoggedIn(false);
      navigate('/login', { replace: true });
      return;
    }
    if (action === 'toggle-profile-menu') {
      const menu = document.getElementById('profileDropdown');
      const open = menu?.classList.toggle('is-open');
      button.closest('.profile-menu')?.classList.toggle('is-open', Boolean(open));
      button.setAttribute('aria-expanded', String(Boolean(open)));
      return;
    }
    if (action === 'view-profile') {
      closeProfileMenu();
      navigate('/profile');
      return;
    }
    if (action === 'edit-profile' || action === 'open-settings') {
      closeProfileMenu();
      if (location.pathname === '/settings') showPage('settings');
      else navigate('/settings');
      return;
    }
    if (action === 'demo-password-info') {
      openDialog({
        title: 'Change password',
        fields: [
          { name: 'currentPassword', label: 'Current password', type: 'password', required: true },
          { name: 'password', label: 'New password', type: 'password', required: true, minLength: 8, maxLength: 128 },
          { name: 'confirmPassword', label: 'Confirm new password', type: 'password', required: true, minLength: 8, maxLength: 128 },
        ],
        submitLabel: 'Change password',
        onSubmit: async ({ currentPassword, password, confirmPassword }) => {
          if (password !== confirmPassword) throw new Error('The passwords do not match.');
          await api.auth.changePassword(currentPassword, password);
          notify('Password changed successfully.');
        },
      });
      return;
    }
    if (action === 'demo-delete-info') {
      openDialog({
        title: 'Delete account',
        message: 'This permanently deletes your account and all planner records belonging to it.',
        fields: [{ name: 'currentPassword', label: 'Confirm with your password', type: 'password', required: true }],
        submitLabel: 'Delete account',
        destructive: true,
        onSubmit: async ({ currentPassword }) => {
          await api.auth.deleteAccount(currentPassword);
          dashboardContextFilter.current = 'All';
          setProfileData(null);
          setProfileForm({ fullName: '', email: '', mobileNumber: '', profilePhoto: '', timezone: 'Asia/Kolkata' });
          setProfilePhotoStatus('');
          setSettingsFormMount(null);
          setUser(null);
          setLoggedIn(false);
          initialized.current = false;
          entriesRef.current = emptyEntries();
          navigate('/login', { replace: true });
        },
      });
      return;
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
      const collections = ['responsibilities', 'categories', 'bills', 'companies', 'businesses', 'bank_accounts', 'transactions', 'important_dates', 'lists', 'reminders', 'notifications', 'activity_history', 'weekly_reviews', 'family_groups', 'settings'];
      const records = await Promise.all(collections.map(async (collection) => [collection, await api.list(collection)]));
      records.push(['profile', await api.profile()]);
      const blob = new Blob([JSON.stringify(Object.fromEntries(records), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `smart-life-planner-${todayString()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      return notify('Your planner data export was downloaded.');
    }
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
      openDialog({
        title: 'Create family group',
        fields: [{ name: 'name', label: 'Group name', required: true, maxLength: 160 }],
        submitLabel: 'Create group',
        onSubmit: async ({ name }) => {
          await api.create('family_groups', { name: name.trim(), members: [] });
          await loadPlanner();
          notify('Family group created for this local demonstration.');
        },
      });
      return;
    }
    if (action === 'add-family-member') {
      const groupId = button.dataset.entryId;
      openDialog({
        title: 'Add family member',
        fields: [
          { name: 'name', label: 'Member name', required: true, maxLength: 120 },
          { name: 'email', label: 'Member email (optional)', type: 'email', maxLength: 254 },
          { name: 'permission', label: 'Permission', type: 'select', value: 'View', options: ['View', 'Edit'] },
        ],
        submitLabel: 'Add member',
        onSubmit: async ({ name, email, permission }) => {
          const group = await api.get('family_groups', groupId);
          await api.update('family_groups', group._id, { members: [...group.members, { name: name.trim(), email, permission }] });
          await loadPlanner();
          notify('Family member added.');
        },
      });
      return;
    }
    if (action === 'change-family-permission' || action === 'remove-family-member') {
      const family = await api.get('family_groups', button.dataset.entryId);
      const index = Number(button.dataset.memberIndex);
      if (!Number.isInteger(index) || !family.members[index]) return;
      const members = [...family.members];
      if (action === 'remove-family-member') {
        openDialog({
          title: `Remove ${members[index].name}?`,
          message: 'This member will be removed from the local family group.',
          submitLabel: 'Remove member',
          destructive: true,
          onSubmit: async () => {
            members.splice(index, 1);
            await api.update('family_groups', family._id, { members });
            await loadPlanner();
            notify('Member removed.');
          },
        });
        return;
      } else {
        openDialog({
          title: `Update ${members[index].name}`,
          fields: [{ name: 'permission', label: 'Permission', type: 'select', value: members[index].permission, options: ['View', 'Edit'] }],
          submitLabel: 'Save permission',
          onSubmit: async ({ permission }) => {
            members[index] = { ...members[index], permission };
            await api.update('family_groups', family._id, { members });
            await loadPlanner();
            notify('Member permission updated.');
          },
        });
        return;
      }
    }
    if (action === 'edit') return editRecord(button.dataset.resource, button.dataset.entryId);
    if (action === 'delete') return deleteRecord(button.dataset.resource, button.dataset.entryId);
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
    const app = target.closest('.app');
    if (app?.classList.contains('sidebar-open') && !target.closest('.sidebar') && !target.closest('.sidebar-toggle')) {
      app.classList.remove('sidebar-open');
      const toggle = app.querySelector('.sidebar-toggle');
      toggle?.setAttribute('aria-expanded', 'false');
    }
    if (!target.closest('.profile-menu')) {
      closeProfileMenu();
    }
    const button = target.closest('button');
    if (!button) return;
    if (button.dataset.dashboardContext) {
      dashboardContextFilter.current = button.dataset.dashboardContext;
      document.querySelectorAll('.dashboard-context-filters [data-dashboard-context]').forEach((filter) => {
        filter.classList.toggle('selected', filter === button);
      });
      updateSummary(entriesRef.current);
      renderDashboardTasks();
      renderUpcomingRecords();
      return;
    }
    if (button.dataset.action === 'toggle-sidebar') {
      if (!app) return;
      const isMobile = window.matchMedia('(max-width: 900px)').matches;
      const isExpanded = isMobile
        ? app.classList.toggle('sidebar-open')
        : app.classList.toggle('sidebar-collapsed') === false;
      button.setAttribute('aria-expanded', String(isExpanded));
      const label = isMobile
        ? (isExpanded ? 'Close navigation' : 'Open navigation')
        : (isExpanded ? 'Collapse sidebar' : 'Expand sidebar');
      button.setAttribute('aria-label', label);
      button.title = label;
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
      const destination = document.getElementById(button.dataset.scrollTo);
      destination?.scrollIntoView({ behavior: 'smooth' });
      if (destination instanceof HTMLTextAreaElement || destination instanceof HTMLInputElement) destination.focus();
      return;
    }
    if (button.dataset.page) {
      showPage(button.dataset.page);
      app?.classList.remove('sidebar-open');
      app?.querySelector('.sidebar-toggle')?.setAttribute('aria-expanded', 'false');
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

  async function refreshTaskFilterIfActive() {
    if (!document.getElementById('tasks')?.classList.contains('active')) return;
    try {
      await loadTasksFiltered();
    } catch (error) {
      notify(`The task was updated, but the filtered list could not refresh: ${error.message}`);
    }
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
    if (event.target.dataset.calendarFilter) renderCalendarRecords(calendarRecords.current);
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

  async function completeLogin(signedInUser) {
    try {
      const currentUser = signedInUser || (await api.auth.me()).user;
      dashboardContextFilter.current = 'All';
      entriesRef.current = emptyEntries();
      setProfileData(null);
      setProfileForm({ fullName: '', email: '', mobileNumber: '', profilePhoto: '', timezone: 'Asia/Kolkata' });
      setProfilePhotoStatus('');
      setSettingsFormMount(null);
      setUser(currentUser);
      setLoggedIn(true);
      initialized.current = false;
      navigate('/', { replace: true });
    } catch (error) {
      notify(`Unable to restore the account session: ${error.message}`);
    }
  }

  const informationPaths = ['/help', '/contact', '/terms', '/privacy'];
  if (informationPaths.includes(location.pathname)) return <InfoPages path={location.pathname} />;
  if (authLoading) {
    return <main className="session-loading">Connecting to your planner…</main>;
  }
  if (!loggedIn) {
    return <Login onLogin={completeLogin} />;
  }
  if (location.pathname === '/profile') {
    return (
      <ProfilePage
        profile={profileData}
        user={user}
        feedback={feedback}
        onEdit={() => navigate('/settings')}
        onDashboard={() => navigate('/')}
      />
    );
  }

  return (
    <>
      <style>{`${wireframeStyles}
        :root{--ink:var(--text-color);--muted:var(--secondary-text);--line:var(--glass-line);--bg:var(--page-background);--surface:var(--glass-background);--brand:var(--primary);--brand-soft:var(--glass-accent-soft);--green:#18724f;--amber:#96530a;--red:#b42318}
        body{background:linear-gradient(135deg,#F8FAFC 0%,#EFF6FF 50%,#E0E7FF 100%);background-attachment:fixed;color:var(--text-color)}
        .planner-app-root{position:relative;isolation:isolate;min-height:100vh}
        .planner-app-content{position:relative;z-index:1}
        .app{transition:grid-template-columns .22s ease}
        .sidebar{background:linear-gradient(160deg,rgba(15,23,42,.97),rgba(17,35,65,.94));backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);border-color:rgba(191,219,254,.18);color:#f8fafc;box-shadow:8px 0 30px rgba(15,23,42,.16)}
        .sidebar .brand{color:#fff}.sidebar .tagline,.sidebar .nav-label{color:#bfdbfe}
        .sidebar .nav-label{opacity:.72}
        .sidebar .nav button{color:#dbeafe;transition:background-color .18s ease,color .18s ease,border-color .18s ease}
        .sidebar .nav button:hover,.sidebar .nav button.active{background:rgba(37,99,235,.26);color:#bfdbfe}
        .nav .ico{color:#93c5fd}
        .topbar,.mobile-nav{background:rgba(255,255,255,.82);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border-color:var(--glass-border)}
        .topbar{box-shadow:0 8px 28px rgba(30,58,138,.08)}
        .card,.feature,.flow-step{background:rgba(255,255,255,.76);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border-color:var(--glass-border);box-shadow:0 14px 36px rgba(30,58,138,.09);transition:background-color .2s ease,border-color .2s ease,box-shadow .2s ease}
        .card:hover,.feature:hover{box-shadow:0 18px 42px rgba(30,58,138,.13)}
        .btn,.context,.tab,.field input,.field select,.field textarea,.search{background:rgba(255,255,255,.78);border-color:var(--glass-line)}
        .btn.primary{background:linear-gradient(135deg,#3b82f6,#1d4ed8);border-color:var(--primary-hover);color:#fff;box-shadow:0 7px 18px rgba(37,99,235,.2)}
        .btn.primary:hover{background:linear-gradient(135deg,#2563eb,#1d4ed8);box-shadow:0 9px 22px rgba(37,99,235,.26)}
        .page-head h1,.card h2,.card h3{color:var(--heading-color)}
        .planner-feedback{position:fixed;z-index:1000;right:20px;top:20px;max-width:min(420px,calc(100vw - 40px));padding:13px 16px;border:1px solid var(--glass-border);border-radius:13px;background:rgba(255,255,255,.9);backdrop-filter:blur(18px);color:var(--ink);box-shadow:var(--glass-shadow);font-size:13px}
        .session-loading{min-height:100vh;display:grid;place-items:center;background:var(--page-background);color:var(--primary-hover);font:650 16px Inter,system-ui,sans-serif}
        .planner-dialog-backdrop{position:fixed;inset:0;z-index:1200;display:grid;place-items:center;padding:18px;background:rgba(15,23,42,.62);backdrop-filter:blur(8px)}
        .planner-dialog{width:min(100%,480px);max-height:min(90vh,760px);overflow:auto;padding:24px;border:1px solid var(--glass-border);border-radius:20px;background:rgba(255,255,255,.94);box-shadow:0 28px 90px rgba(15,23,42,.24)}
        .planner-dialog h2{margin:0 0 8px;font-size:21px}.planner-dialog-message{margin:0 0 16px;color:#52627b;line-height:1.55;overflow-wrap:anywhere}
        .planner-dialog .field{margin:14px 0}.planner-dialog-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:22px}
        .planner-dialog .btn-danger{background:#b42318;color:#fff;border-color:#b42318}
        .planner-dialog-error{color:#b42318;font-size:13px;margin:12px 0 0}
        .settings a{color:var(--brand)}
        #businessManagement .task-right{flex-direction:row;gap:5px}
        #weeklyCompletion progress{width:min(120px,24vw);accent-color:var(--brand)}
        .profile-identity{display:flex;align-items:center;gap:8px;min-width:0;max-width:210px;padding:4px 9px 4px 4px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-size:13px;font-weight:650;cursor:pointer}
        .profile-menu{position:relative;display:flex;align-items:center}
        .profile-menu-arrow{width:16px;height:16px;flex:0 0 16px;display:flex;align-items:center;justify-content:center;color:var(--muted);transition:transform .2s ease}
        .profile-menu.is-open .profile-menu-arrow{transform:rotate(180deg)}
        .profile-dropdown{position:absolute;top:calc(100% + 12px);right:0;z-index:30;width:260px;display:grid;gap:5px;padding:13px;border:1px solid rgba(255,255,255,.88);border-radius:16px;background:rgba(255,255,255,.94);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);box-shadow:var(--glass-shadow);opacity:0;visibility:hidden;transition:opacity .18s ease,visibility .18s}
        .profile-dropdown.is-open{opacity:1;visibility:visible}
        .profile-dropdown strong,.profile-dropdown small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:2px 8px}
        .profile-dropdown small{color:var(--muted);font-size:12px}
        .profile-dropdown-divider{height:1px;margin:6px 0;background:#dfe6f1}
        .profile-dropdown button{border:0;border-radius:9px;padding:10px 9px;background:transparent;color:var(--ink);text-align:left;font:inherit;font-size:13px}
        .profile-dropdown button:hover{background:#eaf0ff;color:var(--brand)}
        .profile-photo-preview-row{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-top:12px}
        .profile-photo-controls{display:flex;gap:8px;flex-wrap:wrap}
        .profile-settings-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}
        .profile-photo-preview-row [hidden],.profile-photo-controls [hidden]{display:none!important}
        .profile-photo-preview-row .profile-avatar{border:3px solid #ffffffd9;box-shadow:0 8px 20px #2943651a}
        .profile-identity-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .profile-avatar{width:34px;height:34px;flex:0 0 34px;display:grid;place-items:center;overflow:hidden;border-radius:50%;background:var(--brand-soft);color:var(--primary-hover);font-size:12px;font-weight:750}
        .profile-avatar img{width:100%;height:100%;object-fit:cover}
        .profile-avatar-large{width:56px;height:56px;flex-basis:56px;font-size:16px}
        .profile-photo-preview-row{display:flex;align-items:center;gap:12px;margin-top:8px}
        .topbar-leading{display:flex;align-items:center;gap:12px;min-width:0}
        .sidebar-toggle{width:38px;height:38px;display:grid;place-items:center;border:1px solid var(--glass-line);border-radius:11px;background:rgba(255,255,255,.72);color:var(--primary-hover);font-size:18px}
        .sidebar-toggle:hover{background:var(--glass-accent-soft)}
        .app.sidebar-collapsed{grid-template-columns:78px minmax(0,1fr)}
        .app.sidebar-collapsed .sidebar{width:100%;padding-right:9px;padding-left:9px}
        .app.sidebar-collapsed .sidebar .brand{height:30px;font-size:0;text-align:center}
        .app.sidebar-collapsed .sidebar .brand::before{content:'✦';font-size:23px}
        .app.sidebar-collapsed .sidebar .tagline,.app.sidebar-collapsed .sidebar .nav-label,.app.sidebar-collapsed .sidebar .nav-text,.app.sidebar-collapsed .sidebar .nav small{display:none}
        .app.sidebar-collapsed .sidebar .nav button{justify-content:center;padding-right:8px;padding-left:8px}
        .app.sidebar-collapsed .sidebar .nav .ico{width:auto;font-size:18px}
        @media(max-width:900px){.topbar{padding:0 12px}.top-actions{gap:6px}.profile-identity{max-width:180px}}
        @media(max-width:560px){.profile-identity{max-width:42px;padding:4px}.profile-identity-name,.profile-menu-arrow{display:none}.profile-avatar{width:32px;height:32px;flex-basis:32px}.top-actions{gap:6px}.profile-dropdown{right:0;width:min(260px,calc(100vw - 28px))}.profile-photo-controls{width:100%}}
        .planner-app-root{height:100vh;min-height:0;overflow:hidden}
        .planner-app-content{height:100%;min-height:0}
        .planner-app-content .app{width:100%;max-width:none;height:100%;min-height:0;margin:0;grid-template-columns:260px minmax(0,1fr);overflow:hidden}
        .planner-app-content .app.sidebar-collapsed{grid-template-columns:78px minmax(0,1fr)}
        .planner-app-content .sidebar{width:260px;min-width:0;height:100%;max-height:100vh;position:sticky;top:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(191,219,254,.35) transparent}
        .planner-app-content .sidebar::-webkit-scrollbar{width:5px}
        .planner-app-content .sidebar::-webkit-scrollbar-track{background:transparent}
        .planner-app-content .sidebar::-webkit-scrollbar-thumb{border-radius:8px;background:rgba(191,219,254,.35)}
        .planner-app-content .sidebar .nav button{min-height:42px;margin:2px 0}
        .planner-app-content .main{display:grid;grid-template-rows:auto minmax(0,1fr);min-width:0;min-height:0;height:100%;overflow:hidden}
        .planner-app-content .topbar{position:sticky;top:0;min-width:0;width:100%;height:72px;padding:0 24px}
        .planner-app-content .topbar-leading{flex:1;min-width:0}
        .planner-app-content .topbar-title-block{min-width:0}
        .planner-app-content .topbar-title-block>b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .planner-app-content .top-actions{flex:0 0 auto;gap:8px}
        .planner-app-content .top-actions>.btn{height:42px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap}
        .planner-app-content .profile-identity{height:42px}
        .planner-app-content .content{width:100%;max-width:none;min-width:0;min-height:0;margin:0;padding:24px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain}
        .planner-app-content .page-head{align-items:center}
        .planner-app-content .financial-planner-card{display:flex;align-items:center;justify-content:space-between;gap:24px;margin-top:18px;padding:20px}
        .planner-app-content .financial-planner-copy{min-width:0}
        .planner-app-content .financial-planner-copy h2{margin:4px 0 6px}
        .planner-app-content .financial-planner-copy p{margin:0}
        .planner-app-content .financial-planner-card>.btn{flex:0 0 auto}
        .planner-app-content #add .grid.two{align-items:start}
        .planner-app-content #add .stack{align-content:start;gap:16px}
        .planner-app-content .capture-options-card,.planner-app-content .quick-tip-card{height:auto;min-height:0;padding:20px;align-self:start}
        .planner-app-content .capture-options{display:grid;gap:7px;margin-top:18px}
        .planner-app-content .capture-options h3{margin:0 0 3px;color:var(--heading-color)}
        .planner-app-content .capture-option{width:100%;min-height:44px;display:grid;grid-template-columns:24px minmax(0,1fr) auto;align-items:center;gap:10px;padding:9px 11px;border:1px solid var(--glass-line);border-radius:10px;background:rgba(255,255,255,.66);color:var(--text-color);text-align:left}
        .planner-app-content .capture-option:not(:disabled):hover{background:#dbeafe;border-color:var(--primary-light)}
        .planner-app-content .capture-option:disabled{opacity:.62;cursor:not-allowed}
        .planner-app-content .capture-option-icon{width:24px;display:grid;place-items:center;color:var(--primary);font-size:17px}
        .planner-app-content .capture-option-label{min-width:0}
        .planner-app-content .capture-option .pill,.planner-app-content .capture-suggestion .pill{white-space:nowrap}
        .planner-app-content .capture-suggestion{display:inline-flex;align-items:center;gap:8px}
        .planner-app-content .capture-suggestion:disabled{opacity:.65;cursor:not-allowed}
        .planner-app-content .quick-tip-card h3{margin:0 0 8px;color:var(--heading-color)}
        .planner-app-content .quick-tip-card p{margin:0;line-height:1.55}
        .planner-app-content .stats{grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(120px,auto)}
        .planner-app-content .stats>.card{height:100%}
        .planner-app-content .context.selected,.planner-app-content .tab.active{border-color:var(--primary);background:#dbeafe;color:var(--primary)}
        .planner-app-content .btn:hover,.planner-app-content .context:hover,.planner-app-content .tab:hover{border-color:var(--primary-light)}
        .planner-app-content .field input:focus,.planner-app-content .field select:focus,.planner-app-content .field textarea:focus,.planner-app-content .search:focus{border-color:var(--primary-light)}
        .planner-app-content button:focus-visible,.planner-app-content .btn:focus-visible,.planner-app-content .task-status-select:focus-visible{outline-color:var(--primary-light)}
        @media(max-width:1100px){.planner-app-content .stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(max-width:900px){
          .planner-app-content .app{grid-template-columns:minmax(0,1fr)}
          .planner-app-content .app.sidebar-collapsed{grid-template-columns:minmax(0,1fr)}
          .planner-app-content .sidebar{display:block;position:fixed;inset:0 auto 0 0;z-index:30;width:min(260px,86vw);height:100dvh;max-height:100dvh;transform:translateX(-105%);transition:transform .22s ease;box-shadow:12px 0 32px rgba(15,23,42,.24)}
          .planner-app-content .app.sidebar-open .sidebar{transform:translateX(0)}
          .planner-app-content .app.sidebar-open::before{position:fixed;inset:0;z-index:20;background:rgba(15,23,42,.42);content:''}
          .planner-app-content .sidebar-toggle{display:grid;flex:0 0 38px}
          .planner-app-content .main{grid-column:1;grid-row:1}
          .planner-app-content .topbar{height:68px;padding:0 18px}
          .planner-app-content .content{padding:22px 18px calc(88px + env(safe-area-inset-bottom))}
          .planner-app-content .mobile-nav{z-index:15}
        }
        @media(max-width:560px){
          .planner-app-content .topbar{height:60px;padding:0 12px}
          .planner-app-content .topbar .top-sub{display:none}
          .planner-app-content .topbar-leading{gap:8px}
          .planner-app-content .topbar-title-block{font-size:13px}
          .planner-app-content .top-actions{gap:5px}
          .planner-app-content .top-actions>.btn{height:38px;padding:7px 9px;font-size:12px}
          .planner-app-content .top-actions>.notification-button{width:38px;padding:0;font-size:0}
          .planner-app-content .top-actions>.notification-button::before{content:'♧';font-size:17px}
          .planner-app-content .profile-identity{width:38px;height:38px;max-width:38px;padding:3px}
          .planner-app-content .profile-avatar{width:30px;height:30px;flex-basis:30px}
          .planner-app-content .content{padding:18px 14px calc(88px + env(safe-area-inset-bottom))}
          .planner-app-content .stats{grid-template-columns:minmax(0,1fr);grid-auto-rows:auto}
          .planner-app-content .two,.planner-app-content .three,.planner-app-content .feature-grid,.planner-app-content .form-grid{grid-template-columns:minmax(0,1fr)}
          .planner-app-content .full{grid-column:auto}
          .planner-app-content .page-head{align-items:center}
          .planner-app-content .page-head h1{font-size:22px}
          .planner-app-content .page-head .btn{flex:0 0 auto}
          .planner-app-content .financial-planner-card{align-items:stretch;flex-direction:column;gap:12px}
          .planner-app-content .financial-planner-card>.btn{align-self:flex-start}
        }
      `}</style>
      <div className="planner-app-root">
        {feedback && <div className="planner-feedback" role="status">{feedback}</div>}
        <div
          className="planner-app-content"
          data-active-page={activePage}
          onClick={handleClick}
          onInput={handleInput}
          onChange={handleChange}
          onSubmit={handleSubmit}
          dangerouslySetInnerHTML={{ __html: appMarkup }}
        />
      </div>
      {settingsFormMount && createPortal(
        <ProfileSettingsForm
          profile={profileForm}
          photoStatus={profilePhotoStatus}
          photoInputRef={profilePhotoInputRef}
          onChange={(field, value) => setProfileForm((previous) => ({ ...previous, [field]: value }))}
          onPhotoSelect={selectProfilePhoto}
          onPhotoRemove={removeProfilePhoto}
          onSubmit={handleProfileSubmit}
          onCancel={cancelProfileEdit}
        />,
        settingsFormMount,
      )}
      {dialog && (
        <div className="planner-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null); }}>
          <section className="planner-dialog" role="dialog" aria-modal="true" aria-labelledby="plannerDialogTitle">
            <h2 id="plannerDialogTitle">{dialog.title}</h2>
            {dialog.message && <p className="planner-dialog-message">{dialog.message}</p>}
            <form onSubmit={submitDialog}>
              {dialog.fields?.map((field) => (
                <label className="field" key={field.name}>
                  <span>{field.label}</span>
                  {field.type === 'select' ? (
                    <select name={field.name} defaultValue={field.value} required={field.required !== false}>
                      {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  ) : field.type === 'textarea' ? (
                    <textarea name={field.name} defaultValue={field.value} required={field.required} maxLength={field.maxLength} rows={6} />
                  ) : (
                    <input
                      name={field.name}
                      type={field.type || 'text'}
                      defaultValue={field.value}
                      required={field.required}
                      min={field.min}
                      max={field.max}
                      minLength={field.minLength}
                      maxLength={field.maxLength}
                      step={field.step}
                      pattern={field.pattern}
                      autoComplete={field.type === 'password' ? 'current-password' : undefined}
                    />
                  )}
                </label>
              ))}
              {dialogError && <p className="planner-dialog-error" role="alert">{dialogError}</p>}
              <div className="planner-dialog-actions">
                <button className="btn" type="button" onClick={() => setDialog(null)}>Cancel</button>
                <button className={`btn${dialog.destructive ? ' btn-danger' : ' primary'}`} type="submit">{dialog.submitLabel || 'Continue'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}

export default App;
