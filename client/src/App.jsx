import React, { useEffect, useRef, useState } from 'react';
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

const STORAGE_KEY = 'smart-life-planner.entries';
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

function readEntries() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return emptyEntries();
  const entries = JSON.parse(saved);
  if (!entries || entryTypes.some((type) => !Array.isArray(entries[type]))) {
    throw new Error('Saved planner data has an invalid format.');
  }
  return entries;
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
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

function statusClass(status) {
  if (status === 'Paid' || status === 'Received' || status === 'Completed') return 'pill green';
  if (status === 'Overdue') return 'pill red';
  return 'pill amber';
}

function App() {
  const [activePage, setActivePage] = useState('home');
  const moneyFilter = useRef('All');
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    try {
      renderSavedEntries(readEntries());
    } catch (error) {
      console.error('Unable to load saved planner entries.', error);
      window.alert(`Unable to load saved planner data: ${error.message}`);
    }
  }, []);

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

  function persistEntry(type, entry) {
    try {
      const entries = readEntries();
      entries[type].push(entry);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      return true;
    } catch (error) {
      console.error('Unable to save planner entry.', error);
      window.alert(`Unable to save this entry in your browser: ${error.message}`);
      return false;
    }
  }

  function updateEntry(type, id, updates) {
    try {
      const entries = readEntries();
      const entry = entries[type].find((item) => item.id === id);
      if (!entry) throw new Error('The saved entry could not be found.');
      Object.assign(entry, updates);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      return true;
    } catch (error) {
      console.error('Unable to update planner entry.', error);
      window.alert(`Unable to update this entry in your browser: ${error.message}`);
      return false;
    }
  }

  function setProfile(name) {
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
    status.className = 'tiny task-state';
    status.textContent = entry.status;
    right.append(priority, status);
    row.append(right);
    checkbox.addEventListener('change', () => {
      const nextStatus = checkbox.checked ? 'Completed' : 'Pending';
      if (!updateEntry('tasks', entry.id, { status: nextStatus })) {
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
      updateSummary();
    });
    return row;
  }

  function renderTask(entry) {
    const list = document.getElementById('responsibilityRows');
    removeEmpty(list);
    list?.append(createTaskRow(entry));
    if (entry.date === todayString() && entry.status !== 'Completed') {
      const dashboard = document.getElementById('dashboardTasks');
      removeEmpty(dashboard);
      dashboard?.append(createTaskRow(entry));
    }
    appendCalendarItem(entry.title, entry.date, entry.context, 'Task');
    appendUpcomingItem(entry.title, entry.date, entry.context, 'Task');
  }

  function renderBill(entry) {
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
    rows?.append(row);
    appendCalendarItem(entry.title, entry.date, entry.context, 'Bill');
    appendUpcomingItem(entry.title, entry.date, entry.context, 'Bill');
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
      checkbox.addEventListener('change', () => {
        try {
          const entries = readEntries();
          const savedList = entries.lists.find((saved) => saved.id === entry.id);
          if (!savedList) throw new Error('The saved list could not be found.');
          savedList.items[index].completed = checkbox.checked;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
        } catch (error) {
          console.error('Unable to save list item.', error);
          window.alert(`Unable to save this list item: ${error.message}`);
          checkbox.checked = !checkbox.checked;
        }
      });
      line.append(checkbox, document.createTextNode(item.title));
      card.append(line);
    });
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
    rows?.prepend(row);
    refreshMoneyRows();
  }

  function updateSummary(entries = readEntries()) {
    const today = todayString();
    const overdueTasks = entries.tasks.filter((entry) => entry.status !== 'Completed' && entry.date && entry.date < today);
    const overdueBills = entries.bills.filter((entry) => entry.status !== 'Paid' && entry.date < today);
    const overdueCount = overdueTasks.length + overdueBills.length;
    const todayTasks = entries.tasks.filter((entry) => entry.status !== 'Completed' && entry.date === today);
    const completed = entries.tasks.filter((entry) => entry.status === 'Completed').length;
    const pending = entries.tasks.length - completed;
    const setText = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.textContent = String(value);
    };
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
    setText('upcomingBillsTotal', formatMoney(upcomingBills.reduce((sum, entry) => sum + Number(entry.amount || 0), 0)));
    setText('overdueBillsTotal', formatMoney(overdueBills.reduce((sum, entry) => sum + Number(entry.amount || 0), 0)));
    setText('paidBillsTotal', formatMoney(entries.bills.filter((entry) => entry.status === 'Paid').reduce((sum, entry) => sum + Number(entry.amount || 0), 0)));
    setText('renewalsSoonCount', entries.bills.filter((entry) => entry.frequency !== 'One-time' && entry.status !== 'Paid').length);
    setText('expectedInbound', formatMoney(entries.transactions.filter((entry) => entry.direction === 'Inbound' && entry.status !== 'Received').reduce((sum, entry) => sum + entry.amount, 0)));
    setText('plannedOutbound', formatMoney(entries.transactions.filter((entry) => entry.direction === 'Outbound' && entry.status !== 'Paid').reduce((sum, entry) => sum + entry.amount, 0)));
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
          item.append(content);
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
    entries.tasks.forEach(renderTask);
    entries.bills.forEach(renderBill);
    entries.dates.forEach(renderDate);
    entries.lists.forEach(renderList);
    entries.transactions.forEach(createMoneyRow);
    updateSummary(entries);
  }

  function refreshMoneyRows() {
    document.querySelectorAll('#moneyRows tr').forEach((row) => {
      if (row.classList.contains('empty-row')) return;
      row.style.display = moneyFilter.current === 'All' || row.dataset.kind === moneyFilter.current ? '' : 'none';
    });
  }

  function markMoneyDone(button) {
    const row = button.closest('tr');
    if (!row) return;
    const newStatus = row.dataset.kind === 'Inbound' ? 'Received' : 'Paid';
    if (!updateEntry('transactions', row.dataset.entryId, { status: newStatus })) return;
    const badge = document.createElement('span');
    badge.className = 'pill green';
    badge.textContent = `${newStatus} (manual)`;
    row.cells[7].replaceChildren(badge);
    button.disabled = true;
    button.textContent = 'Confirmed';
    updateSummary();
  }

  function handleClick(event) {
    const target = event.target instanceof Element ? event.target : event.target.parentElement;
    const button = target.closest('button');
    if (!button) return;
    if (button.dataset.scrollTo) {
      document.getElementById(button.dataset.scrollTo)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (button.dataset.page) {
      showPage(button.dataset.page);
      return;
    }

    const action = button.dataset.prototypeClick || '';
    const pageMatch = action.match(/^showPage\(['"]([^'"]+)['"]\)/);
    const profileMatch = action.match(/^setProfile\(['"]([^'"]+)['"]\)/);
    if (pageMatch) showPage(pageMatch[1]);
    if (profileMatch) setProfile(profileMatch[1]);
    if (action.includes("getElementById('moneyEntryForm')")) {
      document.getElementById('moneyEntryForm')?.scrollIntoView({ behavior: 'smooth' });
    }
    if (action.includes('markMoneyDone')) markMoneyDone(button);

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
    }
  }

  function handleSubmit(event) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;

    if (form.id === 'responsibilityForm') {
      event.preventDefault();
      const entry = {
        id: makeId(),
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
      };
      if (!entry.title || !persistEntry('tasks', entry)) return;
      renderTask(entry);
      form.reset();
      updateSummary();
      showPage('tasks');
    } else if (form.id === 'billForm') {
      event.preventDefault();
      const entry = {
        id: makeId(),
        title: document.getElementById('billName').value.trim(),
        category: document.getElementById('billCategory').value.trim(),
        amount: Number(document.getElementById('billAmount').value) || 0,
        currency: document.getElementById('billCurrency').value.startsWith('USD') ? 'USD' : 'INR',
        date: document.getElementById('billDate').value,
        context: document.getElementById('billContext').value,
        frequency: document.getElementById('billFrequency').value,
        status: document.getElementById('billStatus').value,
        notes: document.getElementById('billNotes').value.trim(),
      };
      if (!entry.title || !entry.category || !entry.date || !persistEntry('bills', entry)) return;
      renderBill(entry);
      form.reset();
      updateSummary();
    } else if (form.id === 'dateForm') {
      event.preventDefault();
      const entry = {
        id: makeId(),
        title: document.getElementById('dateTitle').value.trim(),
        date: document.getElementById('dateDate').value,
        context: document.getElementById('dateContext').value,
        repeat: document.getElementById('dateRepeat').value,
        reminder: document.getElementById('dateReminder').value,
      };
      if (!entry.title || !entry.date || !persistEntry('dates', entry)) return;
      renderDate(entry);
      form.reset();
    } else if (form.id === 'listForm') {
      event.preventDefault();
      const entry = {
        id: makeId(),
        title: document.getElementById('listTitle').value.trim(),
        context: document.getElementById('listContext').value,
        items: document.getElementById('listItems').value
          .split(/\r?\n/)
          .map((title) => title.trim())
          .filter(Boolean)
          .map((title) => ({ title, completed: false })),
      };
      if (!entry.title || !persistEntry('lists', entry)) return;
      renderList(entry);
      form.reset();
    } else if (form.id === 'moneyForm') {
      event.preventDefault();
      const entry = {
        id: makeId(),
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
      };
      if (!entry.company || !entry.business || !entry.party || !entry.account || !entry.date || !entry.amount) return;
      if (!persistEntry('transactions', entry)) return;
      createMoneyRow(entry);
      form.reset();
      updateSummary();
    }
  }

  return (
    <>
      <style>{wireframeStyles}</style>
      <div
        data-active-page={activePage}
        onClick={handleClick}
        onSubmit={handleSubmit}
        dangerouslySetInnerHTML={{ __html: appMarkup }}
      />
    </>
  );
}

export default App;
