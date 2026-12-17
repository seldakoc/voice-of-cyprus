import { useState } from 'react';
import { Lock, LogIn, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../lib/store.jsx';
import { Notice } from './ui.jsx';
import { t } from '../lib/i18n.js';

// DEMO ONLY. This password is checked in the browser, so it is not real security:
// it shows where a real login (e.g. e-government accounts) would sit in a production system.
export const DEMO_PASSWORD = 'demo2026';
export const checkDemoPassword = (value) => String(value || '').trim() === DEMO_PASSWORD;

/** Password input with show/hide toggle. */
export function PasswordField({ id, value, onChange, error }) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{t('lock.password')}</label>
      <div className="password-input">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          autoComplete="current-password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
        />
        <button type="button" className="icon-btn sm" onClick={() => setShow(!show)} aria-label={show ? t('lock.hide') : t('lock.show')}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {error && <span className="error" id={`${id}-err`} role="alert">{error}</span>}
    </div>
  );
}

/** Full-page lock card for a protected area such as the admin panel. */
export function LockCard({ area, title, text }) {
  const { unlock } = useApp();
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (checkDemoPassword(pw)) unlock(area);
    else setError(t('lock.wrong'));
  };
  return (
    <form className="card inst-signin" onSubmit={submit}>
      <div className="inst-signin-icon" aria-hidden="true"><Lock size={26} /></div>
      <h2>{title}</h2>
      <p className="muted">{text}</p>
      <PasswordField id={`pw-${area}`} value={pw} onChange={(v) => { setPw(v); setError(''); }} error={error} />
      <button type="submit" className="btn btn-primary btn-lg" disabled={!pw}><LogIn size={18} aria-hidden="true" /> {t('lock.enter')}</button>
      <Notice type="warning">{t('lock.demoNote')}</Notice>
    </form>
  );
}
