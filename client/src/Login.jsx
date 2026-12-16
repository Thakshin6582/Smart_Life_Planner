import React, { useState } from 'react';
import {
  createLocalAccount,
  isGmailAddress,
  passwordRequirementError,
  verifyLocalAccount,
} from './services/demoAccounts.js';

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
      {visible ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
          <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.2 0 8.6 4.7 9.5 6.2a1.5 1.5 0 0 1 0 1.6 15 15 0 0 1-3.1 3.5M6.2 6.2a15 15 0 0 0-3.7 5 1.5 1.5 0 0 0 0 1.6C3.4 14.3 6.8 19 12 19c.9 0 1.7-.1 2.5-.4" />
        </>
      ) : (
        <>
          <path d="M2.5 12s3.4-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.4 6.5-9.5 6.5S2.5 12 2.5 12Z" />
          <circle cx="12" cy="12" r="2.5" />
        </>
      )}
    </svg>
  );
}

function PasswordField({ label, value, onChange, autoComplete, onBlur }) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="demo-password-field">
      {label}
      <span className="demo-password-input-wrap">
        <input
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          required
          minLength={autoComplete === 'current-password' ? undefined : 8}
          maxLength={autoComplete === 'current-password' ? undefined : 128}
        />
        <button
          className="demo-password-toggle"
          type="button"
          aria-label={visible ? 'Hide password' : 'Show password'}
          title={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible((previous) => !previous)}
        >
          <EyeIcon visible={visible} />
        </button>
      </span>
    </label>
  );
}

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setMessage('');
    setPassword('');
    setConfirmPassword('');
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      if (!isGmailAddress(email)) throw new Error('Use an email address ending in @gmail.com.');

      if (mode === 'login') {
        if (!await verifyLocalAccount(email, password)) throw new Error('Email or password is incorrect. Create an account if this is your first visit.');
        sessionStorage.setItem('smart-life-planner.demo-session', 'account-v2');
        onLogin();
      } else {
        const passwordError = passwordRequirementError(password);
        if (passwordError) throw new Error(passwordError);
        if (password !== confirmPassword) throw new Error('The passwords do not match.');
        await createLocalAccount(email, password);
        setPassword('');
        setConfirmPassword('');
        setMode('login');
        setMessage('Account created in this browser. You can now log in.');
      }
    } catch (submitError) {
      setError(submitError.message || 'Unable to complete this account action.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="demo-login">
      <style>{`
        .demo-login{min-height:100vh;display:grid;place-items:center;padding:24px;background:#f5f7fa;color:#172033;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
        .demo-login-card{width:min(100%,460px);padding:34px;background:#fff;border:1px solid #e1e5ec;border-radius:18px;box-shadow:0 16px 48px #17203312}
        .demo-login-mark{width:46px;height:46px;display:grid;place-items:center;border-radius:13px;background:#3157d5;color:#fff;font-size:23px}
        .demo-login h1{margin:22px 0 7px;font-size:25px}.demo-login p{color:#667085;line-height:1.55}
        .demo-login label{display:grid;gap:7px;margin:17px 0 0;font-size:13px;font-weight:650}
        .demo-login input{width:100%;box-sizing:border-box;border:1px solid #d9dee7;border-radius:10px;padding:12px;background:#fff;color:#172033;font:inherit}
        .demo-login input:focus{outline:2px solid #3157d533;border-color:#3157d5}
        .demo-password-input-wrap{position:relative;display:block}
        .demo-password-input-wrap input{padding-right:46px}
        .demo-password-toggle{position:absolute;right:5px;top:50%;transform:translateY(-50%);width:36px;height:36px;display:grid;place-items:center;border:0!important;border-radius:8px!important;padding:0!important;background:transparent!important;color:#667085!important;cursor:pointer}
        .demo-password-toggle:hover{background:#f1f3f8!important;color:#3157d5!important}
        .demo-login button{border:0;border-radius:10px;padding:12px;background:#3157d5;color:#fff;font:inherit;font-weight:700;cursor:pointer}
        .demo-login button:disabled{opacity:.65;cursor:wait}.demo-login-primary{width:100%;margin-top:22px}
        .demo-login-links{display:flex;justify-content:flex-end;gap:12px;margin-top:16px}
        .demo-login-links button{padding:4px 0;background:transparent;color:#3157d5;font-size:13px}
        .demo-login-error{color:#c0392b!important;font-size:13px}.demo-login-message{color:#247443!important;font-size:13px}
        .demo-login-note{margin-top:18px;padding:12px;border:1px solid #e1e5ec;border-radius:10px;background:#f8f9fc;font-size:12px;color:#667085;line-height:1.5}
        .demo-password-rules{display:grid;gap:7px;margin:14px 0 4px;padding:0;list-style:none;color:#667085;font-size:12px}
        .demo-password-rule{display:flex;align-items:center;gap:9px;min-height:20px;transition:color .22s ease}
        .demo-password-rule-mark{width:17px;height:17px;flex:0 0 17px;display:grid;place-items:center;border:1.5px solid #98a2b3;border-radius:50%;color:transparent;font-size:0;transition:background .22s ease,border-color .22s ease,color .22s ease,transform .28s cubic-bezier(.2,.8,.2,1),border-radius .22s ease}
        .demo-password-rule-mark::before{content:"";width:5px;height:5px;border-radius:50%;background:#98a2b3;transition:opacity .15s ease,transform .2s ease}
        .demo-password-rule.is-valid .demo-password-rule-mark::before{opacity:0;transform:scale(.3)}
        .demo-password-rule-mark svg{width:11px;height:11px;opacity:0;transform:scale(.5);transition:opacity .18s ease,transform .24s cubic-bezier(.2,.8,.2,1)}
        .demo-password-rule.is-valid{color:#16803c}
        .demo-password-rule.is-valid .demo-password-rule-mark{border-color:#20a052;background:#20a052;color:#fff;border-radius:50%;transform:scale(1.04)}
        .demo-password-rule.is-valid .demo-password-rule-mark svg{opacity:1;transform:scale(1)}
      `}</style>
      <section className="demo-login-card">
        <div className="demo-login-mark" aria-hidden="true">⌂</div>
        <h1>{mode === 'login' ? 'Welcome to Smart Life Planner' : 'Create your account'}</h1>
        <p>{mode === 'login' ? 'Sign in with the local account saved in this browser.' : 'Use a Gmail address and create a strong password for this browser.'}</p>

        <form onSubmit={submit}>
          <label>
            Gmail address
            <input
              type="email"
              autoComplete="email"
              pattern="[^@ ]+@gmail[.]com"
              placeholder="name@gmail.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <PasswordField
            label={mode === 'login' ? 'Password' : 'Create password'}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          {mode === 'create' && (
            <>
              <ul className="demo-password-rules" aria-label="Password requirements">
                {passwordRules.map((rule) => {
                  const valid = rule.matches(password);
                  return (
                    <li className={`demo-password-rule${valid ? ' is-valid' : ''}`} key={rule.label} aria-live="polite">
                      <span className="demo-password-rule-mark" aria-hidden="true">
                        {valid
                          ? <svg viewBox="0 0 16 16" fill="none"><path d="m3.3 8.2 3 3 6.4-6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          : null}
                      </span>
                      {rule.label}
                    </li>
                  );
                })}
              </ul>
              <PasswordField
                label="Confirm password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </>
          )}

          {error && <p className="demo-login-error" role="alert">{error}</p>}
          {message && <p className="demo-login-message" role="status">{message}</p>}
          <button className="demo-login-primary" type="submit" disabled={saving}>
            {saving ? 'Please wait…' : mode === 'login' ? 'Continue to planner' : 'Create account'}
          </button>
        </form>

        <div className="demo-login-links">
          <button type="button" onClick={() => switchMode(mode === 'login' ? 'create' : 'login')}>
            {mode === 'login' ? 'Create account' : 'Back to login'}
          </button>
        </div>

        <div className="demo-login-note">
          Accounts stay in this browser&apos;s IndexedDB. Only a salted password verifier is stored; the password is never saved as text or sent to the server. Password recovery is not available, so remember your password. Local demo accounts do not isolate planner data or provide production-grade authentication.
        </div>
      </section>
    </main>
  );
}
