import { useEffect, useRef, useState } from 'react';
import {
  Home, Search, PenSquare, Vote, BarChart3, Sparkles, UserCircle, ShieldCheck, Menu, X, Moon, Sun, Bell, Trash2,
  Map as MapIcon, Landmark, Languages, Accessibility, Check, MonitorUp, HelpCircle,
} from 'lucide-react';
import { useApp, navigate } from '../lib/store.jsx';
import { Logo, AIStatusBadge } from './ui.jsx';
import { timeAgo } from '../lib/format.js';
import { t, tm, LANGS } from '../lib/i18n.js';
import { moderationQueueCount, load, save, KEYS } from '../lib/storage.js';
import { Tour } from './tour.jsx';

export const NAV = [
  { id: 'home', icon: Home },
  { id: 'explore', icon: Search },
  { id: 'map', icon: MapIcon },
  { id: 'submit', icon: PenSquare },
  { id: 'polls', icon: Vote },
  { id: 'dashboard', icon: BarChart3 },
  { id: 'insights', icon: Sparkles },
  { id: 'activity', icon: UserCircle },
  { id: 'institution', icon: Landmark },
  { id: 'admin', icon: ShieldCheck },
];
const MOBILE_NAV = ['home', 'explore', 'submit', 'map', 'activity'];

/** Small dropdown helper: closes on outside click and Escape. */
function useDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);
  return { open, setOpen, ref };
}

function Notifications() {
  const { notifications, markNotificationsRead, clearNotifications, desktopNotify, enableDesktopNotify, toast } = useApp();
  const { open, setOpen, ref } = useDropdown();
  const unread = notifications.filter((n) => !n.read).length;

  const toggleDesktop = async () => {
    const res = await enableDesktopNotify(!desktopNotify);
    if (res === 'granted') toast(t('notif.desktopOn'));
    else if (res === 'denied') toast(t('notif.desktopDenied'), 'warning');
    else if (res === 'unsupported') toast(t('notif.desktopUnsupported'), 'warning');
  };

  return (
    <div className="dropdown" ref={ref}>
      <button className="icon-btn" aria-label={t('notif.title') + (unread ? ` (${unread})` : '')} aria-expanded={open} onClick={() => { setOpen(!open); if (!open) markNotificationsRead(); }}>
        <Bell size={18} aria-hidden="true" />
        {unread > 0 && <span className="notif-count" aria-hidden="true">{unread}</span>}
      </button>
      {open && (
        <div className="dropdown-panel notif-panel">
          <div className="notif-head">
            <strong>{t('notif.title')}</strong>
            {notifications.length > 0 && <button className="link-btn" onClick={clearNotifications}><Trash2 size={13} aria-hidden="true" /> {t('notif.clear')}</button>}
          </div>
          {notifications.length === 0 ? (
            <p className="muted notif-empty">{t('notif.empty')}</p>
          ) : (
            <ul>
              {notifications.slice(0, 15).map((n) => (
                <li key={n.id} className={n.refId ? 'clickable' : ''}>
                  <button className="notif-item" disabled={!n.refId} onClick={() => { if (n.refId) navigate('proposal', n.refId); setOpen(false); }}>
                    <span>{n.key ? tm(n.key, n.vars) : n.text}</span>
                    <small>{timeAgo(n.date)}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <label className="notif-desktop">
            <input type="checkbox" checked={desktopNotify} onChange={toggleDesktop} />
            <MonitorUp size={15} aria-hidden="true" />
            <span>{t('notif.desktop')}</span>
          </label>
        </div>
      )}
    </div>
  );
}

function LanguageMenu() {
  const { lang, setLang } = useApp();
  const { open, setOpen, ref } = useDropdown();
  const cur = LANGS.find((l) => l.id === lang);
  return (
    <div className="dropdown" ref={ref}>
      <button className="icon-btn lang-btn" aria-label={t('lang.choose')} aria-expanded={open} onClick={() => setOpen(!open)} title={t('lang.choose')}>
        <Languages size={17} aria-hidden="true" /><span>{cur?.short}</span>
      </button>
      {open && (
        <div className="dropdown-panel menu-panel" role="menu">
          {LANGS.map((l) => (
            <button key={l.id} role="menuitemradio" aria-checked={lang === l.id} lang={l.id} className={`menu-item ${lang === l.id ? 'active' : ''}`} onClick={() => { setLang(l.id); setOpen(false); }}>
              <span className="menu-short">{l.short}</span>{l.label}{lang === l.id && <Check size={15} aria-hidden="true" />}
            </button>
          ))}
          <p className="menu-note">{t('lang.note')}</p>
        </div>
      )}
    </div>
  );
}

function AccessibilityMenu() {
  const { a11y, setA11y } = useApp();
  const { open, setOpen, ref } = useDropdown();
  const sizes = [['normal', 'A'], ['large', 'A+'], ['xlarge', 'A++']];
  return (
    <div className="dropdown" ref={ref}>
      <button className="icon-btn" aria-label={t('a11y.title')} aria-expanded={open} onClick={() => setOpen(!open)} title={t('a11y.title')}>
        <Accessibility size={18} aria-hidden="true" />
      </button>
      {open && (
        <div className="dropdown-panel a11y-panel">
          <strong>{t('a11y.title')}</strong>
          <div className="a11y-row">
            <span id="a11y-size">{t('a11y.textSize')}</span>
            <div className="seg" role="radiogroup" aria-labelledby="a11y-size">
              {sizes.map(([id, label]) => (
                <button key={id} role="radio" aria-checked={a11y.text === id} className={a11y.text === id ? 'active' : ''} onClick={() => setA11y({ text: id })}>{label}</button>
              ))}
            </div>
          </div>
          <label className="switch-row">
            <span>{t('a11y.contrast')}<small>{t('a11y.contrastHint')}</small></span>
            <input type="checkbox" role="switch" checked={a11y.contrast} onChange={(e) => setA11y({ contrast: e.target.checked })} />
          </label>
          <label className="switch-row">
            <span>{t('a11y.motion')}<small>{t('a11y.motionHint')}</small></span>
            <input type="checkbox" role="switch" checked={a11y.motion} onChange={(e) => setA11y({ motion: e.target.checked })} />
          </label>
          <button className="link-btn" onClick={() => setA11y({ text: 'normal', contrast: false, motion: false })}>{t('a11y.reset')}</button>
        </div>
      )}
    </div>
  );
}

export function Layout({ children }) {
  const { route, theme, toggleTheme, allProposals } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(() => !load(KEYS.tourDone, false));
  const closeTour = () => { setTourOpen(false); save(KEYS.tourDone, true); };
  useEffect(() => {
    const open = () => setTourOpen(true);
    window.addEventListener('voc:tour', open);
    return () => window.removeEventListener('voc:tour', open);
  }, []);
  const active = route.page === 'proposal' ? 'explore' : route.page;
  const queue = moderationQueueCount(allProposals);

  useEffect(() => setMenuOpen(false), [route]);

  return (
    <div className="app">
      <a className="skip-link" href="#main-content" onClick={(e) => { e.preventDefault(); document.getElementById('main-content')?.focus(); }}>{t('a11y.skip')}</a>
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`} aria-label={t('nav.label')}>
        <a className="brand" href="#/home">
          <Logo size={40} />
          <div>
            <strong>Voice of Cyprus</strong>
            <span>{t('brand.tagline')}</span>
          </div>
        </a>
        <nav>
          {NAV.map((n) => (
            <a key={n.id} href={`#/${n.id}`} className={`nav-item ${active === n.id ? 'active' : ''}`} aria-current={active === n.id ? 'page' : undefined}>
              <n.icon size={18} aria-hidden="true" />
              <span>{t(`nav.${n.id}`)}</span>
              {n.id === 'admin' && queue > 0 && <span className="nav-count" title={t('mod.queueCount', { n: queue })}>{queue}</span>}
            </a>
          ))}
        </nav>
        <div className="sidebar-foot">
          <AIStatusBadge showModel />
          <p>{t('brand.disclaimer')}</p>
        </div>
      </aside>
      {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setMenuOpen(true)} aria-label={t('nav.open')}><Menu size={20} /></button>
          <div className="topbar-title">
            <span className="tb-brand">Voice of Cyprus</span>
            <span className="tb-sub">{t('brand.subtitle')}</span>
          </div>
          <div className="topbar-actions">
            <AIStatusBadge />
            <LanguageMenu />
            <AccessibilityMenu />
            <Notifications />
            <button className="icon-btn" onClick={() => setTourOpen(true)} aria-label={t('tour.open')} title={t('tour.open')}><HelpCircle size={18} /></button>
            <button className="icon-btn" onClick={toggleTheme} aria-label={theme === 'dark' ? t('theme.light') : t('theme.dark')} title={theme === 'dark' ? t('theme.light') : t('theme.dark')}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
          {menuOpen && <button className="icon-btn close-menu" onClick={() => setMenuOpen(false)} aria-label={t('nav.close')}><X size={20} /></button>}
        </header>
        <main className="content" id="main-content" tabIndex={-1}>{children}</main>
        <footer className="footer">
          <span>© Voice of Cyprus · {t('footer.project')} · Your Voice. Your Ideas. Our Future.</span>
          <span>{t('footer.fictional')}</span>
        </footer>
      </div>

      {tourOpen && <Tour onClose={closeTour} />}
      <nav className="bottom-nav" aria-label={t('nav.quick')}>
        {MOBILE_NAV.map((id) => {
          const n = NAV.find((x) => x.id === id);
          return (
            <a key={id} href={`#/${id}`} className={active === id ? 'active' : ''} aria-current={active === id ? 'page' : undefined}>
              <n.icon size={20} aria-hidden="true" />
              <span>{t(`navShort.${id}`)}</span>
            </a>
          );
        })}
      </nav>
    </div>
  );
}
