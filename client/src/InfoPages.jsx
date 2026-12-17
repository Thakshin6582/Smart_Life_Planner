import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './services/api.js';

const infoStyles = `
  .info-page{min-height:100vh;display:grid;place-items:center;padding:24px;background:var(--glass-bg);color:var(--glass-ink);font:15px/1.6 Inter,system-ui,sans-serif}
  .info-card{width:min(100%,760px);max-height:calc(100vh - 48px);overflow:auto;padding:clamp(22px,5vw,42px);border:1px solid #ffffffb8;border-radius:22px;background:var(--glass-surface);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);box-shadow:var(--glass-shadow)}
  .info-brand{color:var(--primary-hover);font-weight:800}.info-card h1{margin:18px 0 5px;font-size:clamp(26px,4vw,36px);letter-spacing:-.7px;color:var(--heading-color)}.info-intro{margin:0 0 25px;color:var(--glass-muted)}
  .info-card section{padding:14px 0;border-top:1px solid var(--glass-line)}.info-card h2{margin:0 0 5px;font-size:17px;color:var(--heading-color)}.info-card section p{margin:0;color:var(--text-color)}
  .info-links{display:flex;gap:18px;flex-wrap:wrap;margin-top:24px}.info-links a{color:var(--primary-hover);font-weight:650;text-decoration:none}
  .info-form{display:grid;gap:14px}.info-form label{display:grid;gap:6px;font-size:13px;font-weight:650}.info-form input,.info-form textarea{width:100%;padding:11px 12px;border:1px solid var(--glass-line);border-radius:10px;background:#ffffffa8;color:var(--glass-ink);font:inherit}.info-form input:focus,.info-form textarea:focus{outline:2px solid rgba(37,99,235,.2);border-color:var(--primary)}
  .info-form button{justify-self:start;border:0;border-radius:10px;padding:12px 18px;background:linear-gradient(135deg,#3b82f6,#1d4ed8);color:#fff;font:inherit;font-weight:700;cursor:pointer;transition:background-color .18s ease,border-color .18s ease,box-shadow .18s ease}.info-form button:hover:not(:disabled){background:#1d4ed8}.info-form button:disabled{opacity:.65}.info-error{color:#b42318}.info-success{color:#16734e}
  @media(max-width:520px){.info-page{padding:12px}.info-card{max-height:calc(100vh - 24px);border-radius:16px}}
`;

const pages = {
  '/help': {
    title: 'Help centre',
    intro: 'A quick guide to using Smart Life Planner.',
    sections: [
      ['Organise your day', 'Add responsibilities with due dates, priorities, and recurrence. Use the calendar, lists, and dashboard to review what is coming up.'],
      ['Track money safely', 'Record income, expenses, bills, and renewals. Only enter the account name and optional last four digits; never add a PIN, password, CVV, or full bank-card number.'],
      ['Account and password reset', 'Your password is stored as a one-way hash on the local server. Local demonstration password reset checks the registered email but does not verify ownership, so it must only be enabled for local development.'],
      ['Privacy', 'Planner records are scoped to your account. Family Sharing is a local demonstration feature and does not invite or authenticate other people.'],
    ],
  },
  '/terms': {
    title: 'Terms of service',
    intro: 'Draft terms for this locally operated planner application.',
    sections: [
      ['Use of the application', 'Smart Life Planner is provided as an organisational tool. You are responsible for the accuracy of the information you enter and for keeping your account password private.'],
      ['Local operation', 'The application is intended for local development and personal use. Your server operator controls the MongoDB database, backups, network access, and retention. Do not expose the development server publicly without appropriate security and operational controls.'],
      ['Financial information', 'This application is not a bank, payment processor, tax adviser, or financial adviser. Do not store banking credentials or payment-card secrets. Verify financial records independently.'],
      ['Availability and changes', 'The application is provided without a guarantee of uninterrupted availability. Keep independent backups of information you cannot afford to lose.'],
    ],
  },
  '/privacy': {
    title: 'Privacy policy',
    intro: 'Draft privacy information for the local Smart Life Planner setup.',
    sections: [
      ['Information stored', 'Account name, Gmail address, password hash, profile details, and planner information are stored by the Express server in MongoDB. Session cookies are HTTP-only and contain no password.'],
      ['Purpose', 'Information is used to sign you in, keep planner records scoped to your account, and provide planner features. Passwords are never stored in plain text.'],
      ['Sharing and transmission', 'The local application does not send login credentials by email or SMTP. Support requests you submit are stored in the configured MongoDB database. Family Sharing is a local demonstration feature.'],
      ['Retention and control', 'The database operator controls retention, backups, and deletion. This application does not send information to an external analytics service. Avoid entering sensitive banking credentials.'],
    ],
  },
};

function InformationPage({ path }) {
  const page = pages[path];
  return (
    <main className="info-page">
      <style>{infoStyles}</style>
      <article className="info-card">
        <div className="info-brand">✦ Smart Life Planner</div>
        <h1>{page.title}</h1>
        <p className="info-intro">{page.intro}</p>
        {page.sections.map(([title, text]) => <section key={title}><h2>{title}</h2><p>{text}</p></section>)}
        <div className="info-links"><Link to="/login">Sign in</Link><Link to="/contact">Contact support</Link></div>
      </article>
    </main>
  );
}

function ContactPage() {
  const [values, setValues] = useState({ name: '', email: '', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setFeedback('');
    setError('');
    try {
      const result = await api.submitSupport(values);
      setFeedback(result.message);
      setValues({ name: '', email: '', subject: '', message: '' });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="info-page">
      <style>{infoStyles}</style>
      <article className="info-card">
        <div className="info-brand">✦ Smart Life Planner</div>
        <h1>Contact support</h1>
        <p className="info-intro">Send a support request. It will be saved in the configured MongoDB database; no email service is used.</p>
        <form className="info-form" onSubmit={submit}>
          <label>Name<input value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} required maxLength={120} /></label>
          <label>Email<input type="email" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} required maxLength={254} /></label>
          <label>Subject<input value={values.subject} onChange={(event) => setValues({ ...values, subject: event.target.value })} required maxLength={200} /></label>
          <label>Message<textarea value={values.message} onChange={(event) => setValues({ ...values, message: event.target.value })} required maxLength={5000} rows={6} /></label>
          {error && <p className="info-error" role="alert">{error}</p>}
          {feedback && <p className="info-success" role="status">{feedback}</p>}
          <button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
        </form>
        <div className="info-links"><Link to="/help">Help centre</Link><Link to="/login">Sign in</Link></div>
      </article>
    </main>
  );
}

export default function InfoPages({ path }) {
  return path === '/contact' ? <ContactPage /> : <InformationPage path={path} />;
}
