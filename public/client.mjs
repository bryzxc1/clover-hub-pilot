import {
  createIcon,
  formatClock,
  formatEndDateTime,
  formatRelativeTime,
  getPlatformIconName,
  initAriaValidation,
  initThemeToggle,
  showToast,
} from '/shared.mjs';

initThemeToggle();
initAriaValidation();

const DEFAULT_CARD_WIDTH = 420;
const MIN_CARD_WIDTH = 240;
const MAX_CARD_WIDTH = 960;
const VALID_FPS = ['1', '5', '15', '30', '60', '120'];

const headerClientsCount = document.getElementById('header-clients-count');
const headerInstancesCount = document.getElementById('header-instances-count');
const headerAgentDot = document.getElementById('header-agent-dot');
const showcaseSummaryText = document.getElementById('showcase-summary-text');
const showcaseGrid = document.getElementById('showcase-grid');

const entryView = document.getElementById('code-entry-view');
const dashboardView = document.getElementById('dashboard-view');
const storeHomeView = document.getElementById('store-home-view');
const storeProductsView = document.getElementById('store-products-view');
const storeDetailView = document.getElementById('store-product-detail-view');
const storeFaqView = document.getElementById('store-faq-view');
const storePageBtns = [...document.querySelectorAll('[data-store-page]')];

const detailTitleEl = document.getElementById('detail-title');
const detailCrumbCat = document.getElementById('detail-crumb-cat');
const detailCrumbCatSep = document.getElementById('detail-crumb-cat-sep');
const detailCrumbTitle = document.getElementById('detail-crumb-title');
const detailAvailDot = document.getElementById('detail-avail-dot');
const detailMediaEl = document.getElementById('detail-media');
const detailDescEl = document.getElementById('detail-desc');
const detailCatBadge = document.getElementById('detail-cat-badge');
const detailStockEl = document.getElementById('detail-stock');
const detailOrigPriceEl = document.getElementById('detail-orig-price');
const detailPriceEl = document.getElementById('detail-price');
const detailQtyMinus = document.getElementById('detail-qty-minus');
const detailQtyPlus = document.getElementById('detail-qty-plus');
const detailQtyVal = document.getElementById('detail-qty-val');
const detailSubtotalEl = document.getElementById('detail-subtotal');
const detailContactBtn = document.getElementById('detail-contact-btn');

const contactOwnerDialog = document.getElementById('contact-owner-dialog');
const contactItemSummary = document.getElementById('contact-item-summary');
const contactLinksList = document.getElementById('contact-links-list');

const catalogCategoriesEl = document.getElementById('catalog-categories');
const catalogGridEl = document.getElementById('catalog-grid');
const catalogCountEl = document.getElementById('catalog-count');
const catalogKeywordEl = document.getElementById('catalog-keyword');
const catalogMinPriceEl = document.getElementById('catalog-min-price');
const catalogMaxPriceEl = document.getElementById('catalog-max-price');
const catalogInStockEl = document.getElementById('catalog-in-stock');
const catalogApplyBtn = document.getElementById('catalog-apply-btn');
const catalogResetBtn = document.getElementById('catalog-reset-btn');
const codeForm = document.getElementById('code-form');
const codeInput = document.getElementById('access-code');
const serverErrorEl = document.getElementById('server-error');
const lookupBtn = document.getElementById('lookup-btn');

const accountTabsEl = document.getElementById('account-tabs');
const sessionHeading = document.getElementById('session-heading');
const sessionSubtitle = document.getElementById('session-subtitle');
const sessionStatusBadge = document.getElementById('session-status-badge');
const codeDisplay = document.getElementById('code-display');
const sessionNotes = document.getElementById('session-notes');
const timerClock = document.getElementById('timer-clock');
const timerProgress = document.getElementById('timer-progress');
const leaveCodeBtn = document.getElementById('leave-code-btn');
const groupPrivacyBanner = document.getElementById('group-privacy-banner');
const emptyAccountsMsg = document.getElementById('empty-accounts-msg');
const accountsGrid = document.getElementById('accounts-grid');
const connectionState = document.getElementById('connection-state');

const fpsSelect = document.getElementById('fps-select');
const modalFpsSelect = document.getElementById('modal-fps-select');
const qualitySelect = document.getElementById('quality-select');
const modalQualitySelect = document.getElementById('modal-quality-select');
const measuredFpsPill = document.getElementById('measured-fps-pill');

const focusView = document.getElementById('focus-account-view');
const focusFrameImg = document.getElementById('focus-frame-img');
const focusPlaceholder = document.getElementById('focus-placeholder');
const focusAccountTitle = document.getElementById('focus-account-title');
const focusMetaText = document.getElementById('focus-meta-text');
const focusDot = document.getElementById('focus-dot');
const focusFullscreenBtn = document.getElementById('focus-fullscreen-btn');
const focusBackBtn = document.getElementById('focus-back-btn');

const liveDialog = document.getElementById('live-dialog');
const liveDialogTitle = document.getElementById('live-dialog-title');
const modalControlBtn = document.getElementById('modal-control-btn');
const modalPanelBtn = document.getElementById('modal-panel-btn');
const modalFullscreenBtn = document.getElementById('modal-fullscreen-btn');
const liveFrameImg = document.getElementById('live-frame-img');
const livePlaceholder = document.getElementById('live-placeholder');
const liveStatusText = document.getElementById('live-status-text');
const liveClockMini = document.getElementById('live-clock-mini');
const mobileControlPanel = document.getElementById('mobile-control-panel');
const mcPanelClose = document.getElementById('mc-panel-close');
const mcKeymapToggle = document.getElementById('mc-keymap-toggle');
const mcEditBtn = document.getElementById('mc-edit-btn');
const mcModeTouch = document.getElementById('mc-mode-touch');
const mcModeMouse = document.getElementById('mc-mode-mouse');
const mcCamBtn = document.getElementById('mc-cam-btn');
const mcKbBtn = document.getElementById('mc-kb-btn');
const mcEditBar = document.getElementById('mc-edit-bar');
const mcSingleKeyBtn = document.getElementById('mc-single-key-btn');
const mcComboKeyBtn = document.getElementById('mc-combo-key-btn');
const mcEditCamBtn = document.getElementById('mc-edit-cam-btn');
const mcResetKeysBtn = document.getElementById('mc-reset-keys-btn');
const mcClearKeysBtn = document.getElementById('mc-clear-keys-btn');
const mcCancelKeysBtn = document.getElementById('mc-cancel-keys-btn');
const mcSaveKeysBtn = document.getElementById('mc-save-keys-btn');
const mcKeyPicker = document.getElementById('mc-key-picker');
const mcPickerBack = document.getElementById('mc-picker-back');
const mcPickerTitle = document.getElementById('mc-picker-title');
const mcComboActions = document.getElementById('mc-combo-actions');
const mcComboClear = document.getElementById('mc-combo-clear');
const mcComboSave = document.getElementById('mc-combo-save');
const mcComboSlots = document.getElementById('mc-combo-slots');
const mcPickerGrid = document.getElementById('mc-picker-grid');
const mcPickerSpecialTab = document.getElementById('mc-picker-special-tab');
const mcCameraSheet = document.getElementById('mc-camera-sheet');
const mcCamBack = document.getElementById('mc-cam-back');
const mcCamEnabled = document.getElementById('mc-cam-enabled');
const mcCamSx = document.getElementById('mc-cam-sx');
const mcCamSy = document.getElementById('mc-cam-sy');
const mcCamSxVal = document.getElementById('mc-cam-sx-val');
const mcCamSyVal = document.getElementById('mc-cam-sy-val');
const mcCamBlockOutside = document.getElementById('mc-cam-block-outside');
const mcTipPill = document.getElementById('mc-tip-pill');
const mobileTouchOverlay = document.getElementById('mobile-touch-overlay');
const vmouseWidget = document.getElementById('virtual-mouse-widget');
const vmouseClose = document.getElementById('vmouse-close');
const vmouseLeft = document.getElementById('vmouse-left');
const vmouseRight = document.getElementById('vmouse-right');
const vmouseMid = document.getElementById('vmouse-mid');
const vmouseScrollUp = document.getElementById('vmouse-scroll-up');
const vmouseScrollDown = document.getElementById('vmouse-scroll-down');
const vmouseDrag = document.getElementById('vmouse-drag');
const mobileKbInput = document.getElementById('mobile-kb-input');

function loadCardWidths() {
  try {
    const parsed = JSON.parse(localStorage.getItem('clover_card_widths') || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

const state = {
  code: '',
  activeStorePage: 'home',
  viewerId: crypto.randomUUID(),
  group: null,
  syncRemainingSec: 0,
  syncAtMs: Date.now(),
  serverOffsetMs: 0,
  eventSource: null,
  publicEventSource: null,
  lastPublicSseAt: 0,
  lastSseAt: 0,
  lastSseFrameAt: 0,
  fallbackSyncTimer: null,
  fallbackFrameTimer: null,
  activeTab: 'overview',
  modalInstanceId: null,
  controlActive: false,
  fps: Number(localStorage.getItem('clover_pilot_fps') || '60'),
  quality: localStorage.getItem('clover_pilot_quality') || 'sharp',
  cardWidths: loadCardWidths(),
  customOrder: [],
  draggedId: null,
  liveKeepaliveTimer: null,
  cardRefs: new Map(),
  frameFetchState: new Map(),
  clientRenderTimes: [],
  measuredFpsByInst: new Map(),
};

const fpsStr = VALID_FPS.includes(String(state.fps)) ? String(state.fps) : '15';
state.fps = Number(fpsStr);
fpsSelect.value = fpsStr;
modalFpsSelect.value = fpsStr;

const VALID_QUALITY = ['auto', 'sharp', 'ultra'];
if (!VALID_QUALITY.includes(state.quality)) state.quality = 'sharp';
qualitySelect.value = state.quality;
modalQualitySelect.value = state.quality;

// ---------------- INSTANT PUBLIC STATS & 6x6 MARKETING SHOWCASE ----------------
function renderPublicShowcase(data) {
  if (!data) return;
  headerClientsCount.textContent = String(data.activeClients ?? 0);
  headerInstancesCount.textContent = String(data.runningInstances ?? 0);
  headerAgentDot.className = data.agentOnline ? 'status-dot status-dot-online' : 'status-dot status-dot-warn';
  showcaseSummaryText.textContent = `${data.activeClients} active client${data.activeClients === 1 ? '' : 's'} · ${data.runningInstances} game instance${data.runningInstances === 1 ? '' : 's'} online`;

  if (entryView.classList.contains('hidden')) return;

  showcaseGrid.replaceChildren();
  const slots = data.slots || [];
  if (!slots.length) {
    const empty = document.createElement('div');
    empty.className = 'panel showcase-empty';
    empty.append(
      Object.assign(document.createElement('strong'), { textContent: 'All Pilot Rigs Ready' }),
      Object.assign(document.createElement('p'), {
        className: 'subtitle',
        textContent: 'No active game instances right now. Enter your client access code above or message Songza Shop to start a session.',
      })
    );
    showcaseGrid.append(empty);
    return;
  }

  for (const slot of slots) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'showcase-slot';
    btn.dataset.state = 'active';
    const labelNum = String(slot.slot).padStart(2, '0');

    const stage = document.createElement('div');
    stage.className = 'showcase-slot-stage';
    const lockCard = document.createElement('div');
    lockCard.className = 'showcase-lock-card';
    lockCard.append(
      createIcon('lock'),
      Object.assign(document.createElement('strong'), { textContent: `Instance #${labelNum}` }),
      Object.assign(document.createElement('span'), { textContent: 'Private · Code Required' })
    );
    stage.append(lockCard);

    const foot = document.createElement('div');
    foot.className = 'showcase-slot-foot';
    const left = document.createElement('span');
    left.className = 'row-actions';
    const dot = document.createElement('span');
    dot.setAttribute('aria-hidden', 'true');
    dot.className = 'status-dot status-dot-online';
    left.append(dot, document.createTextNode('Online'));

    const right = document.createElement('span');
    right.className = 'frame-meta';
    right.textContent = 'Locked';
    foot.append(left, right);

    btn.append(stage, foot);
    btn.addEventListener('click', () => {
      codeInput.focus();
      codeInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast('Enter your client access code at the top to unlock your live accounts.');
    });
    showcaseGrid.append(btn);
  }
}

function closePublicShowcaseSse() {
  if (state.publicEventSource) {
    state.publicEventSource.close();
    state.publicEventSource = null;
  }
}

function connectPublicShowcaseSse() {
  if (state.publicEventSource || state.eventSource) return;
  // Immediate REST fetch so 6x6 showcase & header counter appear instantly even if proxy buffers SSE
  fetch('/api/public/showcase', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => d && renderPublicShowcase(d))
    .catch(() => {});

  const es = new EventSource('/api/public/events');
  state.publicEventSource = es;
  es.addEventListener('showcase', (ev) => {
    state.lastPublicSseAt = Date.now();
    renderPublicShowcase(JSON.parse(ev.data));
  });
}

connectPublicShowcaseSse();
setInterval(() => {
  if (!state.code && Date.now() - state.lastPublicSseAt > 4500) {
    fetch('/api/public/showcase', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && renderPublicShowcase(d))
      .catch(() => {});
  }
}, 4500);

// ---------------- PER-CARD INDEPENDENT RESIZE & DRAG-TO-MOVE ----------------
function applySingleCardWidth(cardEl, instId, px, persist = true) {
  const clamped = Math.round(Math.max(MIN_CARD_WIDTH, Math.min(MAX_CARD_WIDTH, Number(px) || DEFAULT_CARD_WIDTH)));
  cardEl.style.setProperty('--this-card-w', `${clamped}px`);
  state.cardWidths[instId] = clamped;
  if (persist) localStorage.setItem('clover_card_widths', JSON.stringify(state.cardWidths));
  return clamped;
}

function loadSavedOrder(code) {
  try {
    const raw = localStorage.getItem(`clover_order_${code}`);
    const arr = JSON.parse(raw || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveCustomOrder() {
  if (!state.code) return;
  const order = [...accountsGrid.children].map((el) => el.dataset.instanceId).filter(Boolean);
  state.customOrder = order;
  localStorage.setItem(`clover_order_${state.code}`, JSON.stringify(order));
}

function orderedInstances(instances) {
  if (!state.customOrder.length) return instances;
  const idxMap = new Map(state.customOrder.map((id, i) => [id, i]));
  return instances.toSorted((a, b) => {
    const ia = idxMap.has(a.id) ? idxMap.get(a.id) : 9999;
    const ib = idxMap.has(b.id) ? idxMap.get(b.id) : 9999;
    return ia - ib;
  });
}

function attachCornerResize(handleBtn, cardEl, tooltipEl, instId) {
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let startWidth = DEFAULT_CARD_WIDTH;

  handleBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    startWidth = cardEl.getBoundingClientRect().width || state.cardWidths[instId] || DEFAULT_CARD_WIDTH;
    cardEl.classList.add('is-resizing');
    handleBtn.setPointerCapture(e.pointerId);
  });

  handleBtn.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = (e.clientY - startY) * 1.4;
    const delta = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
    const w = applySingleCardWidth(cardEl, instId, startWidth + delta, false);
    tooltipEl.textContent = `${w}px · Double-click to reset`;
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    cardEl.classList.remove('is-resizing');
    try {
      handleBtn.releasePointerCapture(e.pointerId);
    } catch {
      // already released
    }
    localStorage.setItem('clover_card_widths', JSON.stringify(state.cardWidths));
    tooltipEl.textContent = 'Drag to resize. Double-click to reset.';
  };

  handleBtn.addEventListener('pointerup', endDrag);
  handleBtn.addEventListener('pointercancel', endDrag);

  handleBtn.addEventListener('dblclick', (e) => {
    e.preventDefault();
    e.stopPropagation();
    applySingleCardWidth(cardEl, instId, DEFAULT_CARD_WIDTH, true);
    showToast('Card resized back to default.');
  });
}

function attachCardDragReorder(cardEl, gripBtn, instId) {
  // Enable draggable when user grabs the 6-dot grip handle
  gripBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    cardEl.draggable = true;
  });
  gripBtn.addEventListener('pointerup', () => {
    cardEl.draggable = false;
  });
  gripBtn.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  cardEl.addEventListener('dragstart', (e) => {
    if (!cardEl.draggable) {
      e.preventDefault();
      return;
    }
    state.draggedId = instId;
    cardEl.classList.add('is-dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', instId);
  });

  cardEl.addEventListener('dragend', () => {
    cardEl.draggable = false;
    cardEl.classList.remove('is-dragging');
    state.draggedId = null;
    accountsGrid.querySelectorAll('.is-drop-target').forEach((el) => el.classList.remove('is-drop-target'));
  });

  cardEl.addEventListener('dragover', (e) => {
    if (!state.draggedId || state.draggedId === instId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    cardEl.classList.add('is-drop-target');
  });

  cardEl.addEventListener('dragleave', (e) => {
    if (!cardEl.contains(e.relatedTarget)) {
      cardEl.classList.remove('is-drop-target');
    }
  });

  cardEl.addEventListener('drop', (e) => {
    e.preventDefault();
    cardEl.classList.remove('is-drop-target');
    const sourceId = state.draggedId;
    if (!sourceId || sourceId === instId) return;
    const sourceEl = state.cardRefs.get(sourceId)?.article;
    if (!sourceEl) return;

    const children = [...accountsGrid.children];
    const srcIdx = children.indexOf(sourceEl);
    const dstIdx = children.indexOf(cardEl);
    if (srcIdx < dstIdx) {
      accountsGrid.insertBefore(sourceEl, cardEl.nextSibling);
    } else {
      accountsGrid.insertBefore(sourceEl, cardEl);
    }
    saveCustomOrder();
    renderTabs();
  });
}

// ---------------- TIMER & LIVE FPS DISPLAY ----------------
function currentRemainingSec() {
  if (!state.group) return 0;
  if (state.group.status === 'COMPLETED') return 0;
  if (state.group.endsAt) {
    const serverNow = Date.now() + state.serverOffsetMs;
    return Math.max(0, Math.floor((state.group.endsAt - serverNow) / 1000));
  }
  if (state.group.status !== 'RUNNING') return Math.max(0, state.syncRemainingSec);
  const elapsed = Math.max(0, Math.floor((Date.now() - state.syncAtMs) / 1000));
  return Math.max(0, state.syncRemainingSec - elapsed);
}

function updateClockUi() {
  if (!state.group) return;
  const rem = currentRemainingSec();
  const formatted = formatClock(rem);
  timerClock.textContent = formatted;
  liveClockMini.textContent = formatted;
  const total = Math.max(1, state.group.durationSec || 1);
  const pct = Math.min(100, Math.max(0, (rem / total) * 100));
  timerProgress.value = pct;
  const hue = pct <= 10 ? 0 : pct <= 25 ? 38 : 158;
  timerProgress.style.setProperty('--progress-hue', String(hue));

  const now = Date.now();
  for (const ref of state.cardRefs.values()) {
    if (ref.lastFrameAt) {
      ref.meta.textContent = formatRelativeTime(ref.lastFrameAt, now);
    }
  }
}

setInterval(updateClockUi, 1000);

function setServerError(msg) {
  serverErrorEl.textContent = msg || '';
  serverErrorEl.classList.toggle('visible', Boolean(msg));
}

// ---------------- MJPEG & FALLBACK STREAMING ENGINE ----------------
function streamUrl(instanceId) {
  return `/api/client/stream/${encodeURIComponent(instanceId)}?code=${encodeURIComponent(state.code)}&v=${Date.now()}`;
}

function useDirectMjpeg() {
  // Stream Tier 2 Live/Focus directly via MJPEG (HTTP/2+ Cloudflare Named Tunnel supports continuous multipart streaming)
  // Automatic img.onerror fallback to pipelined /frame/ handles any proxy that buffers MJPEG.
  return true;
}

function useDirectMjpegForGrid() {
  // Use zero-overhead MJPEG on Overview for <=3 accounts (HTTP/2+ Cloudflare supports 100+ concurrent streams)
  return (state.group?.instances?.length || 0) <= 3;
}

function stopImgStream(imgEl) {
  if (imgEl.dataset.streamActive) {
    imgEl.onerror = null;
    imgEl.removeAttribute('src');
    imgEl.classList.add('hidden');
    delete imgEl.dataset.streamActive;
  }
}

// IMPORTANT: Chrome/Edge NEVER fire img.onload on multipart/x-mixed-replace (MJPEG) streams!
// So we reveal the <img> immediately when starting the stream, and fall back gracefully to /frame/ on error.
function startImgStream(imgEl, placeholderEl, instanceId, slotKey) {
  if (imgEl.dataset.streamActive === instanceId) {
    imgEl.classList.remove('hidden');
    if (placeholderEl) placeholderEl.classList.add('hidden');
    return;
  }
  imgEl.dataset.streamActive = instanceId;
  imgEl.onerror = () => {
    delete imgEl.dataset.streamActive;
    // Automatic seamless fallback to single-frame fetch if MJPEG stream drops or is blocked
    const url = `/api/client/frame/${encodeURIComponent(instanceId)}?code=${encodeURIComponent(state.code)}&t=${Date.now()}`;
    preloadAndSwap(slotKey, imgEl, placeholderEl, url);
  };
  imgEl.src = streamUrl(instanceId);
  imgEl.classList.remove('hidden');
  if (placeholderEl) placeholderEl.classList.add('hidden');
}

function recordClientFpsTick() {
  const now = performance.now();
  state.clientRenderTimes.push(now);
  while (state.clientRenderTimes.length > 0 && now - state.clientRenderTimes[0] > 2000) {
    state.clientRenderTimes.shift();
  }
  const smoothed = Math.round(state.clientRenderTimes.length / 2);
  if (smoothed > 0) measuredFpsPill.textContent = `${smoothed} fps`;
}

// 4-slot pipelined frame fetcher for steadier fallback FPS without queue pileup
function preloadAndSwap(slotKey, imgEl, placeholderEl, url) {
  let slot = state.frameFetchState.get(slotKey);
  if (!slot) {
    slot = { inFlight: 0, maxInFlight: 4, pendingUrl: null, lastShownSeq: 0, seqCounter: 0 };
    state.frameFetchState.set(slotKey, slot);
  }
  if (slot.inFlight >= slot.maxInFlight) {
    slot.pendingUrl = url;
    return;
  }
  slot.inFlight += 1;
  const seq = ++slot.seqCounter;
  const loader = new Image();
  const finish = () => {
    slot.inFlight = Math.max(0, slot.inFlight - 1);
    if (slot.pendingUrl && slot.inFlight < slot.maxInFlight) {
      const next = slot.pendingUrl;
      slot.pendingUrl = null;
      preloadAndSwap(slotKey, imgEl, placeholderEl, next);
    }
  };
  loader.onload = () => {
    if (seq >= slot.lastShownSeq) {
      slot.lastShownSeq = seq;
      imgEl.src = url;
      imgEl.classList.remove('hidden');
      if (placeholderEl) placeholderEl.classList.add('hidden');
      recordClientFpsTick();
    }
    finish();
  };
  loader.onerror = finish;
  loader.src = url;
}

function activeLiveTargetId() {
  if (state.modalInstanceId && liveDialog.open) return state.modalInstanceId;
  if (state.activeTab !== 'overview') return state.activeTab;
  return null;
}

async function syncViewerMode() {
  if (!state.code) return;
  const targetId = activeLiveTargetId();
  const mode = targetId ? 'live' : 'overview';
  const fps = Math.max(1, Number(state.fps) || 15);

  try {
    await fetch('/api/client/mode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: state.code,
        viewerId: state.viewerId,
        mode,
        instanceId: targetId,
        fps,
        quality: state.quality,
      }),
    });
  } catch {
    // SSE handles reconnection
  }

  clearInterval(state.liveKeepaliveTimer);
  if (targetId) {
    state.liveKeepaliveTimer = setInterval(() => {
      if (activeLiveTargetId()) {
        syncViewerMode();
      }
    }, 30_000);
  }
  updateSubtitleText();
}

function updateSubtitleText() {
  if (!state.group) return;
  const endText = state.group.endsAt
    ? state.group.status === 'COMPLETED'
      ? ` · Ended ${formatEndDateTime(state.group.endsAt)}`
      : ` · Ends ${formatEndDateTime(state.group.endsAt)}`
    : '';
  const targetId = activeLiveTargetId();
  if (targetId) {
    sessionSubtitle.textContent = `${state.group.clientName}${endText} · Live Focus (${state.fps} FPS target)`;
  } else {
    sessionSubtitle.textContent = `${state.group.clientName}${endText} · Target ${state.fps} FPS · Drag corner to resize`;
  }
}

fpsSelect.addEventListener('change', () => {
  state.fps = Math.max(1, Number(fpsSelect.value) || 15);
  modalFpsSelect.value = String(state.fps);
  localStorage.setItem('clover_pilot_fps', String(state.fps));
  syncViewerMode();
  showToast(`Target stream rate set to ${state.fps} FPS`);
});

modalFpsSelect.addEventListener('change', () => {
  state.fps = Math.max(1, Number(modalFpsSelect.value) || 30);
  fpsSelect.value = String(state.fps);
  localStorage.setItem('clover_pilot_fps', String(state.fps));
  modalFpsSelect.blur();
  syncViewerMode();
});

qualitySelect.addEventListener('change', () => {
  state.quality = qualitySelect.value;
  modalQualitySelect.value = state.quality;
  localStorage.setItem('clover_pilot_quality', state.quality);
  qualitySelect.blur();
  syncViewerMode();
  showToast(`Stream quality set to ${state.quality.toUpperCase()}`);
});

modalQualitySelect.addEventListener('change', () => {
  state.quality = modalQualitySelect.value;
  qualitySelect.value = state.quality;
  localStorage.setItem('clover_pilot_quality', state.quality);
  modalQualitySelect.blur();
  syncViewerMode();
});

function refreshInstanceFrame(instanceId, updatedAt, measuredFps) {
  if (!state.code || !state.group) return;
  if (typeof measuredFps === 'number') {
    state.measuredFpsByInst.set(instanceId, measuredFps);
    const targetId = activeLiveTargetId();
    const displayFps = targetId
      ? state.measuredFpsByInst.get(targetId) ?? measuredFps
      : Math.max(...state.measuredFpsByInst.values(), 0);
    measuredFpsPill.textContent = `${displayFps} fps`;
  }

  const ref = state.cardRefs.get(instanceId);
  if (ref) {
    ref.lastFrameAt = updatedAt || Date.now();
    ref.meta.textContent = formatRelativeTime(ref.lastFrameAt);
    if (state.activeTab === 'overview' && !liveDialog.open && !ref.img.dataset.streamActive) {
      const url = `/api/client/frame/${encodeURIComponent(instanceId)}?code=${encodeURIComponent(state.code)}&t=${ref.lastFrameAt}`;
      preloadAndSwap(`card:${instanceId}`, ref.img, ref.placeholder, url);
    }
  }
  if (state.activeTab === instanceId) {
    if (!focusFrameImg.dataset.streamActive) {
      const url = `/api/client/frame/${encodeURIComponent(instanceId)}?code=${encodeURIComponent(state.code)}&t=${updatedAt || Date.now()}`;
      preloadAndSwap(`focus:${instanceId}`, focusFrameImg, focusPlaceholder, url);
    }
    const fpsNow = state.measuredFpsByInst.get(instanceId);
    focusMetaText.textContent =
      typeof fpsNow === 'number'
        ? `Live stream (${fpsNow} fps actual · ${state.fps} FPS target)`
        : `Live stream (${state.fps} FPS target)`;
  }
  if (state.modalInstanceId === instanceId && liveDialog.open) {
    if (!liveFrameImg.dataset.streamActive) {
      const url = `/api/client/frame/${encodeURIComponent(instanceId)}?code=${encodeURIComponent(state.code)}&t=${updatedAt || Date.now()}`;
      preloadAndSwap(`modal:${instanceId}`, liveFrameImg, livePlaceholder, url);
    }
    const fpsNow = state.measuredFpsByInst.get(instanceId);
    liveStatusText.textContent =
      typeof fpsNow === 'number'
        ? `Live stream (${fpsNow} fps actual · ${state.fps} FPS target)`
        : `Live stream (${state.fps} FPS target)`;
  }
}

function stopAllGridStreams() {
  for (const ref of state.cardRefs.values()) {
    stopImgStream(ref.img);
  }
}

function openLiveModal(inst) {
  state.modalInstanceId = inst.id;
  stopAllGridStreams();
  stopImgStream(focusFrameImg);
  liveDialogTitle.textContent = inst.label;
  liveStatusText.textContent = `Live stream (${state.fps} FPS target)`;
  liveDialog.showModal();
  syncViewerMode();
  if (useDirectMjpeg()) {
    startImgStream(liveFrameImg, livePlaceholder, inst.id, `modal:${inst.id}`);
  } else {
    const url = `/api/client/frame/${encodeURIComponent(inst.id)}?code=${encodeURIComponent(state.code)}&t=${Date.now()}`;
    preloadAndSwap(`modal:${inst.id}`, liveFrameImg, livePlaceholder, url);
  }
}

liveDialog.addEventListener('close', () => {
  liveDialog.returnValue = '';
  liveDialog.classList.remove('is-fullscreen');
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }
  syncFullscreenBtnUi();
  releaseAllHeldInputs();
  closeControlWs();
  stopImgStream(liveFrameImg);
  state.modalInstanceId = null;
  renderActiveViewMode();
  syncViewerMode();
});

function syncFullscreenBtnUi() {
  if (!modalFullscreenBtn) return;
  const isFs = liveDialog.classList.contains('is-fullscreen') || Boolean(document.fullscreenElement);
  modalFullscreenBtn.textContent = isFs ? 'Exit Fullscreen' : 'Fullscreen';
  modalFullscreenBtn.setAttribute('aria-pressed', String(isFs));
}

modalFullscreenBtn?.addEventListener('click', async () => {
  modalFullscreenBtn.blur();
  const currentlyFs = liveDialog.classList.contains('is-fullscreen') || Boolean(document.fullscreenElement);
  if (currentlyFs) {
    liveDialog.classList.remove('is-fullscreen');
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    }
  } else {
    liveDialog.classList.add('is-fullscreen');
    // Request fullscreen on documentElement (never on a top-layer <dialog>, which Chrome rejects!)
    if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen().catch(() => {});
    }
  }
  syncFullscreenBtnUi();
});

document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) {
    liveDialog.classList.remove('is-fullscreen');
  }
  syncFullscreenBtnUi();
});

function selectTab(tabId) {
  state.activeTab = tabId;
  renderTabs();
  renderActiveViewMode();
  syncViewerMode();
}

focusBackBtn.addEventListener('click', () => selectTab('overview'));
focusFullscreenBtn.addEventListener('click', () => {
  if (!state.group || state.activeTab === 'overview') return;
  const inst = state.group.instances.find((i) => i.id === state.activeTab);
  if (inst) openLiveModal(inst);
});

// Keep exact active tab / modal on Alt+Tab (only refresh stream heartbeat when returning)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state.code) {
    syncViewerMode();
  }
});

function renderStatusBadge(status) {
  sessionStatusBadge.replaceChildren();
  const dot = document.createElement('span');
  const text = document.createElement('span');
  if (status === 'RUNNING') {
    sessionStatusBadge.className = 'badge badge-running';
    dot.className = 'status-dot status-dot-online';
    text.textContent = 'Active';
  } else if (status === 'PAUSED') {
    sessionStatusBadge.className = 'badge badge-paused';
    dot.className = 'status-dot status-dot-warn';
    text.textContent = 'Paused';
  } else {
    sessionStatusBadge.className = 'badge badge-completed';
    dot.className = 'status-dot status-dot-off';
    text.textContent = 'Ended';
  }
  dot.setAttribute('aria-hidden', 'true');
  sessionStatusBadge.append(dot, text);
}

function renderTabs() {
  if (!state.group) return;
  const instances = orderedInstances(state.group.instances || []);
  if (state.activeTab !== 'overview' && !instances.some((i) => i.id === state.activeTab)) {
    state.activeTab = 'overview';
  }
  accountTabsEl.replaceChildren();

  const overviewTab = document.createElement('button');
  overviewTab.type = 'button';
  overviewTab.className = 'pill-tab';
  overviewTab.setAttribute('role', 'tab');
  overviewTab.setAttribute('aria-selected', String(state.activeTab === 'overview'));
  overviewTab.append(createIcon('grid'), document.createTextNode('Overview'));
  overviewTab.addEventListener('click', () => selectTab('overview'));
  accountTabsEl.append(overviewTab);

  for (const inst of instances) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'pill-tab';
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(state.activeTab === inst.id));

    const dot = document.createElement('span');
    dot.setAttribute('aria-hidden', 'true');
    dot.className = inst.privacyMode
      ? 'status-dot status-dot-warn'
      : inst.isOnline
        ? 'status-dot status-dot-online'
        : 'status-dot status-dot-off';

    tab.append(dot, document.createTextNode(inst.label));
    tab.addEventListener('click', () => selectTab(inst.id));
    accountTabsEl.append(tab);
  }
}

function renderActiveViewMode() {
  if (!state.group) return;
  const instances = state.group.instances || [];
  const isOverview = state.activeTab === 'overview';
  accountsGrid.classList.toggle('hidden', !isOverview || instances.length === 0);
  focusView.classList.toggle('hidden', isOverview);

  if (isOverview) {
    stopImgStream(focusFrameImg);
    const useMjpeg = useDirectMjpegForGrid();
    for (const inst of instances) {
      const ref = state.cardRefs.get(inst.id);
      if (!ref) continue;
      if (state.group.status !== 'COMPLETED' && !inst.privacyMode && inst.isOnline) {
        if (useMjpeg) {
          startImgStream(ref.img, ref.placeholder, inst.id, `card:${inst.id}`);
        } else {
          stopImgStream(ref.img);
          const url = `/api/client/frame/${encodeURIComponent(inst.id)}?code=${encodeURIComponent(state.code)}&t=${inst.lastFrameAt || Date.now()}`;
          preloadAndSwap(`card:${inst.id}`, ref.img, ref.placeholder, url);
        }
      } else {
        stopImgStream(ref.img);
      }
    }
    return;
  }

  // Focused Single-Account View
  stopAllGridStreams();
  const inst = instances.find((i) => i.id === state.activeTab);
  if (!inst) return;
  focusAccountTitle.textContent = inst.label;

  if (state.group.status === 'COMPLETED') {
    stopImgStream(focusFrameImg);
    focusDot.className = 'status-dot status-dot-off';
    focusFrameImg.classList.add('hidden');
    focusPlaceholder.classList.remove('hidden');
    focusPlaceholder.replaceChildren(
      Object.assign(document.createElement('strong'), { textContent: 'Session Completed' }),
      Object.assign(document.createElement('span'), { textContent: 'Contact your pilot to extend your timer.' })
    );
    focusMetaText.textContent = 'Session ended';
    focusFullscreenBtn.disabled = true;
  } else if (inst.privacyMode) {
    stopImgStream(focusFrameImg);
    focusDot.className = 'status-dot status-dot-warn';
    focusFrameImg.classList.add('hidden');
    focusPlaceholder.classList.remove('hidden');
    focusPlaceholder.replaceChildren(
      Object.assign(document.createElement('strong'), { textContent: 'Screen Masked' }),
      Object.assign(document.createElement('span'), { textContent: 'Pilot is relogging or updating settings.' })
    );
    focusMetaText.textContent = 'Privacy Shield active';
    focusFullscreenBtn.disabled = true;
  } else if (!inst.isOnline) {
    stopImgStream(focusFrameImg);
    focusDot.className = 'status-dot status-dot-off';
    focusFrameImg.classList.add('hidden');
    focusPlaceholder.classList.remove('hidden');
    focusPlaceholder.replaceChildren(
      Object.assign(document.createElement('strong'), { textContent: 'Window Offline' }),
      Object.assign(document.createElement('span'), { textContent: 'Waiting for game window to reconnect…' })
    );
    focusMetaText.textContent = 'Offline';
    focusFullscreenBtn.disabled = true;
  } else {
    focusDot.className = 'status-dot status-dot-live';
    focusFullscreenBtn.disabled = false;
    if (useDirectMjpeg()) {
      startImgStream(focusFrameImg, focusPlaceholder, inst.id, `focus:${inst.id}`);
    } else {
      const url = `/api/client/frame/${encodeURIComponent(inst.id)}?code=${encodeURIComponent(state.code)}&t=${Date.now()}`;
      preloadAndSwap(`focus:${inst.id}`, focusFrameImg, focusPlaceholder, url);
    }
  }
}

function renderDashboard(group) {
  state.group = group;
  state.syncRemainingSec = group.remainingSec;
  state.syncAtMs = Date.now();
  if (group.serverNowMs) {
    state.serverOffsetMs = group.serverNowMs - Date.now();
  }

  if (state.activeStorePage === 'pilot') {
    if (storeHomeView) storeHomeView.classList.add('hidden');
    if (storeProductsView) storeProductsView.classList.add('hidden');
    if (storeDetailView) storeDetailView.classList.add('hidden');
    if (storeFaqView) storeFaqView.classList.add('hidden');
    entryView.classList.add('hidden');
    dashboardView.classList.remove('hidden');
    for (const btn of storePageBtns) {
      if (btn.dataset.storePage === 'pilot') btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    }
  }

  const instances = orderedInstances(group.instances || []);
  const onlineCount = instances.filter((i) => i.isOnline).length;
  sessionHeading.textContent =
    instances.length === 1
      ? `${onlineCount} account playing`
      : `${onlineCount} of ${instances.length} accounts playing`;

  codeDisplay.textContent = group.code;
  renderStatusBadge(group.status);
  updateSubtitleText();

  if (group.notes) {
    sessionNotes.textContent = group.notes;
    sessionNotes.classList.remove('hidden');
  } else {
    sessionNotes.classList.add('hidden');
  }

  groupPrivacyBanner.classList.toggle('hidden', !group.privacyMode);
  emptyAccountsMsg.classList.toggle('hidden', instances.length > 0);

  if (state.modalInstanceId && liveDialog.open) {
    const active = instances.find((i) => i.id === state.modalInstanceId);
    if (!active || active.privacyMode || group.status === 'COMPLETED') {
      liveDialog.close();
      showToast(active?.privacyMode ? 'Live view paused: Privacy Shield activated.' : 'Live view ended.');
    }
  }

  const activeIds = new Set(instances.map((i) => i.id));
  for (const [id, ref] of state.cardRefs.entries()) {
    if (!activeIds.has(id)) {
      stopImgStream(ref.img);
      ref.article.remove();
      state.cardRefs.delete(id);
    }
  }

  for (const inst of instances) {
    let ref = state.cardRefs.get(inst.id);
    if (!ref) {
      const article = document.createElement('article');
      article.className = 'account-card-wrap';
      article.dataset.instanceId = inst.id;
      const savedW = state.cardWidths[inst.id] || DEFAULT_CARD_WIDTH;
      article.style.setProperty('--this-card-w', `${savedW}px`);

      const stage = document.createElement('div');
      stage.className = 'frame-stage';
      const img = document.createElement('img');
      img.className = 'frame-img hidden';
      img.width = 1280;
      img.height = 720;
      img.loading = 'eager';

      const stageBadge = document.createElement('span');
      stageBadge.className = 'frame-stage-badge badge';

      const stageEndBadge = document.createElement('span');
      stageEndBadge.className = 'frame-stage-end badge hidden';

      const placeholder = document.createElement('div');
      placeholder.className = 'frame-placeholder';
      stage.append(img, stageEndBadge, stageBadge, placeholder);

      const foot = document.createElement('div');
      foot.className = 'card-foot';

      const gripBtn = document.createElement('button');
      gripBtn.type = 'button';
      gripBtn.className = 'drag-move-btn';
      gripBtn.setAttribute('aria-label', `Drag to reorder ${inst.label}`);
      gripBtn.append(createIcon('grip'));

      const titleBlock = document.createElement('div');
      titleBlock.className = 'card-title-block';
      const titleRow = document.createElement('div');
      titleRow.className = 'card-title-row';
      const dot = document.createElement('span');
      dot.setAttribute('aria-hidden', 'true');
      const title = document.createElement('h2');
      titleRow.append(dot, title);
      const meta = document.createElement('span');
      meta.className = 'frame-meta';
      titleBlock.append(titleRow, meta);

      const leftCluster = document.createElement('div');
      leftCluster.className = 'card-left-cluster';
      leftCluster.append(gripBtn, titleBlock);

      const liveBtn = document.createElement('button');
      liveBtn.type = 'button';
      liveBtn.className = 'btn btn-sm btn-primary';
      const liveText = document.createElement('span');
      liveText.className = 'card-live-label';
      liveText.textContent = 'Watch Live';
      liveBtn.append(createIcon('play'), liveText);
      liveBtn.setAttribute('aria-label', `Watch ${inst.label} live`);

      foot.append(leftCluster, liveBtn);

      const resizeHandle = document.createElement('button');
      resizeHandle.type = 'button';
      resizeHandle.className = 'resize-handle';
      resizeHandle.setAttribute('aria-label', `Drag to resize ${inst.label}. Double-click to reset.`);
      const resizeTooltip = document.createElement('span');
      resizeTooltip.className = 'resize-tooltip';
      resizeTooltip.textContent = 'Drag to resize. Double-click to reset.';
      resizeHandle.append(createIcon('resize'), resizeTooltip);
      attachCornerResize(resizeHandle, article, resizeTooltip, inst.id);
      attachCardDragReorder(article, gripBtn, inst.id);

      article.append(stage, foot, resizeHandle);
      accountsGrid.append(article);

      ref = { article, stage, img, stageBadge, stageEndBadge, placeholder, dot, title, meta, liveBtn, lastFrameAt: null };
      state.cardRefs.set(inst.id, ref);
    }

    ref.title.textContent = inst.label;
    ref.img.alt = `Live feed of piloted account ${inst.label}`;
    ref.liveBtn.setAttribute('aria-label', `Watch ${inst.label} live`);
    if (group.endsAt) {
      ref.stageEndBadge.textContent =
        group.status === 'COMPLETED' ? `Ended ${formatEndDateTime(group.endsAt)}` : `Ends ${formatEndDateTime(group.endsAt)}`;
      ref.stageEndBadge.classList.remove('hidden');
    } else {
      ref.stageEndBadge.classList.add('hidden');
    }

    if (ref.clickHandler) ref.liveBtn.removeEventListener('click', ref.clickHandler);
    if (ref.stageClickHandler) ref.stage.removeEventListener('click', ref.stageClickHandler);

    ref.clickHandler = () => openLiveModal(inst);
    ref.stageClickHandler = () => {
      if (!ref.liveBtn.disabled) selectTab(inst.id);
    };
    ref.liveBtn.addEventListener('click', ref.clickHandler);
    ref.stage.addEventListener('click', ref.stageClickHandler);

    if (group.status === 'COMPLETED') {
      stopImgStream(ref.img);
      ref.dot.className = 'status-dot status-dot-off';
      ref.stageBadge.className = 'frame-stage-badge badge badge-completed';
      ref.stageBadge.textContent = 'Ended';
      ref.img.classList.add('hidden');
      ref.placeholder.classList.remove('hidden');
      ref.placeholder.replaceChildren(
        Object.assign(document.createElement('strong'), { textContent: 'Session Completed' }),
        Object.assign(document.createElement('span'), { textContent: 'Contact your pilot to extend your timer.' })
      );
      ref.liveBtn.disabled = true;
      ref.meta.textContent = 'Session finished';
    } else if (inst.privacyMode) {
      stopImgStream(ref.img);
      ref.dot.className = 'status-dot status-dot-warn';
      ref.stageBadge.className = 'frame-stage-badge badge badge-shield';
      ref.stageBadge.textContent = 'Privacy Shield';
      ref.img.classList.add('hidden');
      ref.placeholder.classList.remove('hidden');
      ref.placeholder.replaceChildren(
        Object.assign(document.createElement('strong'), { textContent: 'Screen Masked' }),
        Object.assign(document.createElement('span'), { textContent: 'Pilot is relogging or adjusting settings.' })
      );
      ref.liveBtn.disabled = true;
      ref.meta.textContent = 'Protected view';
      ref.lastFrameAt = null;
    } else if (!inst.isOnline) {
      stopImgStream(ref.img);
      ref.dot.className = 'status-dot status-dot-off';
      ref.stageBadge.className = 'frame-stage-badge badge badge-offline';
      ref.stageBadge.textContent = 'Offline';
      ref.img.classList.add('hidden');
      ref.placeholder.classList.remove('hidden');
      ref.placeholder.replaceChildren(
        Object.assign(document.createElement('strong'), { textContent: 'Window Offline' }),
        Object.assign(document.createElement('span'), { textContent: 'Auto-reconnecting when Roblox reopens…' })
      );
      ref.liveBtn.disabled = true;
      ref.meta.textContent = 'Reconnecting…';
    } else {
      ref.dot.className = 'status-dot status-dot-online';
      ref.stageBadge.className = 'frame-stage-badge badge badge-running';
      ref.stageBadge.textContent = 'Online';
      ref.liveBtn.disabled = false;
    }
  }

  renderTabs();
  renderActiveViewMode();
  updateClockUi();
  updateControlButtonUi();
}

const IS_TOUCH_DEVICE = window.matchMedia?.('(pointer: coarse)')?.matches || navigator.maxTouchPoints > 0;

const DEFAULT_KEYMAP = [
  { id: 'joy', kind: 'joystick', label: 'WASD', x: 13, y: 74, size: 108 },
  { id: 'space', kind: 'key', label: 'Space', code: 'Space', key: ' ', x: 80, y: 52, size: 64, cls: 'km-jump' },
  { id: 'c', kind: 'key', label: 'C', code: 'KeyC', key: 'c', x: 89, y: 56, size: 58 },
  { id: 'd1', kind: 'key', label: '1', code: 'Digit1', key: '1', x: 56, y: 80, size: 44 },
  { id: 'd2', kind: 'key', label: '2', code: 'Digit2', key: '2', x: 63, y: 80, size: 44 },
  { id: 'd3', kind: 'key', label: '3', code: 'Digit3', key: '3', x: 70, y: 82, size: 44 },
  { id: 'd4', kind: 'key', label: '4', code: 'Digit4', key: '4', x: 77, y: 80, size: 44 },
  { id: 'ctrl', kind: 'key', label: 'Ctrl', code: 'ControlLeft', key: 'Control', x: 94, y: 73, size: 42 },
  { id: 'esc', kind: 'key', label: 'Esc', code: 'Escape', key: 'Escape', x: 11, y: 12, size: 42 },
  { id: 'enter', kind: 'key', label: 'Enter', code: 'Enter', key: 'Enter', x: 85, y: 90, size: 44 },
];

const DEFAULT_CAM_CFG = {
  enabled: IS_TOUCH_DEVICE,
  trigger: 'right', // 'follow' | 'left' | 'right' | 'middle'
  area: 'right', // 'full' | 'right'
  sensX: 2.0,
  sensY: 2.0,
  blockOutsideClicks: false,
};

function loadKeymap() {
  try {
    const raw = JSON.parse(localStorage.getItem('clover_keymap_v2') || 'null');
    if (Array.isArray(raw)) return raw;
  } catch {}
  return DEFAULT_KEYMAP.map((k) => ({ ...k }));
}

function loadCamCfg() {
  try {
    const raw = JSON.parse(localStorage.getItem('clover_cam_cfg_v1') || 'null');
    if (raw && typeof raw === 'object') return { ...DEFAULT_CAM_CFG, ...raw };
  } catch {}
  return { ...DEFAULT_CAM_CFG };
}

const controlState = {
  heldButton: null,
  pointerId: null,
  lastX: 0,
  lastY: 0,
  lastMoveSentAt: 0,
  lastHoverSentAt: 0,
  accDx: 0,
  accDy: 0,
  heldKeys: new Map(), // code -> key
  queue: [],
  flushing: false,
  ws: null,
  wsReconnectTimer: null,
  panelOpen: false,
  editingKeymap: false,
  keymapBackup: null,
  pickerMode: null, // null | 'single' | 'combo'
  pickerTab: 'main',
  comboDraft: [],
  cameraSheetOpen: false,
  touchPadVisible: IS_TOUCH_DEVICE,
  touchMode: 'touch', // 'touch' | 'mouse'
  keymap: loadKeymap(),
  camCfg: loadCamCfg(),
  virtualX: 0.5,
  virtualY: 0.5,
  // 3D camera swipe state on screen
  camSwipePid: null,
  camSwipeDownX: 0,
  camSwipeDownY: 0,
  camSwipeLastX: 0,
  camSwipeLastY: 0,
  camSwipeMoved: false,
  camSwipeButton: null,
  camSwipeAccDx: 0,
  camSwipeAccDy: 0,
  camSwipeSentAt: 0,
  joyPointerId: null,
  joyKeys: new Set(),
  camPointerId: null,
  camLastX: 0,
  camLastY: 0,
  camMoved: false,
  camAccDx: 0,
  camAccDy: 0,
  camLastSentAt: 0,
};

function closeControlWs() {
  clearTimeout(controlState.wsReconnectTimer);
  controlState.wsReconnectTimer = null;
  if (controlState.ws) {
    try {
      controlState.ws.onclose = null;
      controlState.ws.close();
    } catch {
      // ignore
    }
    controlState.ws = null;
  }
}

function openControlWs() {
  closeControlWs();
  if (!state.controlActive || !state.group?.allowControl || !state.modalInstanceId || !state.code) return;
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const url = `${proto}//${location.host}/ws/control?role=client&code=${encodeURIComponent(state.code)}&instanceId=${encodeURIComponent(state.modalInstanceId)}&viewerId=${encodeURIComponent(state.viewerId)}`;
  try {
    const ws = new WebSocket(url);
    controlState.ws = ws;
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg?.type === 'busy') {
          state.controlActive = false;
          releaseAllHeldInputs();
          closeControlWs();
          updateControlButtonUi();
          showToast(msg.error || 'Another client is currently controlling this PC.');
        }
      } catch {
        // ignore
      }
    };
    ws.onclose = () => {
      if (controlState.ws === ws) controlState.ws = null;
      if (state.controlActive && liveDialog.open && state.group?.allowControl) {
        controlState.wsReconnectTimer = setTimeout(openControlWs, 1200);
      }
    };
    ws.onerror = () => {
      try {
        ws.close();
      } catch {
        // ignore
      }
    };
  } catch {
    // HTTP fallback remains active
  }
}

async function flushInputQueue() {
  if (controlState.flushing) return;
  controlState.flushing = true;
  try {
    while (controlState.queue.length > 0) {
      const batch = controlState.queue.splice(0, 20);
      if (!state.group?.allowControl || !state.modalInstanceId || !state.code) break;
      try {
        const resp = await fetch('/api/client/input', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: state.code,
            instanceId: state.modalInstanceId,
            viewerId: state.viewerId,
            events: batch,
          }),
        });
        if (resp.status === 409) {
          const data = await resp.json().catch(() => ({}));
          controlState.queue.length = 0;
          state.controlActive = false;
          closeControlWs();
          updateControlButtonUi();
          showToast(data.error || 'Another client is currently controlling this PC.');
          break;
        }
      } catch {
        // ignore transient network blip
      }
    }
  } finally {
    controlState.flushing = false;
    if (controlState.queue.length > 0) flushInputQueue();
  }
}

function sendRemoteInput(payload, forceSend = false) {
  if ((!state.controlActive && !forceSend) || !state.group?.allowControl || !state.modalInstanceId || !state.code) return;
  // Primary: zero-latency persistent WebSocket (~15ms, no HTTP round-trip wait!)
  if (controlState.ws && controlState.ws.readyState === WebSocket.OPEN) {
    try {
      controlState.ws.send(JSON.stringify(payload));
      return;
    } catch {
      // fall through to HTTP fallback
    }
  }
  const last = controlState.queue[controlState.queue.length - 1];
  if (last && last.type === 'move' && payload.type === 'move') {
    controlState.queue[controlState.queue.length - 1] = payload;
  } else if (last && last.type === 'move_rel' && payload.type === 'move_rel') {
    last.dx = Math.max(-400, Math.min(400, (last.dx || 0) + (payload.dx || 0)));
    last.dy = Math.max(-400, Math.min(400, (last.dy || 0) + (payload.dy || 0)));
  } else {
    if (controlState.queue.length > 40) controlState.queue.shift();
    controlState.queue.push(payload);
  }
  flushInputQueue();
}

function getNormalizedImageCoords(e, imgEl) {
  const rect = imgEl.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const natW = imgEl.naturalWidth || rect.width;
  const natH = imgEl.naturalHeight || rect.height;
  const imgAspect = natW / natH;
  const boxAspect = rect.width / rect.height;

  let renderW = rect.width;
  let renderH = rect.height;
  let offsetX = 0;
  let offsetY = 0;

  if (boxAspect > imgAspect) {
    renderW = rect.height * imgAspect;
    offsetX = (rect.width - renderW) / 2;
  } else {
    renderH = rect.width / imgAspect;
    offsetY = (rect.height - renderH) / 2;
  }

  const x = (e.clientX - rect.left - offsetX) / renderW;
  const y = (e.clientY - rect.top - offsetY) / renderH;
  return {
    x: Math.max(0, Math.min(1, x)),
    y: Math.max(0, Math.min(1, y)),
  };
}

function setRemoteKey(code, key, isDown) {
  if (isDown) {
    if (controlState.heldKeys.has(code)) return;
    controlState.heldKeys.set(code, key);
    sendRemoteInput({ type: 'key', key, code, action: 'down' });
  } else {
    if (!controlState.heldKeys.has(code)) return;
    controlState.heldKeys.delete(code);
    sendRemoteInput({ type: 'key', key, code, action: 'up' });
  }
}

function resetJoystickVisual() {
  controlState.joyPointerId = null;
  controlState.joyKeys.clear();
  const knob = mobileTouchOverlay?.querySelector('.touch-joystick-knob');
  if (knob) knob.style.transform = '';
}

function releaseAllHeldInputs() {
  if (controlState.heldButton) {
    sendRemoteInput({ type: 'up', x: 0.5, y: 0.5, button: controlState.heldButton }, true);
    controlState.heldButton = null;
    controlState.pointerId = null;
  }
  if (controlState.camPointerId !== null) {
    if (controlState.camMoved) {
      sendRemoteInput({ type: 'up', x: 0.5, y: 0.5, button: 'right' }, true);
    }
    controlState.camPointerId = null;
    controlState.camMoved = false;
  }
  if (controlState.camSwipePid !== null) {
    if (controlState.camSwipeMoved && controlState.camSwipeButton) {
      sendRemoteInput({ type: 'up', x: 0.5, y: 0.5, button: controlState.camSwipeButton }, true);
    }
    controlState.camSwipePid = null;
    controlState.camSwipeMoved = false;
    controlState.camSwipeButton = null;
  }
  resetJoystickVisual();
  mobileTouchOverlay?.querySelectorAll('.km-item').forEach((el) => {
    el.classList.remove('is-active');
    if (el.hasAttribute('aria-pressed')) el.setAttribute('aria-pressed', 'false');
  });
  for (const [code, key] of controlState.heldKeys.entries()) {
    sendRemoteInput({ type: 'key', key, code, action: 'up' }, true);
  }
  controlState.heldKeys.clear();
  controlState.accDx = 0;
  controlState.accDy = 0;
  controlState.camAccDx = 0;
  controlState.camAccDy = 0;
  controlState.camSwipeAccDx = 0;
  controlState.camSwipeAccDy = 0;
}

function syncCameraSheetUi() {
  const c = controlState.camCfg;
  if (mcCamEnabled) mcCamEnabled.checked = Boolean(c.enabled);
  if (mcCamBlockOutside) mcCamBlockOutside.checked = Boolean(c.blockOutsideClicks);
  if (mcCamSx) mcCamSx.value = String(c.sensX);
  if (mcCamSy) mcCamSy.value = String(c.sensY);
  if (mcCamSxVal) mcCamSxVal.textContent = `${Number(c.sensX).toFixed(1)}x`;
  if (mcCamSyVal) mcCamSyVal.textContent = `${Number(c.sensY).toFixed(1)}x`;
  mcCameraSheet?.querySelectorAll('[data-cam-trigger]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.camTrigger === c.trigger);
  });
  mcCameraSheet?.querySelectorAll('[data-cam-area]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.camArea === c.area);
  });
}

function updateControlButtonUi() {
  if (!modalControlBtn) return;
  const allowed = Boolean(state.group?.allowControl);
  modalControlBtn.classList.toggle('hidden', !allowed);
  if (!allowed && state.controlActive) {
    releaseAllHeldInputs();
    state.controlActive = false;
  }
  if (!state.controlActive) {
    controlState.panelOpen = false;
    controlState.editingKeymap = false;
    controlState.pickerMode = null;
    controlState.cameraSheetOpen = false;
  }
  modalControlBtn.setAttribute('aria-pressed', String(state.controlActive));
  modalControlBtn.classList.toggle('btn-primary', state.controlActive);
  modalControlBtn.textContent = state.controlActive ? 'Control: ON' : 'Control: OFF';

  const active = allowed && state.controlActive;
  modalPanelBtn?.classList.toggle('hidden', !active);
  if (modalPanelBtn) {
    modalPanelBtn.setAttribute('aria-pressed', String(controlState.panelOpen));
    modalPanelBtn.classList.toggle('btn-primary', controlState.panelOpen);
  }
  const sheetOpen = Boolean(controlState.pickerMode || controlState.cameraSheetOpen);
  mobileControlPanel?.classList.toggle('hidden', !(active && controlState.panelOpen && !sheetOpen));
  mcEditBar?.classList.toggle('hidden', !(active && controlState.editingKeymap && !sheetOpen));
  mcKeyPicker?.classList.toggle('hidden', !(active && controlState.pickerMode));
  mcCameraSheet?.classList.toggle('hidden', !(active && controlState.cameraSheetOpen));

  if (mcKeymapToggle) mcKeymapToggle.checked = controlState.touchPadVisible;
  mcModeTouch?.classList.toggle('is-active', controlState.touchMode === 'touch');
  mcModeMouse?.classList.toggle('is-active', controlState.touchMode === 'mouse');
  syncCameraSheetUi();

  const showOverlay = active && (controlState.touchPadVisible || controlState.editingKeymap) && !sheetOpen;
  mobileTouchOverlay?.classList.toggle('hidden', !showOverlay);
  mobileTouchOverlay?.classList.toggle('is-editing', controlState.editingKeymap);
  vmouseWidget?.classList.toggle(
    'hidden',
    !(active && controlState.touchMode === 'mouse' && !controlState.editingKeymap && !sheetOpen)
  );

  if (liveFrameImg) {
    liveFrameImg.draggable = false;
    liveFrameImg.style.cursor = state.controlActive ? 'crosshair' : '';
    liveFrameImg.style.touchAction = state.controlActive ? 'none' : '';
    liveFrameImg.style.userSelect = state.controlActive ? 'none' : '';
  }
}

modalControlBtn?.addEventListener('click', () => {
  if (!state.group?.allowControl) return;
  if (state.controlActive) {
    releaseAllHeldInputs();
    state.controlActive = false;
    closeControlWs();
  } else {
    state.controlActive = true;
    openControlWs();
  }
  modalControlBtn.blur();
  updateControlButtonUi();
  showToast(
    state.controlActive
      ? 'Remote Control ON (Real-Time WebSocket) — mouse & keyboard active (Esc to release).'
      : 'Remote Control OFF'
  );
});

liveFrameImg?.addEventListener('dragstart', (e) => {
  if (state.controlActive) e.preventDefault();
});

liveFrameImg?.addEventListener('contextmenu', (e) => {
  if (!state.controlActive) return;
  e.preventDefault();
});

liveFrameImg?.addEventListener('pointerdown', (e) => {
  if (!state.controlActive || controlState.editingKeymap || controlState.pickerMode || controlState.cameraSheetOpen) return;
  e.preventDefault();
  if (document.activeElement && document.activeElement !== document.body) {
    document.activeElement.blur?.();
  }
  if (controlState.panelOpen) {
    controlState.panelOpen = false;
    updateControlButtonUi();
  }
  // Touch interaction: 3D Camera swipe + optional blockOutsideClicks
  if (e.pointerType === 'touch') {
    const rect = liveFrameImg.getBoundingClientRect();
    const inCamArea =
      controlState.camCfg.enabled &&
      (controlState.camCfg.area === 'full' || e.clientX >= rect.left + rect.width / 2);
    if (inCamArea) {
      controlState.camSwipePid = e.pointerId;
      controlState.camSwipeDownX = e.clientX;
      controlState.camSwipeDownY = e.clientY;
      controlState.camSwipeLastX = e.clientX;
      controlState.camSwipeLastY = e.clientY;
      controlState.camSwipeMoved = false;
      controlState.camSwipeButton = null;
      controlState.camSwipeAccDx = 0;
      controlState.camSwipeAccDy = 0;
      try { liveFrameImg.setPointerCapture(e.pointerId); } catch {}
      return;
    }
    if (controlState.touchPadVisible && controlState.camCfg.blockOutsideClicks) return;
  }
  const coords = getNormalizedImageCoords(e, liveFrameImg);
  if (!coords) return;
  controlState.virtualX = coords.x;
  controlState.virtualY = coords.y;
  const button = e.button === 2 ? 'right' : e.button === 1 ? 'middle' : 'left';
  controlState.heldButton = button;
  controlState.pointerId = e.pointerId;
  controlState.lastX = e.clientX;
  controlState.lastY = e.clientY;
  controlState.accDx = 0;
  controlState.accDy = 0;
  try {
    liveFrameImg.setPointerCapture(e.pointerId);
  } catch {
    // ignore if synthetic pointer
  }
  sendRemoteInput({ type: 'down', x: coords.x, y: coords.y, button });
});

liveFrameImg?.addEventListener('pointermove', (e) => {
  if (!state.controlActive) return;
  const now = performance.now();
  if (controlState.camSwipePid === e.pointerId) {
    e.preventDefault();
    const dx = e.clientX - controlState.camSwipeLastX;
    const dy = e.clientY - controlState.camSwipeLastY;
    controlState.camSwipeLastX = e.clientX;
    controlState.camSwipeLastY = e.clientY;
    controlState.camSwipeAccDx += dx;
    controlState.camSwipeAccDy += dy;
    if (!controlState.camSwipeMoved && Math.hypot(e.clientX - controlState.camSwipeDownX, e.clientY - controlState.camSwipeDownY) > 5) {
      controlState.camSwipeMoved = true;
      const trig = controlState.camCfg.trigger;
      if (trig === 'left' || trig === 'right' || trig === 'middle') {
        controlState.camSwipeButton = trig;
        sendRemoteInput({ type: 'down', x: 0.5, y: 0.5, button: trig });
      }
    }
    if (!controlState.camSwipeMoved || now - controlState.camSwipeSentAt < 12) return;
    controlState.camSwipeSentAt = now;
    const sendDx = Math.round(controlState.camSwipeAccDx * controlState.camCfg.sensX);
    const sendDy = Math.round(controlState.camSwipeAccDy * controlState.camCfg.sensY);
    controlState.camSwipeAccDx = 0;
    controlState.camSwipeAccDy = 0;
    if (sendDx !== 0 || sendDy !== 0) {
      sendRemoteInput({ type: 'move_rel', dx: sendDx, dy: sendDy });
    }
    return;
  }
  if (!controlState.heldButton) {
    // 60Hz real-time cursor tracking over WebSocket (agent auto-drops stale moves -> 0 queue lag)
    const wsOpen = controlState.ws && controlState.ws.readyState === WebSocket.OPEN;
    if ((!wsOpen && controlState.flushing) || now - controlState.lastHoverSentAt < (wsOpen ? 16 : 45)) return;
    controlState.lastHoverSentAt = now;
    const coords = getNormalizedImageCoords(e, liveFrameImg);
    if (coords) {
      sendRemoteInput({ type: 'move', x: coords.x, y: coords.y, button: 'left' });
    }
    return;
  }
  e.preventDefault();
  const dx = e.clientX - controlState.lastX;
  const dy = e.clientY - controlState.lastY;
  controlState.lastX = e.clientX;
  controlState.lastY = e.clientY;
  controlState.accDx += dx;
  controlState.accDy += dy;

  if (now - controlState.lastMoveSentAt < 8) return;
  controlState.lastMoveSentAt = now;

  if (controlState.heldButton === 'right') {
    const sendDx = Math.round(controlState.accDx * 1.6);
    const sendDy = Math.round(controlState.accDy * 1.6);
    controlState.accDx = 0;
    controlState.accDy = 0;
    if (sendDx !== 0 || sendDy !== 0) {
      sendRemoteInput({ type: 'move_rel', dx: sendDx, dy: sendDy });
    }
  } else {
    controlState.accDx = 0;
    controlState.accDy = 0;
    const coords = getNormalizedImageCoords(e, liveFrameImg);
    if (coords) {
      sendRemoteInput({ type: 'move', x: coords.x, y: coords.y, button: controlState.heldButton });
    }
  }
});

function handlePointerRelease(e) {
  if (controlState.camSwipePid === e.pointerId) {
    const moved = controlState.camSwipeMoved;
    const btn = controlState.camSwipeButton;
    controlState.camSwipePid = null;
    controlState.camSwipeMoved = false;
    controlState.camSwipeButton = null;
    try {
      if (liveFrameImg?.hasPointerCapture?.(e.pointerId)) liveFrameImg.releasePointerCapture(e.pointerId);
    } catch {}
    if (moved) {
      if (controlState.camSwipeAccDx || controlState.camSwipeAccDy) {
        const dx = Math.round(controlState.camSwipeAccDx * controlState.camCfg.sensX);
        const dy = Math.round(controlState.camSwipeAccDy * controlState.camCfg.sensY);
        if (dx || dy) sendRemoteInput({ type: 'move_rel', dx, dy });
      }
      if (btn) sendRemoteInput({ type: 'up', x: 0.5, y: 0.5, button: btn });
    } else if (!(controlState.touchPadVisible && controlState.camCfg.blockOutsideClicks)) {
      const coords = getNormalizedImageCoords(e, liveFrameImg);
      if (coords) {
        controlState.virtualX = coords.x;
        controlState.virtualY = coords.y;
        sendRemoteInput({ type: 'click', x: coords.x, y: coords.y, button: 'left' });
      }
    }
    controlState.camSwipeAccDx = 0;
    controlState.camSwipeAccDy = 0;
    return;
  }
  if (!controlState.heldButton) return;
  const button = controlState.heldButton;
  const pid = controlState.pointerId;
  controlState.heldButton = null;
  controlState.pointerId = null;
  if (button === 'right' && (controlState.accDx || controlState.accDy)) {
    const sendDx = Math.round(controlState.accDx * 1.6);
    const sendDy = Math.round(controlState.accDy * 1.6);
    if (sendDx !== 0 || sendDy !== 0) {
      sendRemoteInput({ type: 'move_rel', dx: sendDx, dy: sendDy });
    }
  }
  controlState.accDx = 0;
  controlState.accDy = 0;
  try {
    if (pid !== null && liveFrameImg?.hasPointerCapture?.(pid)) {
      liveFrameImg.releasePointerCapture(pid);
    }
  } catch {
    // ignore
  }
  const coords = liveFrameImg ? getNormalizedImageCoords(e, liveFrameImg) : null;
  sendRemoteInput({ type: 'up', x: coords?.x ?? 0.5, y: coords?.y ?? 0.5, button });
}

liveFrameImg?.addEventListener('pointerup', handlePointerRelease);
liveFrameImg?.addEventListener('pointercancel', handlePointerRelease);

liveFrameImg?.addEventListener(
  'wheel',
  (e) => {
    if (!state.controlActive) return;
    e.preventDefault();
    const coords = getNormalizedImageCoords(e, liveFrameImg);
    sendRemoteInput({ type: 'wheel', x: coords?.x ?? 0.5, y: coords?.y ?? 0.5, deltaY: e.deltaY });
  },
  { passive: false }
);

document.addEventListener(
  'keydown',
  (e) => {
    if (!state.controlActive || !liveDialog.open) return;
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.target && ['SELECT', 'BUTTON'].includes(e.target.tagName)) {
      e.target.blur?.();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      releaseAllHeldInputs();
      state.controlActive = false;
      closeControlWs();
      updateControlButtonUi();
      showToast('Remote Control OFF');
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const repeatableKeys = new Set(['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
    if (e.repeat) {
      if (repeatableKeys.has(e.key)) {
        sendRemoteInput({ type: 'key', key: e.key, code: e.code || '', action: 'press' });
      }
      return;
    }
    const keyCode = e.code || e.key;
    controlState.heldKeys.set(keyCode, e.key);
    sendRemoteInput({ type: 'key', key: e.key, code: e.code || '', action: 'down' });
  },
  { capture: true }
);

document.addEventListener(
  'keyup',
  (e) => {
    if (!state.controlActive || !liveDialog.open) return;
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    const keyCode = e.code || e.key;
    controlState.heldKeys.delete(keyCode);
    sendRemoteInput({ type: 'key', key: e.key, code: e.code || '', action: 'up' });
  },
  { capture: true }
);

window.addEventListener('blur', () => {
  if (state.controlActive) releaseAllHeldInputs();
});

// Hover & Hold Description Pill for every control button
let tipHideTimer = null;
let tipHoldTimer = null;
function showControlTip(text, autoHideMs = 0) {
  if (!mcTipPill || !text) return;
  clearTimeout(tipHideTimer);
  mcTipPill.textContent = text;
  mcTipPill.classList.remove('hidden');
  if (autoHideMs > 0) {
    tipHideTimer = setTimeout(() => mcTipPill.classList.add('hidden'), autoHideMs);
  }
}
function hideControlTip() {
  clearTimeout(tipHideTimer);
  clearTimeout(tipHoldTimer);
  mcTipPill?.classList.add('hidden');
}

liveDialog?.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const el = e.target.closest?.('[data-tip]');
  if (el?.dataset.tip) showControlTip(el.dataset.tip);
});
liveDialog?.addEventListener('pointerout', (e) => {
  if (e.pointerType !== 'mouse') return;
  if (e.target.closest?.('[data-tip]')) hideControlTip();
});
liveDialog?.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  const el = e.target.closest?.('[data-tip]');
  clearTimeout(tipHoldTimer);
  if (el?.dataset.tip) {
    tipHoldTimer = setTimeout(() => showControlTip(el.dataset.tip, 2600), 380);
  }
});
liveDialog?.addEventListener('pointerup', () => clearTimeout(tipHoldTimer));
liveDialog?.addEventListener('pointercancel', () => clearTimeout(tipHoldTimer));

// Organized Controls Panel + Edit Bar + Visual Single/Combo Key Picker + 3D Camera Sheet + Virtual Mouse
modalPanelBtn?.addEventListener('click', () => {
  modalPanelBtn.blur();
  controlState.panelOpen = !controlState.panelOpen;
  updateControlButtonUi();
});
mcPanelClose?.addEventListener('click', () => {
  controlState.panelOpen = false;
  updateControlButtonUi();
});
mcKeymapToggle?.addEventListener('change', () => {
  controlState.touchPadVisible = mcKeymapToggle.checked;
  if (!controlState.touchPadVisible) releaseAllHeldInputs();
  updateControlButtonUi();
});
mcModeTouch?.addEventListener('click', () => {
  controlState.touchMode = 'touch';
  updateControlButtonUi();
  showControlTip('Touch Mode: tap directly anywhere on screen to click', 2000);
});
mcModeMouse?.addEventListener('click', () => {
  controlState.touchMode = 'mouse';
  controlState.panelOpen = false;
  updateControlButtonUi();
  showControlTip('Virtual Mouse ON: drag bottom grip to move, L/R to click, ▲/▼ to scroll', 2600);
});
vmouseClose?.addEventListener('click', () => {
  controlState.touchMode = 'touch';
  updateControlButtonUi();
});

function enterEditMode() {
  controlState.keymapBackup = controlState.keymap.map((k) => ({ ...k }));
  controlState.panelOpen = false;
  controlState.touchPadVisible = true;
  controlState.editingKeymap = true;
  releaseAllHeldInputs();
  updateControlButtonUi();
  showControlTip('Drag buttons to move. Tap + Single Key, + Combo Key, or 3D Camera.', 3000);
}

mcEditBtn?.addEventListener('click', enterEditMode);
mcSaveKeysBtn?.addEventListener('click', () => {
  localStorage.setItem('clover_keymap_v2', JSON.stringify(controlState.keymap));
  controlState.keymapBackup = null;
  controlState.editingKeymap = false;
  updateControlButtonUi();
  showToast('Key mapping saved.');
});
mcCancelKeysBtn?.addEventListener('click', () => {
  if (controlState.keymapBackup) {
    controlState.keymap = controlState.keymapBackup;
    controlState.keymapBackup = null;
    renderKeymapOverlay();
  }
  controlState.editingKeymap = false;
  updateControlButtonUi();
});
mcResetKeysBtn?.addEventListener('click', () => {
  controlState.keymap = DEFAULT_KEYMAP.map((k) => ({ ...k }));
  renderKeymapOverlay();
  showControlTip('Default Roblox key layout restored (tap Save to keep)', 2200);
});
mcClearKeysBtn?.addEventListener('click', () => {
  controlState.keymap = [];
  renderKeymapOverlay();
  showControlTip('All keys cleared. Use + Single Key to add buttons back.', 2200);
});

// 3D Camera Settings Sheet (Image 7)
function saveCamCfg() {
  localStorage.setItem('clover_cam_cfg_v1', JSON.stringify(controlState.camCfg));
  syncCameraSheetUi();
}
function openCameraSheet() {
  controlState.panelOpen = false;
  controlState.cameraSheetOpen = true;
  updateControlButtonUi();
}
mcCamBtn?.addEventListener('click', openCameraSheet);
mcEditCamBtn?.addEventListener('click', openCameraSheet);
mcCamBack?.addEventListener('click', () => {
  controlState.cameraSheetOpen = false;
  updateControlButtonUi();
});
mcCamEnabled?.addEventListener('change', () => {
  controlState.camCfg.enabled = mcCamEnabled.checked;
  saveCamCfg();
});
mcCamBlockOutside?.addEventListener('change', () => {
  controlState.camCfg.blockOutsideClicks = mcCamBlockOutside.checked;
  saveCamCfg();
});
mcCamSx?.addEventListener('input', () => {
  controlState.camCfg.sensX = Number(mcCamSx.value) || 2.0;
  saveCamCfg();
});
mcCamSy?.addEventListener('input', () => {
  controlState.camCfg.sensY = Number(mcCamSy.value) || 2.0;
  saveCamCfg();
});
mcCameraSheet?.querySelectorAll('[data-cam-trigger]').forEach((btn) => {
  btn.addEventListener('click', () => {
    controlState.camCfg.trigger = btn.dataset.camTrigger;
    saveCamCfg();
  });
});
mcCameraSheet?.querySelectorAll('[data-cam-area]').forEach((btn) => {
  btn.addEventListener('click', () => {
    controlState.camCfg.area = btn.dataset.camArea;
    saveCamCfg();
  });
});

// Visual Single Key & Combo Key Picker (Images 5 & 6)
const PICKER_KB_ROWS = [
  [
    { label: 'Esc', code: 'Escape', key: 'Escape' },
    ...Array.from({ length: 12 }, (_, i) => ({ label: `F${i + 1}`, code: `F${i + 1}`, key: `F${i + 1}` })),
  ],
  [
    { label: '`', code: 'Backquote', key: '`' },
    ...'1234567890'.split('').map((d) => ({ label: d, code: `Digit${d}`, key: d })),
    { label: '-', code: 'Minus', key: '-' },
    { label: '=', code: 'Equal', key: '=' },
    { label: '⌫', code: 'Backspace', key: 'Backspace', wide: true },
  ],
  [
    { label: 'Tab', code: 'Tab', key: 'Tab', wide: true },
    ...'QWERTYUIOP'.split('').map((c) => ({ label: c, code: `Key${c}`, key: c.toLowerCase() })),
    { label: '[', code: 'BracketLeft', key: '[' },
    { label: ']', code: 'BracketRight', key: ']' },
    { label: '\\', code: 'Backslash', key: '\\' },
  ],
  [
    { label: 'Caps', code: 'CapsLock', key: 'CapsLock', wide: true },
    ...'ASDFGHJKL'.split('').map((c) => ({ label: c, code: `Key${c}`, key: c.toLowerCase() })),
    { label: ';', code: 'Semicolon', key: ';' },
    { label: "'", code: 'Quote', key: "'" },
    { label: 'Enter', code: 'Enter', key: 'Enter', wide: true },
  ],
  [
    { label: 'Shift', code: 'ShiftLeft', key: 'Shift', wide: true },
    ...'ZXCVBNM'.split('').map((c) => ({ label: c, code: `Key${c}`, key: c.toLowerCase() })),
    { label: ',', code: 'Comma', key: ',' },
    { label: '.', code: 'Period', key: '.' },
    { label: '/', code: 'Slash', key: '/' },
    { label: 'Shift', code: 'ShiftRight', key: 'Shift', wide: true },
  ],
  [
    { label: 'Ctrl', code: 'ControlLeft', key: 'Control', wide: true },
    { label: 'Alt', code: 'AltLeft', key: 'Alt' },
    { label: 'Space', code: 'Space', key: ' ', space: true },
    { label: '←', code: 'ArrowLeft', key: 'ArrowLeft' },
    { label: '↑', code: 'ArrowUp', key: 'ArrowUp' },
    { label: '↓', code: 'ArrowDown', key: 'ArrowDown' },
    { label: '→', code: 'ArrowRight', key: 'ArrowRight' },
    { label: 'Del', code: 'Delete', key: 'Delete' },
  ],
];

const PICKER_MOUSE_ITEMS = [
  { label: 'L-Click', kind: 'mouse', button: 'left' },
  { label: 'R-Click', kind: 'mouse', button: 'right' },
  { label: 'M-Click', kind: 'mouse', button: 'middle' },
  { label: 'Scroll ↑', kind: 'wheel', deltaY: -120 },
  { label: 'Scroll ↓', kind: 'wheel', deltaY: 120 },
];

const PICKER_SPECIAL_ITEMS = [
  { label: 'WASD Joystick', kind: 'joystick', size: 108 },
  { label: '3D Cam Pad', kind: 'cam', size: 58, cls: 'km-cam' },
  { label: 'Shift Toggle', kind: 'toggle', code: 'ShiftLeft', key: 'Shift', size: 48 },
];

function renderComboSlots() {
  if (!mcComboSlots) return;
  mcComboSlots.replaceChildren();
  const count = Math.max(2, Math.min(4, controlState.comboDraft.length + (controlState.comboDraft.length < 4 ? 1 : 0)));
  for (let i = 0; i < count; i++) {
    if (i > 0) {
      const plus = document.createElement('span');
      plus.textContent = '+';
      mcComboSlots.append(plus);
    }
    const chip = document.createElement('span');
    const item = controlState.comboDraft[i];
    chip.className = `mc-combo-chip${item ? ' is-filled' : ''}`;
    chip.textContent = item ? item.label : 'Add';
    mcComboSlots.append(chip);
  }
}

function renderKeyPicker() {
  if (!mcPickerGrid) return;
  const isCombo = controlState.pickerMode === 'combo';
  if (mcPickerTitle) {
    mcPickerTitle.textContent = isCombo
      ? 'Tap 2–4 keys below to create a Combo button.'
      : 'Tap any key below to add it to the screen.';
  }
  mcComboActions?.classList.toggle('hidden', !isCombo);
  mcComboSlots?.classList.toggle('hidden', !isCombo);
  mcPickerSpecialTab?.classList.toggle('hidden', isCombo);
  if (isCombo) renderComboSlots();

  mcKeyPicker?.querySelectorAll('[data-picker-tab]').forEach((t) => {
    t.classList.toggle('is-active', t.dataset.pickerTab === controlState.pickerTab);
  });

  mcPickerGrid.replaceChildren();
  const addPickedItem = (spec) => {
    if (isCombo) {
      if (controlState.comboDraft.length >= 4) return;
      if (spec.kind === 'wheel' || spec.kind === 'joystick' || spec.kind === 'cam') return;
      controlState.comboDraft.push(spec);
      renderComboSlots();
      return;
    }
    const offset = (controlState.keymap.length % 5) * 4;
    controlState.keymap.push({
      id: `k_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      kind: spec.kind || 'key',
      label: spec.label,
      code: spec.code || '',
      key: spec.key || '',
      button: spec.button,
      deltaY: spec.deltaY,
      cls: spec.cls || '',
      size: spec.size || (spec.label.length > 3 ? 54 : 46),
      x: 42 + offset,
      y: 44 + offset,
    });
    controlState.pickerMode = null;
    renderKeymapOverlay();
    updateControlButtonUi();
    showControlTip(`Added "${spec.label}" — drag to position it, then tap Save.`, 2400);
  };

  if (controlState.pickerTab === 'main') {
    for (const row of PICKER_KB_ROWS) {
      const rowEl = document.createElement('div');
      rowEl.className = 'mc-kb-row';
      for (const k of row) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `mc-kbtn${k.space ? ' mc-kbtn-space' : k.wide ? ' mc-kbtn-wide' : ''}`;
        btn.textContent = k.label;
        btn.addEventListener('click', () => addPickedItem({ kind: 'key', ...k }));
        rowEl.append(btn);
      }
      mcPickerGrid.append(rowEl);
    }
  } else if (controlState.pickerTab === 'mouse') {
    const rowEl = document.createElement('div');
    rowEl.className = 'mc-kb-row';
    for (const m of PICKER_MOUSE_ITEMS) {
      if (isCombo && m.kind === 'wheel') continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mc-kbtn mc-kbtn-wide';
      btn.textContent = m.label;
      btn.addEventListener('click', () => addPickedItem(m));
      rowEl.append(btn);
    }
    mcPickerGrid.append(rowEl);
  } else {
    const rowEl = document.createElement('div');
    rowEl.className = 'mc-kb-row';
    for (const sp of PICKER_SPECIAL_ITEMS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mc-kbtn mc-kbtn-wide';
      btn.textContent = sp.label;
      btn.addEventListener('click', () => addPickedItem(sp));
      rowEl.append(btn);
    }
    mcPickerGrid.append(rowEl);
  }
}

mcSingleKeyBtn?.addEventListener('click', () => {
  controlState.pickerMode = 'single';
  controlState.pickerTab = 'main';
  renderKeyPicker();
  updateControlButtonUi();
});
mcComboKeyBtn?.addEventListener('click', () => {
  controlState.pickerMode = 'combo';
  controlState.pickerTab = 'main';
  controlState.comboDraft = [];
  renderKeyPicker();
  updateControlButtonUi();
});
mcPickerBack?.addEventListener('click', () => {
  controlState.pickerMode = null;
  updateControlButtonUi();
});
mcComboClear?.addEventListener('click', () => {
  controlState.comboDraft = [];
  renderComboSlots();
});
mcComboSave?.addEventListener('click', () => {
  if (controlState.comboDraft.length < 2) {
    showControlTip('Select at least 2 keys for a combo.', 2000);
    return;
  }
  const label = controlState.comboDraft.map((k) => k.label).join('+');
  controlState.keymap.push({
    id: `c_${Date.now()}`,
    kind: 'combo',
    label,
    keys: controlState.comboDraft.map((k) => ({ kind: k.kind || 'key', code: k.code || '', key: k.key || '', button: k.button })),
    cls: 'km-combo',
    size: 56,
    x: 50,
    y: 48,
  });
  controlState.comboDraft = [];
  controlState.pickerMode = null;
  renderKeymapOverlay();
  updateControlButtonUi();
  showControlTip(`Added combo "${label}" — drag to position, then tap Save.`, 2400);
});
mcKeyPicker?.querySelectorAll('[data-picker-tab]').forEach((tab) => {
  tab.addEventListener('click', () => {
    controlState.pickerTab = tab.dataset.pickerTab;
    renderKeyPicker();
  });
});

const SHIFTED_CHARS = new Set('~!@#$%^&*()_+{}|:"<>?');
function sendMobileChar(ch) {
  const needsShift = (ch >= 'A' && ch <= 'Z') || SHIFTED_CHARS.has(ch);
  if (needsShift) sendRemoteInput({ type: 'key', key: 'Shift', code: 'ShiftLeft', action: 'down' });
  sendRemoteInput({ type: 'key', key: ch, code: '', action: 'press' });
  if (needsShift) sendRemoteInput({ type: 'key', key: 'Shift', code: 'ShiftLeft', action: 'up' });
}

mcKbBtn?.addEventListener('click', () => {
  if (!state.controlActive || !mobileKbInput) return;
  controlState.panelOpen = false;
  updateControlButtonUi();
  mobileKbInput.value = '';
  mobileKbInput.focus({ preventScroll: true });
});

mobileKbInput?.addEventListener('input', () => {
  if (!state.controlActive) {
    mobileKbInput.value = '';
    return;
  }
  const text = mobileKbInput.value;
  mobileKbInput.value = '';
  for (const ch of text) sendMobileChar(ch);
});

mobileKbInput?.addEventListener('keydown', (e) => {
  if (!state.controlActive) return;
  if (e.key === 'Backspace' || e.key === 'Enter' || e.key === 'Tab') {
    e.preventDefault();
    sendRemoteInput({ type: 'key', key: e.key, code: e.key, action: 'press' });
  }
});

function attachEditDrag(el, item) {
  let pid = null;
  el.addEventListener('pointerdown', (e) => {
    if (!controlState.editingKeymap) return;
    if (e.target.closest('.km-del')) return;
    e.preventDefault();
    e.stopPropagation();
    pid = e.pointerId;
    try { el.setPointerCapture(pid); } catch {}
  });
  el.addEventListener('pointermove', (e) => {
    if (!controlState.editingKeymap || pid !== e.pointerId || !mobileTouchOverlay) return;
    e.preventDefault();
    e.stopPropagation();
    const r = mobileTouchOverlay.getBoundingClientRect();
    item.x = Math.max(5, Math.min(95, ((e.clientX - r.left) / Math.max(1, r.width)) * 100));
    item.y = Math.max(8, Math.min(94, ((e.clientY - r.top) / Math.max(1, r.height)) * 100));
    el.style.left = `${item.x.toFixed(1)}%`;
    el.style.top = `${item.y.toFixed(1)}%`;
  });
  const end = (e) => {
    if (pid !== e.pointerId) return;
    pid = null;
    try { if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch {}
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

function renderKeymapOverlay() {
  if (!mobileTouchOverlay) return;
  mobileTouchOverlay.replaceChildren();
  const keyNames = { KeyW: 'w', KeyS: 's', KeyA: 'a', KeyD: 'd' };

  for (const item of controlState.keymap) {
    const el = document.createElement(item.kind === 'joystick' || item.kind === 'cam' ? 'div' : 'button');
    if (el.tagName === 'BUTTON') el.type = 'button';
    el.className = `km-item${item.kind === 'joystick' ? ' km-joy' : ''}${item.cls ? ` ${item.cls}` : ''}`;
    el.style.left = `${item.x}%`;
    el.style.top = `${item.y}%`;
    if (item.kind !== 'joystick') {
      el.style.width = `${item.size || 46}px`;
      el.style.height = `${item.size || 46}px`;
      el.textContent = item.label;
    } else {
      el.innerHTML =
        '<span class="touch-joy-hint touch-joy-n">W</span><span class="touch-joy-hint touch-joy-s">S</span>' +
        '<span class="touch-joy-hint touch-joy-w">A</span><span class="touch-joy-hint touch-joy-e">D</span>' +
        '<div class="touch-joystick-knob"></div>';
    }

    const del = document.createElement('span');
    del.className = 'km-del';
    del.textContent = '×';
    del.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      controlState.keymap = controlState.keymap.filter((k) => k.id !== item.id);
      renderKeymapOverlay();
    });
    el.append(del);

    attachEditDrag(el, item);

    if (item.kind === 'joystick') {
      const knob = el.querySelector('.touch-joystick-knob');
      const updateJoy = (e) => {
        const rect = el.getBoundingClientRect();
        const maxR = rect.width * 0.34;
        let dx = e.clientX - (rect.left + rect.width / 2);
        let dy = e.clientY - (rect.top + rect.height / 2);
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
        if (knob) knob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        const dead = 12;
        const next = new Set();
        if (dy < -dead) next.add('KeyW');
        if (dy > dead) next.add('KeyS');
        if (dx < -dead) next.add('KeyA');
        if (dx > dead) next.add('KeyD');
        for (const code of ['KeyW', 'KeyS', 'KeyA', 'KeyD']) {
          const want = next.has(code);
          const had = controlState.joyKeys.has(code);
          if (want && !had) { controlState.joyKeys.add(code); setRemoteKey(code, keyNames[code], true); }
          else if (!want && had) { controlState.joyKeys.delete(code); setRemoteKey(code, keyNames[code], false); }
        }
      };
      const releaseJoy = (e) => {
        if (controlState.joyPointerId !== e.pointerId) return;
        try { if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch {}
        for (const code of [...controlState.joyKeys]) setRemoteKey(code, keyNames[code], false);
        resetJoystickVisual();
      };
      el.addEventListener('pointerdown', (e) => {
        if (!state.controlActive || controlState.editingKeymap) return;
        e.preventDefault(); e.stopPropagation();
        controlState.joyPointerId = e.pointerId;
        try { el.setPointerCapture(e.pointerId); } catch {}
        updateJoy(e);
      });
      el.addEventListener('pointermove', (e) => {
        if (controlState.joyPointerId !== e.pointerId) return;
        e.preventDefault(); e.stopPropagation();
        updateJoy(e);
      });
      el.addEventListener('pointerup', releaseJoy);
      el.addEventListener('pointercancel', releaseJoy);
    } else if (item.kind === 'cam') {
      const releaseCam = (e) => {
        if (controlState.camPointerId !== e.pointerId) return;
        const wasDrag = controlState.camMoved;
        controlState.camPointerId = null;
        controlState.camMoved = false;
        el.classList.remove('is-active');
        try { if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch {}
        if (wasDrag) {
          if (controlState.camAccDx || controlState.camAccDy) {
            sendRemoteInput({ type: 'move_rel', dx: Math.round(controlState.camAccDx * controlState.camCfg.sensX), dy: Math.round(controlState.camAccDy * controlState.camCfg.sensY) });
          }
          sendRemoteInput({ type: 'up', x: 0.5, y: 0.5, button: 'right' });
        } else {
          sendRemoteInput({ type: 'click', x: controlState.virtualX, y: controlState.virtualY, button: 'right' });
        }
        controlState.camAccDx = 0; controlState.camAccDy = 0;
      };
      el.addEventListener('pointerdown', (e) => {
        if (!state.controlActive || controlState.editingKeymap) return;
        e.preventDefault(); e.stopPropagation();
        controlState.camPointerId = e.pointerId;
        controlState.camLastX = e.clientX; controlState.camLastY = e.clientY;
        controlState.camMoved = false; controlState.camAccDx = 0; controlState.camAccDy = 0;
        el.classList.add('is-active');
        try { el.setPointerCapture(e.pointerId); } catch {}
      });
      el.addEventListener('pointermove', (e) => {
        if (controlState.camPointerId !== e.pointerId) return;
        e.preventDefault(); e.stopPropagation();
        controlState.camAccDx += e.clientX - controlState.camLastX;
        controlState.camAccDy += e.clientY - controlState.camLastY;
        controlState.camLastX = e.clientX; controlState.camLastY = e.clientY;
        if (!controlState.camMoved && Math.hypot(controlState.camAccDx, controlState.camAccDy) > 4) {
          controlState.camMoved = true;
          sendRemoteInput({ type: 'down', x: 0.5, y: 0.5, button: 'right' });
        }
        const now = performance.now();
        if (!controlState.camMoved || now - controlState.camLastSentAt < 12) return;
        controlState.camLastSentAt = now;
        const dx = Math.round(controlState.camAccDx * controlState.camCfg.sensX);
        const dy = Math.round(controlState.camAccDy * controlState.camCfg.sensY);
        controlState.camAccDx = 0; controlState.camAccDy = 0;
        if (dx || dy) sendRemoteInput({ type: 'move_rel', dx, dy });
      });
      el.addEventListener('pointerup', releaseCam);
      el.addEventListener('pointercancel', releaseCam);
    } else if (item.kind === 'toggle') {
      el.setAttribute('aria-pressed', 'false');
      el.addEventListener('pointerdown', (e) => {
        if (!state.controlActive || controlState.editingKeymap) return;
        e.preventDefault(); e.stopPropagation();
        const next = el.getAttribute('aria-pressed') !== 'true';
        el.setAttribute('aria-pressed', String(next));
        setRemoteKey(item.code || item.key, item.key, next);
      });
    } else if (item.kind === 'mouse') {
      let activePid = null;
      const rel = (e) => {
        if (activePid !== e.pointerId) return;
        activePid = null;
        el.classList.remove('is-active');
        try { if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch {}
        sendRemoteInput({ type: 'up', x: controlState.virtualX, y: controlState.virtualY, button: item.button || 'left' });
      };
      el.addEventListener('pointerdown', (e) => {
        if (!state.controlActive || controlState.editingKeymap) return;
        e.preventDefault(); e.stopPropagation();
        activePid = e.pointerId;
        el.classList.add('is-active');
        try { el.setPointerCapture(e.pointerId); } catch {}
        sendRemoteInput({ type: 'down', x: controlState.virtualX, y: controlState.virtualY, button: item.button || 'left' });
      });
      el.addEventListener('pointerup', rel);
      el.addEventListener('pointercancel', rel);
    } else if (item.kind === 'wheel') {
      el.addEventListener('pointerdown', (e) => {
        if (!state.controlActive || controlState.editingKeymap) return;
        e.preventDefault(); e.stopPropagation();
        el.classList.add('is-active');
        sendRemoteInput({ type: 'wheel', x: controlState.virtualX, y: controlState.virtualY, deltaY: item.deltaY || -120 });
        setTimeout(() => el.classList.remove('is-active'), 110);
      });
    } else if (item.kind === 'combo' && Array.isArray(item.keys)) {
      let activePid = null;
      const rel = (e) => {
        if (activePid !== e.pointerId) return;
        activePid = null;
        el.classList.remove('is-active');
        try { if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch {}
        for (let i = item.keys.length - 1; i >= 0; i--) {
          const k = item.keys[i];
          if (k.kind === 'mouse') sendRemoteInput({ type: 'up', x: controlState.virtualX, y: controlState.virtualY, button: k.button || 'left' });
          else setRemoteKey(k.code || k.key, k.key, false);
        }
      };
      el.addEventListener('pointerdown', (e) => {
        if (!state.controlActive || controlState.editingKeymap) return;
        e.preventDefault(); e.stopPropagation();
        activePid = e.pointerId;
        el.classList.add('is-active');
        try { el.setPointerCapture(e.pointerId); } catch {}
        for (const k of item.keys) {
          if (k.kind === 'mouse') sendRemoteInput({ type: 'down', x: controlState.virtualX, y: controlState.virtualY, button: k.button || 'left' });
          else setRemoteKey(k.code || k.key, k.key, true);
        }
      });
      el.addEventListener('pointerup', rel);
      el.addEventListener('pointercancel', rel);
    } else {
      let activePid = null;
      const rel = (e) => {
        if (activePid !== e.pointerId) return;
        activePid = null;
        el.classList.remove('is-active');
        try { if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch {}
        setRemoteKey(item.code || item.key, item.key, false);
      };
      el.addEventListener('pointerdown', (e) => {
        if (!state.controlActive || controlState.editingKeymap) return;
        e.preventDefault(); e.stopPropagation();
        activePid = e.pointerId;
        el.classList.add('is-active');
        try { el.setPointerCapture(e.pointerId); } catch {}
        setRemoteKey(item.code || item.key, item.key, true);
      });
      el.addEventListener('pointerup', rel);
      el.addEventListener('pointercancel', rel);
    }
    mobileTouchOverlay.append(el);
  }
}

renderKeymapOverlay();

// Sleek Draggable Virtual Mouse Widget (Image 2 style)
function getVmouseTipCoords() {
  if (!vmouseWidget || !liveFrameImg) return { x: controlState.virtualX, y: controlState.virtualY };
  const wr = vmouseWidget.getBoundingClientRect();
  return getNormalizedImageCoords({ clientX: wr.left - 8, clientY: wr.top - 8 }, liveFrameImg) || { x: 0.5, y: 0.5 };
}

if (vmouseDrag && vmouseWidget) {
  let dragPid = null;
  let offX = 0;
  let offY = 0;
  let lastSent = 0;
  vmouseDrag.addEventListener('pointerdown', (e) => {
    if (!state.controlActive) return;
    e.preventDefault(); e.stopPropagation();
    const wr = vmouseWidget.getBoundingClientRect();
    dragPid = e.pointerId;
    offX = e.clientX - wr.left;
    offY = e.clientY - wr.top;
    try { vmouseDrag.setPointerCapture(dragPid); } catch {}
  });
  vmouseDrag.addEventListener('pointermove', (e) => {
    if (dragPid !== e.pointerId) return;
    e.preventDefault(); e.stopPropagation();
    const stage = vmouseWidget.parentElement.getBoundingClientRect();
    const nx = Math.max(0, Math.min(stage.width - vmouseWidget.offsetWidth, e.clientX - stage.left - offX));
    const ny = Math.max(0, Math.min(stage.height - vmouseWidget.offsetHeight, e.clientY - stage.top - offY));
    vmouseWidget.style.left = `${nx}px`;
    vmouseWidget.style.top = `${ny}px`;
    const now = performance.now();
    if (now - lastSent < 16) return;
    lastSent = now;
    const c = getVmouseTipCoords();
    controlState.virtualX = c.x; controlState.virtualY = c.y;
    sendRemoteInput({ type: 'move', x: c.x, y: c.y, button: 'left' });
  });
  const endDrag = (e) => {
    if (dragPid !== e.pointerId) return;
    dragPid = null;
    try { if (vmouseDrag.hasPointerCapture?.(e.pointerId)) vmouseDrag.releasePointerCapture(e.pointerId); } catch {}
  };
  vmouseDrag.addEventListener('pointerup', endDrag);
  vmouseDrag.addEventListener('pointercancel', endDrag);
}

function bindVmouseButton(btn, button) {
  if (!btn) return;
  let pid = null;
  const rel = (e) => {
    if (pid !== e.pointerId) return;
    pid = null;
    btn.classList.remove('is-active');
    try { if (btn.hasPointerCapture?.(e.pointerId)) btn.releasePointerCapture(e.pointerId); } catch {}
    const c = getVmouseTipCoords();
    sendRemoteInput({ type: 'up', x: c.x, y: c.y, button });
  };
  btn.addEventListener('pointerdown', (e) => {
    if (!state.controlActive) return;
    e.preventDefault(); e.stopPropagation();
    pid = e.pointerId;
    btn.classList.add('is-active');
    try { btn.setPointerCapture(pid); } catch {}
    const c = getVmouseTipCoords();
    controlState.virtualX = c.x; controlState.virtualY = c.y;
    sendRemoteInput({ type: 'down', x: c.x, y: c.y, button });
  });
  btn.addEventListener('pointerup', rel);
  btn.addEventListener('pointercancel', rel);
}
bindVmouseButton(vmouseLeft, 'left');
bindVmouseButton(vmouseRight, 'right');
bindVmouseButton(vmouseMid, 'middle');

vmouseScrollUp?.addEventListener('pointerdown', (e) => {
  if (!state.controlActive) return;
  e.preventDefault(); e.stopPropagation();
  const c = getVmouseTipCoords();
  sendRemoteInput({ type: 'wheel', x: c.x, y: c.y, deltaY: -120 });
});
vmouseScrollDown?.addEventListener('pointerdown', (e) => {
  if (!state.controlActive) return;
  e.preventDefault(); e.stopPropagation();
  const c = getVmouseTipCoords();
  sendRemoteInput({ type: 'wheel', x: c.x, y: c.y, deltaY: 120 });
});

function disconnectSession() {
  clearInterval(state.liveKeepaliveTimer);
  clearInterval(state.fallbackSyncTimer);
  clearTimeout(state.fallbackFrameTimer);
  state.liveKeepaliveTimer = null;
  state.fallbackSyncTimer = null;
  state.fallbackFrameTimer = null;
  stopAllGridStreams();
  stopImgStream(focusFrameImg);
  stopImgStream(liveFrameImg);
  state.modalInstanceId = null;
  state.activeTab = 'overview';
  if (state.eventSource) {
    state.eventSource.close();
    state.eventSource = null;
  }
  state.code = '';
  state.group = null;
  state.cardRefs.clear();
  state.frameFetchState.clear();
  state.clientRenderTimes = [];
  state.measuredFpsByInst.clear();
  measuredFpsPill.textContent = '-- fps';
  accountsGrid.replaceChildren();
  accountTabsEl.replaceChildren();
  dashboardView.classList.add('hidden');
  entryView.classList.remove('hidden');
  connectionState.textContent = 'Ready';
  history.replaceState(null, '', '/');
  connectPublicShowcaseSse();
  codeInput.focus();
}

async function syncClientStateFallback() {
  if (!state.code) return;
  try {
    const res = await fetch('/api/client/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: state.code, viewerId: state.viewerId }),
    });
    const data = await res.json();
    if (data.deleted) {
      showToast('This pilot session was removed by the admin.');
      disconnectSession();
      return;
    }
    if (data.showcase) renderPublicShowcase(data.showcase);
    if (data.measuredFps) {
      for (const [id, fps] of Object.entries(data.measuredFps)) {
        state.measuredFpsByInst.set(id, fps);
      }
      const targetId = activeLiveTargetId();
      const displayFps = targetId
        ? state.measuredFpsByInst.get(targetId) ?? 0
        : Math.max(...Object.values(data.measuredFps), 0);
      measuredFpsPill.textContent = `${displayFps} fps`;
    }
    if (data.group) renderDashboard(data.group);
    connectionState.textContent = 'Connected · Live Sync';
  } catch {
    // ignore transient error
  }
}

function scheduleFallbackFrames() {
  clearTimeout(state.fallbackFrameTimer);
  if (!state.code || !state.group) return;
  const intervalMs = Math.max(80, Math.round(1000 / Math.max(1, state.fps || 15)));
  state.fallbackFrameTimer = setTimeout(() => {
    if (!state.code || !state.group) return;
    // Only poll frames when SSE frame_updated has not arrived recently (e.g. Cloudflare Tunnel)
    if (Date.now() - state.lastSseFrameAt > Math.max(1200, intervalMs * 2)) {
      const targetId = activeLiveTargetId();
      if (targetId && !useDirectMjpeg()) {
        refreshInstanceFrame(targetId, Date.now());
      } else if (!targetId && state.activeTab === 'overview') {
        for (const inst of state.group.instances || []) {
          if (inst.isOnline && !inst.privacyMode && state.group.status !== 'COMPLETED') {
            refreshInstanceFrame(inst.id, Date.now());
          }
        }
      }
    }
    scheduleFallbackFrames();
  }, intervalMs);
}

function connectSse(code) {
  closePublicShowcaseSse();
  if (state.eventSource) state.eventSource.close();
  const url = `/api/client/events?code=${encodeURIComponent(code)}&viewerId=${encodeURIComponent(state.viewerId)}`;
  const es = new EventSource(url);
  state.eventSource = es;
  connectionState.textContent = 'Connected · Live Sync';

  es.addEventListener('connected', () => {
    state.lastSseAt = Date.now();
    syncViewerMode();
  });

  es.addEventListener('showcase', (ev) => {
    state.lastSseAt = Date.now();
    renderPublicShowcase(JSON.parse(ev.data));
  });

  es.addEventListener('group_update', (ev) => {
    state.lastSseAt = Date.now();
    const data = JSON.parse(ev.data);
    if (data.deleted) {
      showToast('This pilot session was removed by the admin.');
      disconnectSession();
      return;
    }
    renderDashboard(data);
  });

  es.addEventListener('frame_updated', (ev) => {
    state.lastSseAt = Date.now();
    state.lastSseFrameAt = Date.now();
    const data = JSON.parse(ev.data);
    refreshInstanceFrame(data.instanceId, data.updatedAt, data.measuredFps);
  });

  es.addEventListener('mode_downgraded', () => {
    state.lastSseAt = Date.now();
    showToast('Live focus stepped down after idle period.');
  });

  es.addEventListener('code_revoked', () => {
    showToast('Access code was rotated by your pilot. Enter the new code.');
    disconnectSession();
  });

  es.onerror = () => {
    connectionState.textContent = 'Live Sync (Auto)';
  };

  // Start proxy-resilient fallback sync + frame loop
  syncViewerMode();
  clearInterval(state.fallbackSyncTimer);
  state.fallbackSyncTimer = setInterval(() => {
    if (Date.now() - state.lastSseAt > 2500) {
      syncClientStateFallback();
    }
  }, 2500);
  scheduleFallbackFrames();
}

async function openByCode(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  setServerError('');
  lookupBtn.disabled = true;
  try {
    const res = await fetch('/api/client/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    const data = await res.json();
    if (!res.ok) {
      setServerError(data.error || 'Could not load session.');
      return;
    }
    state.code = data.code;
    state.activeStorePage = 'pilot';
    state.customOrder = loadSavedOrder(data.code);
    history.replaceState(null, '', `/v/${encodeURIComponent(data.code)}`);
    renderDashboard(data);
    connectSse(data.code);
  } catch {
    setServerError('Cannot reach Songza Shop server. Make sure server.mjs is running.');
  } finally {
    lookupBtn.disabled = false;
  }
}

codeForm.addEventListener('submit', (e) => {
  e.preventDefault();
  codeInput.value = codeInput.value.trim().toUpperCase();
  if (!codeForm.checkValidity()) {
    codeInput.reportValidity();
    return;
  }
  openByCode(codeInput.value);
});

leaveCodeBtn.addEventListener('click', disconnectSession);

const pathMatch = location.pathname.match(/^\/v\/([^/]+)/i);
const queryCode = new URLSearchParams(location.search).get('code');
const initialCode = pathMatch ? decodeURIComponent(pathMatch[1]) : queryCode;

// ---------------- STOREFRONT NAVIGATION & PRODUCTS CATALOG ----------------
const catalogState = {
  loaded: false,
  categories: [],
  products: [],
  contacts: [],
  selectedCategoryId: '',
  keyword: '',
  minPrice: '',
  maxPrice: '',
  inStockOnly: false,
  activeProduct: null,
  detailQty: 1,
};

function formatPeso(amount) {
  const num = Number(amount) || 0;
  return `₱${num.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function renderCatalog() {
  if (!catalogGridEl || !catalogCategoriesEl) return;

  // Categories sidebar (always starts with All categories + only Admin-added categories)
  catalogCategoriesEl.replaceChildren();
  const catEntries = [{ id: '', name: 'All categories' }, ...catalogState.categories];
  for (const cat of catEntries) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = catalogState.selectedCategoryId === cat.id ? 'catalog-cat-btn is-active' : 'catalog-cat-btn';
    btn.textContent = cat.name;
    btn.addEventListener('click', () => {
      catalogState.selectedCategoryId = cat.id;
      renderCatalog();
    });
    li.append(btn);
    catalogCategoriesEl.append(li);
  }

  const kw = catalogState.keyword.trim().toLowerCase();
  const minP = catalogState.minPrice !== '' ? Number(catalogState.minPrice) : null;
  const maxP = catalogState.maxPrice !== '' ? Number(catalogState.maxPrice) : null;

  const filtered = catalogState.products.filter((p) => {
    if (catalogState.selectedCategoryId && p.categoryId !== catalogState.selectedCategoryId) return false;
    if (catalogState.inStockOnly && Number(p.stock) <= 0) return false;
    if (minP !== null && Number.isFinite(minP) && Number(p.price) < minP) return false;
    if (maxP !== null && Number.isFinite(maxP) && Number(p.price) > maxP) return false;
    if (kw && !`${p.title} ${p.description || ''} ${p.categoryName || ''}`.toLowerCase().includes(kw)) return false;
    return true;
  });

  if (catalogCountEl) {
    catalogCountEl.textContent = `${filtered.length} product${filtered.length === 1 ? '' : 's'}`;
  }

  catalogGridEl.replaceChildren();
  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'catalog-empty';
    const strong = document.createElement('strong');
    strong.textContent = catalogState.products.length === 0 ? 'No products listed yet' : 'No matching products';
    const sub = document.createElement('span');
    sub.textContent =
      catalogState.products.length === 0
        ? 'Products added from the Admin Dashboard will appear here automatically.'
        : 'Try adjusting or resetting your filters.';
    empty.append(strong, sub);
    catalogGridEl.append(empty);
    return;
  }

  for (const p of filtered) {
    const card = document.createElement('article');
    card.className = 'product-card is-clickable';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `View ${p.title}`);
    card.addEventListener('click', () => openProductDetail(p));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openProductDetail(p);
      }
    });

    const thumb = document.createElement('div');
    thumb.className = 'product-thumb';
    if (p.imageUrl) {
      const img = document.createElement('img');
      img.src = p.imageUrl;
      img.alt = p.title;
      img.loading = 'lazy';
      thumb.append(img);
    } else {
      const ph = document.createElement('span');
      ph.className = 'frame-meta';
      ph.textContent = p.categoryName || 'Songza Shop';
      thumb.append(ph);
    }
    if (p.categoryName) {
      const tag = document.createElement('span');
      tag.className = 'product-cat-tag';
      tag.textContent = p.categoryName;
      thumb.append(tag);
    }

    const body = document.createElement('div');
    body.className = 'product-body';

    const top = document.createElement('div');
    top.className = 'stack-sm';
    const title = document.createElement('h3');
    title.className = 'product-title';
    title.textContent = p.title;
    top.append(title);
    if (p.description) {
      const desc = document.createElement('p');
      desc.className = 'product-desc';
      desc.textContent = p.description;
      top.append(desc);
    }

    const footer = document.createElement('div');
    footer.className = 'product-footer';
    const stock = document.createElement('span');
    stock.className = Number(p.stock) > 0 ? 'product-stock' : 'product-stock is-out';
    stock.textContent = Number(p.stock) > 0 ? `${p.stock} in stock` : 'Out of stock';

    const prices = document.createElement('div');
    prices.className = 'product-prices';
    if (p.originalPrice && Number(p.originalPrice) > Number(p.price)) {
      const oldP = document.createElement('span');
      oldP.className = 'product-price-old';
      oldP.textContent = formatPeso(p.originalPrice);
      prices.append(oldP);
    }
    const curP = document.createElement('span');
    curP.className = 'product-price';
    curP.textContent = formatPeso(p.price);
    prices.append(curP);

    footer.append(stock, prices);
    body.append(top, footer);
    card.append(thumb, body);
    catalogGridEl.append(card);
  }
}

async function loadPublicCatalog() {
  try {
    const res = await fetch('/api/public/catalog', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    catalogState.categories = Array.isArray(data.categories) ? data.categories : [];
    catalogState.products = Array.isArray(data.products) ? data.products : [];
    catalogState.contacts = Array.isArray(data.contacts) ? data.contacts : [];
    catalogState.loaded = true;
    renderCatalog();
  } catch {
    // ignore transient network errors
  }
}

function updateDetailTotals() {
  const p = catalogState.activeProduct;
  if (!p) return;
  if (detailQtyVal) detailQtyVal.textContent = String(catalogState.detailQty);
  if (detailSubtotalEl) detailSubtotalEl.textContent = formatPeso((Number(p.price) || 0) * catalogState.detailQty);
}

function openProductDetail(product) {
  catalogState.activeProduct = product;
  catalogState.detailQty = 1;
  if (detailTitleEl) detailTitleEl.textContent = product.title;
  if (detailCrumbTitle) detailCrumbTitle.textContent = product.title;
  const hasCat = Boolean(product.categoryName);
  if (detailCrumbCat) {
    detailCrumbCat.textContent = product.categoryName || '';
    detailCrumbCat.classList.toggle('hidden', !hasCat);
  }
  if (detailCrumbCatSep) detailCrumbCatSep.classList.toggle('hidden', !hasCat);
  if (detailCatBadge) detailCatBadge.textContent = product.categoryName || 'Songza Shop';
  const inStock = Number(product.stock) > 0;
  if (detailAvailDot) detailAvailDot.className = `status-dot ${inStock ? 'status-dot-online' : 'status-dot-off'}`;
  if (detailStockEl) {
    detailStockEl.className = inStock ? 'product-stock' : 'product-stock is-out';
    detailStockEl.textContent = inStock ? `${product.stock} in stock` : 'Out of stock';
  }
  if (detailPriceEl) detailPriceEl.textContent = formatPeso(product.price);
  if (detailOrigPriceEl) {
    const hasOrig = product.originalPrice && Number(product.originalPrice) > Number(product.price);
    detailOrigPriceEl.classList.toggle('hidden', !hasOrig);
    if (hasOrig) detailOrigPriceEl.textContent = formatPeso(product.originalPrice);
  }
  if (detailMediaEl) {
    detailMediaEl.replaceChildren();
    if (product.imageUrl) {
      const img = document.createElement('img');
      img.src = product.imageUrl;
      img.alt = product.title;
      detailMediaEl.append(img);
    } else {
      const ph = document.createElement('span');
      ph.className = 'frame-meta';
      ph.textContent = product.title;
      detailMediaEl.append(ph);
    }
  }
  if (detailDescEl) {
    detailDescEl.textContent = product.description || 'Contact the owner for full details, delivery time, and scheduling.';
  }
  updateDetailTotals();
  setStorePage('detail');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openContactModal() {
  const p = catalogState.activeProduct;
  if (contactItemSummary) {
    contactItemSummary.textContent = p
      ? `Interested in ${p.title} × ${catalogState.detailQty} (${formatPeso((Number(p.price) || 0) * catalogState.detailQty)}). Message the owner directly using any link below:`
      : 'Message the owner directly using any contact link below:';
  }
  if (contactLinksList) {
    contactLinksList.replaceChildren();
    if (!catalogState.contacts.length) {
      const empty = document.createElement('div');
      empty.className = 'catalog-empty';
      empty.style.padding = '1.4rem';
      const strong = document.createElement('strong');
      strong.textContent = 'No contact links added yet';
      const sub = document.createElement('span');
      sub.textContent = 'The shop owner can add Discord, Facebook, or Messenger links from the Admin Dashboard.';
      empty.append(strong, sub);
      contactLinksList.append(empty);
    } else {
      for (const c of catalogState.contacts) {
        const isUrl = /^https?:\/\//i.test(c.url) || /^mailto:/i.test(c.url);
        const item = document.createElement(isUrl ? 'a' : 'button');
        item.className = 'contact-link-card';
        if (isUrl) {
          item.href = c.url;
          item.target = '_blank';
          item.rel = 'noopener noreferrer';
        } else {
          item.type = 'button';
          item.addEventListener('click', async () => {
            await navigator.clipboard.writeText(c.url).catch(() => {});
            showToast(`Copied ${c.platform}: ${c.url}`);
          });
        }
        const left = document.createElement('div');
        left.className = 'row-actions';
        const badge = document.createElement('span');
        badge.className = 'contact-platform-badge';
        badge.append(createIcon(getPlatformIconName(c.platform)), document.createTextNode(c.platform));
        const lbl = document.createElement('strong');
        lbl.textContent = c.label;
        left.append(badge, lbl);

        const right = document.createElement('span');
        right.className = 'frame-meta';
        right.textContent = isUrl ? 'Open ↗' : 'Copy';
        item.append(left, right);
        contactLinksList.append(item);
      }
    }
  }
  contactOwnerDialog?.showModal();
}

function setStorePage(page) {
  const target = ['home', 'products', 'detail', 'faq', 'pilot'].includes(page) ? page : 'home';
  state.activeStorePage = target;
  if (target !== 'detail') {
    localStorage.setItem('songza_store_page', target);
  }
  storeHomeView?.classList.toggle('hidden', target !== 'home');
  storeProductsView?.classList.toggle('hidden', target !== 'products');
  storeDetailView?.classList.toggle('hidden', target !== 'detail');
  storeFaqView?.classList.toggle('hidden', target !== 'faq');
  if (target === 'pilot') {
    if (state.code) {
      entryView.classList.add('hidden');
      dashboardView.classList.remove('hidden');
    } else {
      dashboardView.classList.add('hidden');
      entryView.classList.remove('hidden');
      setTimeout(() => codeInput?.focus(), 30);
    }
  } else {
    entryView.classList.add('hidden');
    dashboardView.classList.add('hidden');
  }
  for (const btn of storePageBtns) {
    const activeMatch = btn.dataset.storePage === target || (target === 'detail' && btn.dataset.storePage === 'products');
    if (activeMatch) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  }
  if (target === 'products') loadPublicCatalog();
}

detailQtyMinus?.addEventListener('click', () => {
  catalogState.detailQty = Math.max(1, catalogState.detailQty - 1);
  updateDetailTotals();
});
detailQtyPlus?.addEventListener('click', () => {
  const maxStock = Math.max(1, Number(catalogState.activeProduct?.stock) || 99);
  catalogState.detailQty = Math.min(maxStock, catalogState.detailQty + 1);
  updateDetailTotals();
});
detailContactBtn?.addEventListener('click', openContactModal);
document.getElementById('detail-back-btn')?.addEventListener('click', () => setStorePage('products'));
document.getElementById('detail-crumb-home')?.addEventListener('click', () => setStorePage('home'));
document.getElementById('detail-crumb-products')?.addEventListener('click', () => setStorePage('products'));

for (const btn of storePageBtns) {
  btn.addEventListener('click', () => setStorePage(btn.dataset.storePage));
}
document.getElementById('brand-home-link')?.addEventListener('click', (e) => {
  e.preventDefault();
  setStorePage('home');
});
document.getElementById('hero-browse-btn')?.addEventListener('click', () => setStorePage('products'));
document.getElementById('hero-how-btn')?.addEventListener('click', () => setStorePage('faq'));
document.getElementById('crumb-home-btn')?.addEventListener('click', () => setStorePage('home'));

catalogApplyBtn?.addEventListener('click', () => {
  catalogState.keyword = catalogKeywordEl?.value || '';
  catalogState.minPrice = catalogMinPriceEl?.value || '';
  catalogState.maxPrice = catalogMaxPriceEl?.value || '';
  catalogState.inStockOnly = Boolean(catalogInStockEl?.checked);
  renderCatalog();
});
catalogKeywordEl?.addEventListener('input', () => {
  catalogState.keyword = catalogKeywordEl.value;
  renderCatalog();
});
catalogInStockEl?.addEventListener('change', () => {
  catalogState.inStockOnly = catalogInStockEl.checked;
  renderCatalog();
});
catalogResetBtn?.addEventListener('click', () => {
  catalogState.selectedCategoryId = '';
  catalogState.keyword = '';
  catalogState.minPrice = '';
  catalogState.maxPrice = '';
  catalogState.inStockOnly = false;
  if (catalogKeywordEl) catalogKeywordEl.value = '';
  if (catalogMinPriceEl) catalogMinPriceEl.value = '';
  if (catalogMaxPriceEl) catalogMaxPriceEl.value = '';
  if (catalogInStockEl) catalogInStockEl.checked = false;
  renderCatalog();
});

const navAccessForm = document.getElementById('nav-access-form');
const navAccessRole = document.getElementById('nav-access-role');
const navAccessInput = document.getElementById('nav-access-input');

navAccessRole?.addEventListener('change', () => {
  const isAdmin = navAccessRole.value === 'admin';
  if (navAccessInput) {
    navAccessInput.type = isAdmin ? 'password' : 'text';
    navAccessInput.placeholder = isAdmin ? 'Admin Token' : 'PLT-XXXX-XXXX';
    navAccessInput.value = '';
    navAccessInput.focus();
  }
});

navAccessForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const role = navAccessRole?.value || 'client';
  const raw = (navAccessInput?.value || '').trim();

  if (role === 'admin') {
    if (!raw) {
      location.href = '/admin';
      return;
    }
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: raw }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(body.error || 'Invalid admin token.');
        return;
      }
      navAccessInput.value = '';
      location.href = '/admin';
    } catch {
      showToast('Cannot reach Songza Shop server.');
    }
    return;
  }

  // Default: Client Pilot Access Code
  if (!raw) {
    setStorePage('pilot');
    return;
  }
  const code = raw.toUpperCase();
  codeInput.value = code;
  setStorePage('pilot');
  await openByCode(code);
  if (state.code) navAccessInput.value = '';
});

if (initialCode) {
  setStorePage('pilot');
  codeInput.value = initialCode.toUpperCase();
  openByCode(initialCode);
} else {
  const savedPage = localStorage.getItem('songza_store_page') || 'home';
  setStorePage(['home', 'products', 'faq', 'pilot'].includes(savedPage) ? savedPage : 'home');
}
