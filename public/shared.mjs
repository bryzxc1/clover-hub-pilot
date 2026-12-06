// Shared utilities, Theme Manager (iOS Light/Dark), and Crisp SVG Icon Registry (no emoji UI icons)

const ICON_PATHS = {
  clover: '<path d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 1 0 0-8c-2 0-4 1.33-6 4Zm0 0c2.67-2 4-4 4-6a4 4 0 1 0-8 0c0 2 1.33 4 4 6Zm0 0c-2.67 2-4 4-4 6a4 4 0 1 0 8 0c0-2-1.33-4-4-6Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  maximize: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  grid: '<rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
  monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
  edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" x2="12.01" y1="17" y2="17"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  resize: '<path d="M21 15v6h-6"/><path d="M21 21l-9-9"/><path d="M10 21H3v-7"/>',
  grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
  discord: '<path d="M9.5 11.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm5 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"/><path d="M18.9 5.3A15.6 15.6 0 0 0 15 4l-.5 1a14 14 0 0 0-5 0L9 4a15.6 15.6 0 0 0-3.9 1.3C2.6 9 2 12.6 2.3 16.2a16 16 0 0 0 4.8 2.4l1-1.6a10 10 0 0 1-1.6-.8l.4-.3a11.3 11.3 0 0 0 10.2 0l.4.3a10 10 0 0 1-1.6.8l1 1.6a16 16 0 0 0 4.8-2.4c.4-4.2-.6-7.8-2.8-10.9Z"/>',
  facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  messenger: '<path d="M12 2a9.8 9.8 0 0 0-10 9.6c0 2.9 1.4 5.5 3.6 7.2V22l3.3-1.8c1 .3 2 .4 3.1.4a9.8 9.8 0 0 0 10-9.6A9.8 9.8 0 0 0 12 2Z"/><path d="m7.5 13.5 3.2-3.4 2.4 2.3 3.4-2.3-3.2 3.4-2.4-2.3-3.4 2.3Z"/>',
  telegram: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  tiktok: '<path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
};

export function getPlatformIconName(platform) {
  const key = String(platform || '').trim().toLowerCase();
  if (key.includes('discord')) return 'discord';
  if (key.includes('facebook') || key === 'fb') return 'facebook';
  if (key.includes('messenger')) return 'messenger';
  if (key.includes('telegram') || key === 'tg') return 'telegram';
  if (key.includes('tiktok')) return 'tiktok';
  if (key.includes('email') || key.includes('mail')) return 'mail';
  if (key.includes('web') || key.includes('site')) return 'globe';
  return 'message';
}

export function createIcon(name, className = 'icon') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.85');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', className);
  svg.innerHTML = ICON_PATHS[name] || '';
  return svg;
}

export function initThemeToggle(lightBtnId = 'theme-light-btn', darkBtnId = 'theme-dark-btn') {
  const saved = localStorage.getItem('clover_pilot_theme');
  const initial = saved === 'light' || saved === 'dark' ? saved : 'dark';

  const apply = (theme, animate = false) => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', theme);
    localStorage.setItem('clover_pilot_theme', theme);
    const lightBtn = document.getElementById(lightBtnId);
    const darkBtn = document.getElementById(darkBtnId);
    if (lightBtn) lightBtn.setAttribute('aria-pressed', String(theme === 'light'));
    if (darkBtn) darkBtn.setAttribute('aria-pressed', String(theme === 'dark'));
    const singleBtn = document.getElementById('theme-toggle-btn');
    if (singleBtn) {
      singleBtn.setAttribute('aria-pressed', String(theme === 'light'));
      singleBtn.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
      singleBtn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      // Dark mode shows Sun (click for light); Light mode shows Moon (click for dark)
      singleBtn.replaceChildren(createIcon(theme === 'dark' ? 'sun' : 'moon', 'icon theme-icon'));
      if (animate) {
        singleBtn.classList.remove('is-popping');
        void singleBtn.offsetWidth;
        singleBtn.classList.add('is-popping');
      }
    }
  };

  apply(initial, false);

  document.getElementById(lightBtnId)?.addEventListener('click', () => apply('light', true));
  document.getElementById(darkBtnId)?.addEventListener('click', () => apply('dark', true));
  document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    apply(cur === 'dark' ? 'light' : 'dark', true);
  });

  initCursorGlow();
}

export function initCursorGlow() {
  if (document.getElementById('cursor-glow')) return;
  if (window.matchMedia?.('(pointer: coarse)').matches || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const glow = document.createElement('div');
  glow.id = 'cursor-glow';
  glow.className = 'cursor-glow';
  glow.setAttribute('aria-hidden', 'true');

  const ring = document.createElement('div');
  ring.id = 'cursor-ring';
  ring.className = 'cursor-ring';
  ring.setAttribute('aria-hidden', 'true');

  document.body.prepend(glow, ring);

  let targetX = -500;
  let targetY = -500;
  let glowX = -500;
  let glowY = -500;
  let ringX = -500;
  let ringY = -500;
  let visible = false;
  let rafId = 0;

  const INTERACTIVE_SEL = 'a, button, input, select, textarea, summary, [role="button"], .product-card, .sidebar-link, .monitor-card, .filter-pill';

  const tick = () => {
    glowX += (targetX - glowX) * 0.16;
    glowY += (targetY - glowY) * 0.16;
    ringX += (targetX - ringX) * 0.34;
    ringY += (targetY - ringY) * 0.34;

    const ringHalf = ring.classList.contains('is-hover') ? 23 : ring.classList.contains('is-clicking') ? 11 : 15;
    glow.style.transform = `translate3d(${glowX - 210}px, ${glowY - 210}px, 0)`;
    ring.style.transform = `translate3d(${ringX - ringHalf}px, ${ringY - ringHalf}px, 0)`;

    if (Math.abs(targetX - glowX) > 0.35 || Math.abs(targetY - glowY) > 0.35) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        visible = true;
        glowX = targetX;
        glowY = targetY;
        ringX = targetX;
        ringY = targetY;
        glow.classList.add('is-visible');
        ring.classList.add('is-visible');
      }
      const isInteractive = Boolean(e.target?.closest?.(INTERACTIVE_SEL));
      ring.classList.toggle('is-hover', isInteractive);
      if (!rafId) rafId = requestAnimationFrame(tick);
    },
    { passive: true }
  );

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    ring.classList.add('is-clicking');
    if (!rafId) rafId = requestAnimationFrame(tick);
  });

  window.addEventListener('pointerup', () => {
    ring.classList.remove('is-clicking');
    if (!rafId) rafId = requestAnimationFrame(tick);
  });

  document.addEventListener('pointerleave', () => {
    visible = false;
    glow.classList.remove('is-visible');
    ring.classList.remove('is-visible', 'is-hover', 'is-clicking');
  });
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatEndDateTime(endsAtMs) {
  if (!endsAtMs) return '';
  return new Date(endsAtMs).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function toDateTimeLocalValue(ms) {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatRelativeTime(timestampMs, nowMs = Date.now()) {
  if (!timestampMs) return 'Waiting for snapshot…';
  const diffSec = Math.max(0, Math.round((nowMs - timestampMs) / 1000));
  if (diffSec <= 2) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  return `${mins}m ago`;
}

let toastTimer;
export function showToast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  try {
    if (!el.matches(':popover-open')) el.showPopover();
  } catch {
    el.classList.remove('hidden');
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    try {
      if (el.matches(':popover-open')) el.hidePopover();
    } catch {
      el.classList.add('hidden');
    }
  }, 1700);
}

// Syncs aria-invalid and dynamic aria-describedby with CSS :user-invalid (Modern Web Guidance)
export function initAriaValidation(root = document) {
  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.classList.add('visually-hidden');
  document.body.append(announcer);

  let announceTimer;
  let announcedField;
  const flagged = new WeakSet();
  const announced = new WeakSet();

  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => n.replaceWith(`${n.getAttribute('aria-label')}: `));
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const announceError = (el) => {
    const error = document.getElementById(el.dataset.error);
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 500);
  };

  const syncAria = (el, announce = false) => {
    if (!el?.matches?.('input, select, textarea')) return;
    let invalid = false;
    try {
      invalid = el.matches(':user-invalid');
    } catch {
      invalid = el.classList.contains('user-invalid-fallback');
    }
    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  root.querySelectorAll('input, select, textarea').forEach((el) => syncAria(el));
  root.addEventListener('blur', (e) => syncAria(e.target, true), true);
  root.addEventListener('input', (e) => {
    if (e.target.hasAttribute?.('aria-invalid')) syncAria(e.target);
  });
  root.addEventListener('change', (e) => syncAria(e.target, true), true);
  root.addEventListener(
    'invalid',
    (e) => {
      announced.add(e.target);
      syncAria(e.target);
    },
    true
  );
  root.addEventListener(
    'reset',
    (e) => {
      setTimeout(() => [...(e.target.elements || [])].forEach((el) => syncAria(el)));
    },
    true
  );
}
