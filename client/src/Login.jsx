import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from './services/api.js';

const passwordRules = [
  { label: '8–128 characters', matches: (value) => value.length >= 8 && value.length <= 128 },
  { label: 'At least one capital letter', matches: (value) => /[A-Z]/.test(value) },
  { label: 'At least one small letter', matches: (value) => /[a-z]/.test(value) },
  { label: 'At least one number', matches: (value) => /[0-9]/.test(value) },
  { label: 'At least one special character', matches: (value) => /[^A-Za-z0-9\s]/.test(value) },
];

function EyeIcon({ visible }) {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {visible ? <><path d="M3 3l18 18" /><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.2 0 8.6 4.7 9.5 6.2a1.5 1.5 0 0 1 0 1.6 15 15 0 0 1-3.1 3.5M6.2 6.2a15 15 0 0 0-3.7 5 1.5 1.5 0 0 0 0 1.6C3.4 14.3 6.8 19 12 19c.9 0 1.7-.1 2.5-.4" /></>
        : <><path d="M2.5 12s3.4-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.4 6.5-9.5 6.5S2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.5" /></>}
    </svg>
  );
}

function PasswordField({ label, name, value, onChange, autoComplete }) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="demo-password-field">
      {label}
      <span className="demo-password-input-wrap">
        <input name={name} type={visible ? 'text' : 'password'} autoComplete={autoComplete} value={value} onChange={onChange} required maxLength={128} />
        <button className="demo-password-toggle" type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible((previous) => !previous)}>
          <EyeIcon visible={visible} />
        </button>
      </span>
    </label>
  );
}

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [createForm, setCreateForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [recoveryForm, setRecoveryForm] = useState({ email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  function switchMode(nextMode) {
    setMode(nextMode);
    setLoginForm({ email: '', password: '' });
    setCreateForm({ name: '', email: '', password: '', confirmPassword: '' });
    setRecoveryForm({ email: '', password: '', confirmPassword: '' });
    setError('');
    setMessage('');
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    const form = mode === 'login' ? loginForm : mode === 'create' ? createForm : recoveryForm;
    try {
      if (!/^[^\s@]+@gmail\.com$/i.test(form.email.trim())) throw new Error('Use an email address ending in @gmail.com.');
      if (mode === 'login') {
        const result = await api.auth.login(form.email, form.password);
        onLogin(result.user);
      } else if (mode === 'create') {
        if (createForm.password !== createForm.confirmPassword) throw new Error('The passwords do not match.');
        const result = await api.auth.register(createForm.name, createForm.email, createForm.password);
        onLogin(result.user);
      } else {
        if (recoveryForm.password !== recoveryForm.confirmPassword) throw new Error('The passwords do not match.');
        const result = await api.auth.resetPassword(recoveryForm.email, recoveryForm.password, recoveryForm.confirmPassword);
        setMode('login');
        setLoginForm({ email: '', password: '' });
        setCreateForm({ name: '', email: '', password: '', confirmPassword: '' });
        setRecoveryForm({ email: '', password: '', confirmPassword: '' });
        setMessage(result.message || 'Password reset successfully.');
        navigate('/login', { replace: true });
      }
    } catch (submitError) {
      setError(submitError.message || 'Unable to complete this account action.');
    } finally {
      setSaving(false);
    }
  }

  const activePassword = mode === 'login' ? loginForm.password : mode === 'create' ? createForm.password : recoveryForm.password;

  return (
    <main className="demo-login">
      <style>{`
        .demo-login{min-height:100vh;display:grid;place-items:center;padding:24px;background:linear-gradient(135deg,#DBEAFE 0%,#EFF6FF 50%,#E0E7FF 100%);color:var(--text-color);font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
        .demo-login-card{box-sizing:border-box;width:min(100%,460px);padding:34px;background:rgba(255,255,255,.75);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,.72);border-radius:22px;box-shadow:0 24px 64px rgba(30,58,138,.16)}
        .demo-login-mark{width:46px;height:46px;display:grid;place-items:center;border-radius:15px;background:linear-gradient(140deg,#60a5fa,#2563eb);color:#fff;font-size:23px}
        .demo-login h1{margin:22px 0 7px;font-size:25px;color:var(--heading-color)}.demo-login p{color:var(--secondary-text);line-height:1.55}
        .demo-login form{width:100%}.demo-login label{display:grid;gap:7px;margin:17px 0 0;color:var(--text-color);font-size:13px;font-weight:650}
        .demo-login input{width:100%;height:46px;box-sizing:border-box;border:1px solid rgba(100,116,139,.28);border-radius:10px;padding:12px;background:rgba(255,255,255,.88);color:var(--text-color);font:inherit}
        .demo-login input::placeholder{color:var(--secondary-text)}.demo-login input:focus{outline:2px solid rgba(96,165,250,.25);border-color:var(--primary-light)}
        .demo-password-input-wrap{display:grid;width:100%}.demo-password-input-wrap input,.demo-password-toggle{grid-area:1/1}
        .demo-password-input-wrap input{padding-right:48px}
        .demo-password-toggle{z-index:1;align-self:center;justify-self:end;width:36px;height:36px;margin-right:5px;display:grid;place-items:center;border:0!important;border-radius:8px!important;padding:0!important;background:transparent!important;color:var(--secondary-text)!important;cursor:pointer}
        .demo-password-toggle:hover{background:var(--glass-accent-soft)!important;color:var(--primary-hover)!important}
        .demo-login button{border:0;border-radius:10px;padding:12px;background:var(--primary);color:#fff;font:inherit;font-weight:700;cursor:pointer;transition:background-color .18s ease,border-color .18s ease,box-shadow .18s ease}
        .demo-login button:hover:not(:disabled){background:var(--primary-hover)}
        .demo-login button:disabled{opacity:.65;cursor:wait}.demo-login-primary{width:100%;margin-top:22px}
        .demo-login-links{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:16px}
        .demo-login-links button,.demo-login-link{padding:4px 0;background:transparent!important;color:var(--primary-hover)!important;font-size:13px;text-decoration:none}
        .demo-login-error{color:#b42318!important;font-size:13px}.demo-login-message{color:#16734e!important;font-size:13px}
        .demo-password-rules{display:grid;gap:7px;margin:14px 0 4px;padding:0;list-style:none;color:var(--secondary-text);font-size:12px}
        .demo-password-rule{display:flex;align-items:center;gap:9px;min-height:20px;transition:color .22s ease}
        .demo-password-rule-mark{width:17px;height:17px;flex:0 0 17px;display:grid;place-items:center;border:1.5px solid #94a3b8;border-radius:50%;color:transparent;font-size:0;transition:background .22s ease,border-color .22s ease}
        .demo-password-rule-mark::before{content:"";width:5px;height:5px;border-radius:50%;background:#94a3b8;transition:opacity .15s ease}
        .demo-password-rule.is-valid .demo-password-rule-mark::before{opacity:0}
        .demo-password-rule-mark svg{width:11px;height:11px;opacity:0;transition:opacity .18s ease}
        .demo-password-rule.is-valid{color:#16734e}.demo-password-rule.is-valid .demo-password-rule-mark{border-color:#20a052;background:#20a052;color:#fff}
        .demo-password-rule.is-valid .demo-password-rule-mark svg{opacity:1}
        @media(max-width:520px){.demo-login{padding:16px}.demo-login-card{padding:26px 22px}}
        @media(max-width:360px){.demo-login-links{gap:8px}.demo-login-links button,.demo-login-link{font-size:12px}}
      `}</style>
      <section className="demo-login-card">
        <div className="demo-login-mark" aria-hidden="true">⌂</div>
        <>
            <h1>{mode === 'login' ? 'Welcome to Smart Life Planner' : mode === 'create' ? 'Create your account' : 'Reset Password'}</h1>
            <p>{mode === 'login' ? 'Sign in to your personal planner.' : mode === 'create' ? 'Create a private account for your planner.' : 'Reset your password using your registered email address.'}</p>
            <form key={mode} onSubmit={submit}>
              {mode === 'create' && <label>Full name<input name="createName" autoComplete="name" value={createForm.name} onChange={(event) => setCreateForm((previous) => ({ ...previous, name: event.target.value }))} required maxLength={120} /></label>}
              <label>{mode === 'recover' ? 'Registered email address' : 'Gmail address'}<input name={`${mode}Email`} type="email" autoComplete={mode === 'login' ? 'username' : 'email'} placeholder="name@gmail.com" value={mode === 'login' ? loginForm.email : mode === 'create' ? createForm.email : recoveryForm.email} onChange={(event) => {
                const { value } = event.target;
                if (mode === 'login') setLoginForm((previous) => ({ ...previous, email: value }));
                else if (mode === 'create') setCreateForm((previous) => ({ ...previous, email: value }));
                else setRecoveryForm((previous) => ({ ...previous, email: value }));
              }} required /></label>
              <PasswordField
                key={`${mode}-password`}
                name={`${mode}Password`}
                label={mode === 'recover' ? 'New password' : mode === 'create' ? 'Create password' : 'Password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={mode === 'login' ? loginForm.password : mode === 'create' ? createForm.password : recoveryForm.password}
                onChange={(event) => {
                  const { value } = event.target;
                  if (mode === 'login') setLoginForm((previous) => ({ ...previous, password: value }));
                  else if (mode === 'create') setCreateForm((previous) => ({ ...previous, password: value }));
                  else setRecoveryForm((previous) => ({ ...previous, password: value }));
                }}
              />
              {(mode === 'create' || mode === 'recover') && (
                <>
                  <ul className="demo-password-rules" aria-label="Password requirements">
                    {passwordRules.map((rule) => {
                      const valid = rule.matches(activePassword);
                      return <li className={`demo-password-rule${valid ? ' is-valid' : ''}`} key={rule.label} aria-live="polite"><span className="demo-password-rule-mark" aria-hidden="true">{valid && <svg viewBox="0 0 16 16" fill="none"><path d="m3.3 8.2 3 3 6.4-6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}</span>{rule.label}</li>;
                    })}
                  </ul>
                  <PasswordField
                    key={`${mode}-confirm-password`}
                    name={`${mode}ConfirmPassword`}
                    label="Confirm password"
                    autoComplete="new-password"
                    value={mode === 'create' ? createForm.confirmPassword : recoveryForm.confirmPassword}
                    onChange={(event) => {
                      const { value } = event.target;
                      if (mode === 'create') setCreateForm((previous) => ({ ...previous, confirmPassword: value }));
                      else setRecoveryForm((previous) => ({ ...previous, confirmPassword: value }));
                    }}
                  />
                </>
              )}
              {error && <p className="demo-login-error" role="alert">{error}</p>}
              {message && <p className="demo-login-message" role="status">{message}</p>}
              <button className="demo-login-primary" type="submit" disabled={saving}>{saving ? 'Please wait…' : mode === 'login' ? 'Continue to planner' : mode === 'create' ? 'Create account' : 'Reset Password'}</button>
            </form>
            <div className="demo-login-links">
              {mode === 'recover' ? (
                <button type="button" onClick={() => switchMode('login')}>Back to Login</button>
              ) : (
                <>
                  <button type="button" onClick={() => switchMode(mode === 'login' ? 'create' : 'login')}>{mode === 'login' ? 'Create account' : 'Back to login'}</button>
                  {mode === 'login' && <button type="button" onClick={() => switchMode('recover')}>Forgot Password?</button>}
                  {mode === 'create' && <Link className="demo-login-link" to="/help">Help centre</Link>}
                </>
              )}
            </div>
        </>
      </section>
    </main>
  );
}
