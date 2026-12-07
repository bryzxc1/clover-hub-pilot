import {
  createIcon,
  formatClock,
  formatEndDateTime,
  getPlatformIconName,
  initAriaValidation,
  initThemeToggle,
  showToast,
  toDateTimeLocalValue,
} from '/shared.mjs';

initThemeToggle();
initAriaValidation();

const authView = document.getElementById('admin-auth-view');
const appView = document.getElementById('admin-app-view');
const authForm = document.getElementById('admin-auth-form');
const tokenInput = document.getElementById('admin-token-input');
const authServerError = document.getElementById('auth-server-error');
const logoutBtn = document.getElementById('logout-btn');
const agentStatusBadge = document.getElementById('agent-status-badge');
const adminConnState = document.getElementById('admin-conn-state');

const workspaceGrid = document.getElementById('admin-workspace-grid');
const overviewPanel = document.getElementById('overview-panel');
const catalogAdminPanel = document.getElementById('catalog-admin-panel');
const contactsAdminPanel = document.getElementById('contacts-admin-panel');
const groupsPanel = document.getElementById('groups-panel');
const windowsPanel = document.getElementById('windows-panel');
const adminMainHeading = document.getElementById('admin-main-heading');
const adminMainSub = document.getElementById('admin-main-sub');
const adminStatsStrip = document.getElementById('admin-stats-strip');
const tabSplit = document.getElementById('tab-split');
const tabOverview = document.getElementById('tab-overview');
const tabGroups = document.getElementById('tab-groups');
const tabWindows = document.getElementById('tab-windows');
const tabCatalog = document.getElementById('tab-catalog');
const tabContacts = document.getElementById('tab-contacts');
const overviewAlertPill = document.getElementById('overview-alert-pill');
const toggleCodesBtn = document.getElementById('toggle-codes-btn');

const adminContactsCount = document.getElementById('admin-contacts-count');
const addContactForm = document.getElementById('add-contact-form');
const contactPlatformInput = document.getElementById('contact-platform-input');
const contactLabelInput = document.getElementById('contact-label-input');
const contactUrlInput = document.getElementById('contact-url-input');
const adminContactsList = document.getElementById('admin-contacts-list');

const adminProductsCount = document.getElementById('admin-products-count');
const addCategoryForm = document.getElementById('add-category-form');
const newCategoryInput = document.getElementById('new-category-input');
const adminCategoriesList = document.getElementById('admin-categories-list');
const adminProductsGrid = document.getElementById('admin-products-grid');
const openProductDialogBtn = document.getElementById('open-product-dialog-btn');
const productDialog = document.getElementById('product-dialog');
const productDialogTitle = document.getElementById('product-dialog-title');
const productForm = document.getElementById('product-form');
const cancelProductBtn = document.getElementById('cancel-product-btn');
const prodTitleInput = document.getElementById('prod-title-input');
const prodCategoryInput = document.getElementById('prod-category-input');
const prodPriceInput = document.getElementById('prod-price-input');
const prodOrigPriceInput = document.getElementById('prod-orig-price-input');
const prodStockInput = document.getElementById('prod-stock-input');
const prodImageUrlInput = document.getElementById('prod-image-url-input');
const prodImageFileInput = document.getElementById('prod-image-file-input');
const prodDescInput = document.getElementById('prod-desc-input');

const overviewCountEl = document.getElementById('overview-count');
const overviewHealthBadge = document.getElementById('overview-health-badge');
const overviewMachinesStrip = document.getElementById('overview-machines-strip');
const overviewSearch = document.getElementById('overview-search');
const noOverviewHint = document.getElementById('no-overview-hint');
const overviewGrid = document.getElementById('overview-grid');
const togglePreviewsBtn = document.getElementById('toggle-previews-btn');
const overviewClearOfflineBtn = document.getElementById('overview-clear-offline-btn');
const overviewFilterBtns = [...document.querySelectorAll('[data-overview-filter]')];

const adminWatchDialog = document.getElementById('admin-watch-dialog');
const adminWatchTitle = document.getElementById('admin-watch-title');
const adminWatchPc = document.getElementById('admin-watch-pc');
const adminWatchImg = document.getElementById('admin-watch-img');
const adminWatchPlaceholder = document.getElementById('admin-watch-placeholder');
const adminWatchMeta = document.getElementById('admin-watch-meta');
const adminWatchFps = document.getElementById('admin-watch-fps');

const statGroups = document.getElementById('stat-groups');
const statWindows = document.getElementById('stat-windows');
const statViewers = document.getElementById('stat-viewers');
const statLoad = document.getElementById('stat-load');

const groupSearch = document.getElementById('group-search');
const instanceSearch = document.getElementById('instance-search');
const instanceCountEl = document.getElementById('instance-count');
const noInstancesHint = document.getElementById('no-instances-hint');
const instancesList = document.getElementById('instances-list');
const clearOfflineBtn = document.getElementById('clear-offline-btn');

const groupCountEl = document.getElementById('group-count');
const noGroupsHint = document.getElementById('no-groups-hint');
const groupsList = document.getElementById('groups-list');

const openCreateBtn = document.getElementById('open-create-dialog-btn');
const createDialog = document.getElementById('create-group-dialog');
const createForm = document.getElementById('create-group-form');
const cancelCreateBtn = document.getElementById('cancel-create-btn');
const createInstancesPicker = document.getElementById('create-instances-picker');
const createPickerSearch = document.getElementById('create-picker-search');
const createSelectOnlineBtn = document.getElementById('create-select-online-btn');
const createUnselectAllBtn = document.getElementById('create-unselect-all-btn');

const linkDialog = document.getElementById('link-instances-dialog');
const linkForm = document.getElementById('link-instances-form');
const linkTargetName = document.getElementById('link-target-name');
const linkInstancesPicker = document.getElementById('link-instances-picker');
const linkPickerSearch = document.getElementById('link-picker-search');
const linkSelectOnlineBtn = document.getElementById('link-select-online-btn');
const linkUnselectAllBtn = document.getElementById('link-unselect-all-btn');
const cancelLinkBtn = document.getElementById('cancel-link-btn');

const editEndDialog = document.getElementById('edit-end-dialog');
const editEndForm = document.getElementById('edit-end-form');
const editEndName = document.getElementById('edit-end-name');
const editEndsAtInput = document.getElementById('edit-ends-at-input');
const cancelEditEndBtn = document.getElementById('cancel-edit-end-btn');

const groupMorePopover = document.getElementById('group-more-popover');
const moreEditEndBtn = document.getElementById('more-edit-end-btn');
const moreAdd1dBtn = document.getElementById('more-add1d-btn');
const moreRotateBtn = document.getElementById('more-rotate-btn');
const moreCompleteBtn = document.getElementById('more-complete-btn');
const moreDeleteBtn = document.getElementById('more-delete-btn');

const state = {
  authenticated: false,
  data: null,
  syncAtMs: Date.now(),
  eventSource: null,
  lastSseAt: 0,
  pollTimer: null,
  linkingGroupId: null,
  moreGroupId: null,
  createCheckedIds: new Set(),
  linkCheckedIds: new Set(),
  lastInstancesSig: '',
  lastGroupsSig: '',
  lastOverviewSig: '',
  activeView: localStorage.getItem('clover_admin_view') || 'split',
  overviewFilter: 'all',
  overviewPreviews: false,
  watchInstanceId: null,
  monitorHeartbeatTimer: null,
  watchPollTimer: null,
  overviewCardRefs: new Map(),
  frameLoading: new Map(),
  hideCodes: localStorage.getItem('clover_admin_hide_codes') !== '0',
  codeOverrides: new Map(),
};

function isCodeHidden(groupId) {
  if (state.codeOverrides.has(groupId)) return state.codeOverrides.get(groupId);
  return state.hideCodes;
}

function updateToggleCodesBtn() {
  if (!toggleCodesBtn) return;
  toggleCodesBtn.setAttribute('aria-pressed', String(state.hideCodes));
  toggleCodesBtn.replaceChildren(
    createIcon(state.hideCodes ? 'eye' : 'eyeOff'),
    document.createTextNode(state.hideCodes ? 'Show Codes' : 'Hide Codes')
  );
}

function makeCodeRevealChip(group, compact = false) {
  const hidden = isCodeHidden(group.id);
  const wrap = document.createElement('span');
  wrap.className = 'code-reveal-wrap';

  const textEl = document.createElement('span');
  textEl.className = compact ? 'frame-meta' : 'code-chip';
  textEl.textContent = hidden ? 'PLT-••••-••••' : group.code;

  const eyeBtn = document.createElement('button');
  eyeBtn.type = 'button';
  eyeBtn.className = 'icon-eye-btn';
  eyeBtn.title = hidden ? 'Show access code' : 'Hide access code';
  eyeBtn.setAttribute('aria-label', hidden ? 'Show access code' : 'Hide access code');
  eyeBtn.append(createIcon(hidden ? 'eye' : 'eyeOff'));
  eyeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    state.codeOverrides.set(group.id, !hidden);
    renderGroups(true);
    renderOverview(true);
  });

  wrap.append(textEl, eyeBtn);
  return wrap;
}

updateToggleCodesBtn();
toggleCodesBtn?.addEventListener('click', () => {
  state.hideCodes = !state.hideCodes;
  state.codeOverrides.clear();
  localStorage.setItem('clover_admin_hide_codes', state.hideCodes ? '1' : '0');
  updateToggleCodesBtn();
  renderGroups(true);
  renderOverview(true);
});

// Clear any legacy token previously stored in sessionStorage
sessionStorage.removeItem('pilothub_admin_token');

const VIEW_META = {
  overview: ['Monitor Overview', 'Live status across all connected PCs, active accounts, and disconnects.'],
  split: ['Dashboard', 'Manage client access codes and detected PC windows side-by-side.'],
  groups: ['Client Groups', 'Create, rename, extend, or rotate client access codes.'],
  windows: ['PC Windows', 'Inspect all detected Roblox instances across your connected PCs.'],
  catalog: ['Products', 'Manage your storefront categories, prices, stock, and product listings.'],
  contacts: ['Contact Links', 'Edit the Discord, Facebook, Messenger, and social links shown in Contact Owner.'],
};

function setAdminView(view) {
  state.activeView = ['split', 'overview', 'groups', 'windows', 'catalog', 'contacts'].includes(view) ? view : 'overview';
  localStorage.setItem('clover_admin_view', state.activeView);
  workspaceGrid.dataset.view = state.activeView;
  tabSplit.setAttribute('aria-selected', String(state.activeView === 'split'));
  tabOverview.setAttribute('aria-selected', String(state.activeView === 'overview'));
  tabGroups.setAttribute('aria-selected', String(state.activeView === 'groups'));
  tabWindows.setAttribute('aria-selected', String(state.activeView === 'windows'));
  tabCatalog?.setAttribute('aria-selected', String(state.activeView === 'catalog'));
  tabContacts?.setAttribute('aria-selected', String(state.activeView === 'contacts'));

  const isOverview = state.activeView === 'overview';
  const isCatalog = state.activeView === 'catalog';
  const isContacts = state.activeView === 'contacts';
  overviewPanel.classList.toggle('hidden', !isOverview);
  catalogAdminPanel?.classList.toggle('hidden', !isCatalog);
  contactsAdminPanel?.classList.toggle('hidden', !isContacts);
  workspaceGrid.classList.toggle('hidden', isOverview || isCatalog || isContacts);
  groupsPanel.classList.toggle('hidden', state.activeView === 'windows');
  windowsPanel.classList.toggle('hidden', state.activeView === 'groups');
  adminStatsStrip?.classList.toggle('hidden', isCatalog || isContacts);
  openCreateBtn?.classList.toggle('hidden', isCatalog || isContacts);

  const [title, sub] = VIEW_META[state.activeView] || VIEW_META.overview;
  if (adminMainHeading) adminMainHeading.textContent = title;
  if (adminMainSub) adminMainSub.textContent = sub;

  if (state.authenticated) {
    syncAdminMonitor();
    if (isOverview) renderOverview(true);
    if (isCatalog || isContacts) refreshAdminCatalog();
  }
}

setAdminView(state.activeView);
tabSplit.addEventListener('click', () => setAdminView('split'));
tabOverview.addEventListener('click', () => setAdminView('overview'));
tabGroups.addEventListener('click', () => setAdminView('groups'));
tabWindows.addEventListener('click', () => setAdminView('windows'));
tabCatalog?.addEventListener('click', () => setAdminView('catalog'));
tabContacts?.addEventListener('click', () => setAdminView('contacts'));

async function api(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  if (options.method && options.method !== 'GET') {
    refreshAdminState().catch(() => {});
  }
  return data;
}

async function refreshAdminState() {
  if (!state.authenticated) return;
  try {
    const res = await fetch('/api/admin/state', { credentials: 'same-origin', cache: 'no-store' });
    if (res.status === 401) return;
    if (res.ok) renderState(await res.json());
  } catch {
    // ignore transient network errors
  }
}

function makeDot(variant) {
  const dot = document.createElement('span');
  dot.className = `status-dot status-dot-${variant}`;
  dot.setAttribute('aria-hidden', 'true');
  return dot;
}

function liveRemaining(group) {
  if (group.status === 'COMPLETED') return 0;
  if (group.endsAt) {
    return Math.max(0, Math.floor((group.endsAt - Date.now()) / 1000));
  }
  if (group.status !== 'RUNNING') return Math.max(0, group.remainingSec);
  const elapsed = Math.max(0, Math.floor((Date.now() - state.syncAtMs) / 1000));
  return Math.max(0, group.remainingSec - elapsed);
}

setInterval(() => {
  if (!state.data) return;
  document.querySelectorAll('[data-group-clock]').forEach((el) => {
    const gid = el.getAttribute('data-group-clock');
    const g = state.data.groups.find((x) => x.id === gid);
    if (g) el.textContent = formatClock(liveRemaining(g));
  });
}, 1000);

function renderStats() {
  if (!state.data) return;
  const activeGroups = state.data.groups.filter((g) => g.status !== 'COMPLETED').length;
  const onlineWin = state.data.instances.filter((i) => i.isOnline).length;
  const viewersTotal = state.data.groups.reduce((sum, g) => sum + (g.viewersOnline || 0), 0);
  const tier2Count = state.data.instances.filter((i) => i.demandTier === 2).length;
  const tier1Count = state.data.instances.filter((i) => i.demandTier === 1).length;

  statGroups.textContent = `${activeGroups} / ${state.data.groups.length}`;
  statWindows.textContent = String(onlineWin);
  statViewers.textContent = String(viewersTotal);
  statLoad.textContent =
    tier2Count > 0
      ? `${tier2Count} Live · ${tier1Count} Snap`
      : tier1Count > 0
        ? `${tier1Count} Snapshot`
        : 'Idle (0%)';
}

function formatInstanceName(inst) {
  if (!inst.accountUsername || inst.label === inst.accountUsername) return inst.label;
  return `${inst.label} (${inst.accountUsername})`;
}

function formatInstanceDisplay(inst) {
  const pcTag = inst.machineId ? `[${inst.machineId}] ` : '';
  const userSuffix = inst.accountUsername ? ` (${inst.accountUsername})` : '';
  const baseTitle = inst.label && inst.label !== inst.accountUsername ? inst.label : 'Roblox';
  return `${pcTag}${baseTitle} — ${inst.processName}${userSuffix}`;
}

function renderInstances(force = false) {
  if (!state.data) return;
  const query = instanceSearch.value.trim().toLowerCase();
  const groupsById = new Map(state.data.groups.map((g) => [g.id, g]));
  const offlineCount = state.data.instances.filter((i) => !i.isOnline).length;
  clearOfflineBtn.classList.toggle('hidden', offlineCount === 0);
  clearOfflineBtn.textContent = `Clear Offline (${offlineCount})`;

  const filtered = state.data.instances.filter((inst) => {
    if (!query) return true;
    return `${inst.machineId || ''} ${inst.label} ${inst.accountUsername || ''} ${inst.windowTitle} ${inst.processName}`
      .toLowerCase()
      .includes(query);
  });

  const sig = JSON.stringify([
    query,
    filtered.map((i) => [i.id, i.machineId, i.label, i.accountUsername, i.groupId, i.isOnline, i.privacyMode, i.demandTier]),
    state.data.groups.map((g) => [g.id, g.clientName]),
  ]);
  if (!force && sig === state.lastInstancesSig) return;
  state.lastInstancesSig = sig;

  instanceCountEl.textContent = String(state.data.instances.length);
  noInstancesHint.classList.toggle('hidden', state.data.instances.length > 0);
  instancesList.replaceChildren();

  for (const inst of filtered) {
    const li = document.createElement('li');
    li.className = 'instance-item';
    const assignedGroup = inst.groupId ? groupsById.get(inst.groupId) : null;

    const top = document.createElement('div');
    top.className = 'row-between';

    const titleWrap = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = formatInstanceName(inst);
    const sub = document.createElement('div');
    sub.className = 'frame-meta';
    sub.textContent = `${inst.machineId || 'PC-1'} · ${inst.processName} · ${inst.windowTitle}`;
    titleWrap.append(strong, sub);

    const statusBadge = document.createElement('span');
    statusBadge.className = inst.isOnline ? 'badge badge-running' : 'badge badge-offline';
    statusBadge.append(makeDot(inst.isOnline ? 'online' : 'off'), document.createTextNode(inst.isOnline ? 'Online' : 'Offline'));
    top.append(titleWrap, statusBadge);

    const metaRow = document.createElement('div');
    metaRow.className = 'row-actions';

    const tierBadge = document.createElement('span');
    tierBadge.className = inst.demandTier === 2 ? 'badge badge-live' : inst.demandTier === 1 ? 'badge badge-running' : 'badge';
    tierBadge.textContent = inst.demandTier === 2 ? 'Live Stream' : inst.demandTier === 1 ? 'Snapshot' : 'Dormant (0%)';
    metaRow.append(tierBadge);

    if (assignedGroup) {
      const grpBadge = document.createElement('span');
      grpBadge.className = 'badge';
      grpBadge.textContent = assignedGroup.clientName;
      metaRow.append(grpBadge);
    }
    if (inst.privacyMode) {
      const shieldBadge = document.createElement('span');
      shieldBadge.className = 'badge badge-shield';
      shieldBadge.append(createIcon('shield'), document.createTextNode('Masked'));
      metaRow.append(shieldBadge);
    }

    const actions = document.createElement('div');
    actions.className = 'row-actions';

    const renameBtn = document.createElement('button');
    renameBtn.type = 'button';
    renameBtn.className = 'btn btn-sm';
    renameBtn.append(createIcon('edit'), document.createTextNode('Rename'));
    renameBtn.addEventListener('click', async () => {
      const next = window.prompt('Account display label (visible to client):', inst.label);
      if (!next || !next.trim()) return;
      try {
        await api(`/api/admin/instances/${encodeURIComponent(inst.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ label: next.trim() }),
        });
        showToast(`Renamed to "${next.trim()}"`);
      } catch (err) {
        showToast(err.message);
      }
    });

    const shieldBtn = document.createElement('button');
    shieldBtn.type = 'button';
    shieldBtn.className = inst.privacyMode ? 'btn btn-sm btn-warning' : 'btn btn-sm';
    shieldBtn.append(createIcon('shield'), document.createTextNode(inst.privacyMode ? 'Unmask' : 'Mask'));
    shieldBtn.addEventListener('click', async () => {
      try {
        await api(`/api/admin/instances/${encodeURIComponent(inst.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ privacyMode: !inst.privacyMode }),
        });
      } catch (err) {
        showToast(err.message);
      }
    });

    actions.append(renameBtn, shieldBtn);

    if (!inst.isOnline) {
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn btn-sm btn-danger';
      removeBtn.append(createIcon('trash'), document.createTextNode('Remove'));
      removeBtn.addEventListener('click', async () => {
        try {
          await api(`/api/admin/instances/${encodeURIComponent(inst.id)}`, { method: 'DELETE' });
          showToast('Removed offline window.');
        } catch (err) {
          showToast(err.message);
        }
      });
      actions.append(removeBtn);
    }

    li.append(top, metaRow, actions);
    instancesList.append(li);
  }
}

clearOfflineBtn.addEventListener('click', async () => {
  if (!state.data) return;
  const offline = state.data.instances.filter((i) => !i.isOnline);
  for (const inst of offline) {
    try {
      await api(`/api/admin/instances/${encodeURIComponent(inst.id)}`, { method: 'DELETE' });
    } catch {
      // continue clearing
    }
  }
  showToast(`Cleared ${offline.length} offline window(s).`);
});

function openMorePopover(group) {
  state.moreGroupId = group.id;
  try {
    groupMorePopover.showPopover();
  } catch {
    groupMorePopover.classList.remove('hidden');
  }
}

function hideMorePopover() {
  try {
    if (groupMorePopover.matches(':popover-open')) groupMorePopover.hidePopover();
  } catch {
    groupMorePopover.classList.add('hidden');
  }
}

moreEditEndBtn.addEventListener('click', () => {
  const g = state.data?.groups.find((x) => x.id === state.moreGroupId);
  hideMorePopover();
  if (!g) return;
  state.editingEndGroupId = g.id;
  editEndName.textContent = `${g.clientName} (${g.code})`;
  const baseMs = g.endsAt && g.endsAt > Date.now() ? g.endsAt : Date.now() + 24 * 3600_000;
  editEndsAtInput.value = toDateTimeLocalValue(baseMs);
  editEndDialog.showModal();
});

cancelEditEndBtn.addEventListener('click', () => editEndDialog.close());
editEndDialog.addEventListener('close', () => {
  editEndDialog.returnValue = '';
  state.editingEndGroupId = null;
});

editEndForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.editingEndGroupId) return;
  const parsed = new Date(editEndsAtInput.value).getTime();
  if (!Number.isFinite(parsed)) {
    showToast('Please choose a valid date and time.');
    return;
  }
  try {
    await api(`/api/admin/groups/${encodeURIComponent(state.editingEndGroupId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ endsAt: parsed }),
    });
    editEndDialog.close();
    showToast('Updated session end date & time.');
  } catch (err) {
    showToast(err.message);
  }
});

moreAdd1dBtn.addEventListener('click', async () => {
  const g = state.data?.groups.find((x) => x.id === state.moreGroupId);
  hideMorePopover();
  if (!g) return;
  try {
    await api(`/api/admin/groups/${encodeURIComponent(g.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ addMinutes: 1440 }),
    });
    showToast(`Added +1 Day (24h) to ${g.clientName}`);
  } catch (err) {
    showToast(err.message);
  }
});

moreRotateBtn.addEventListener('click', async () => {
  const g = state.data?.groups.find((x) => x.id === state.moreGroupId);
  hideMorePopover();
  if (!g) return;
  if (!window.confirm(`Rotate code for ${g.clientName}? Old code (${g.code}) stops working immediately.`)) return;
  try {
    await api(`/api/admin/groups/${encodeURIComponent(g.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ action: 'regenerate_code' }),
    });
    showToast('Generated new access code.');
  } catch (err) {
    showToast(err.message);
  }
});

moreCompleteBtn.addEventListener('click', async () => {
  const g = state.data?.groups.find((x) => x.id === state.moreGroupId);
  hideMorePopover();
  if (!g) return;
  if (!window.confirm(`End pilot session for ${g.clientName} now?`)) return;
  try {
    await api(`/api/admin/groups/${encodeURIComponent(g.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ action: 'complete' }),
    });
    showToast('Session marked completed.');
  } catch (err) {
    showToast(err.message);
  }
});

moreDeleteBtn.addEventListener('click', async () => {
  const g = state.data?.groups.find((x) => x.id === state.moreGroupId);
  hideMorePopover();
  if (!g) return;
  if (!window.confirm(`Delete client group "${g.clientName}"?`)) return;
  try {
    await api(`/api/admin/groups/${encodeURIComponent(g.id)}`, { method: 'DELETE' });
    showToast('Client group deleted.');
  } catch (err) {
    showToast(err.message);
  }
});

function renderGroups(force = false) {
  if (!state.data) return;
  const query = groupSearch.value.trim().toLowerCase();
  const groups = state.data.groups.filter((g) => {
    if (!query) return true;
    return `${g.clientName} ${g.code}`.toLowerCase().includes(query);
  });

  const sig = JSON.stringify([
    query,
    groups.map((g) => [g.id, g.clientName, g.code, g.status, g.privacyMode, g.allowControl, g.viewersOnline, g.liveViewers]),
    state.data.instances.map((i) => [i.id, i.groupId, i.label, i.accountUsername, i.isOnline]),
  ]);
  if (!force && sig === state.lastGroupsSig) {
    // Only refresh clocks smoothly without tearing down buttons!
    document.querySelectorAll('[data-group-clock]').forEach((el) => {
      const gid = el.getAttribute('data-group-clock');
      const g = state.data.groups.find((x) => x.id === gid);
      if (g) el.textContent = formatClock(liveRemaining(g));
    });
    return;
  }
  state.lastGroupsSig = sig;

  groupCountEl.textContent = String(state.data.groups.length);
  noGroupsHint.classList.toggle('hidden', state.data.groups.length > 0);
  groupsList.replaceChildren();

  for (const g of groups) {
    const linked = state.data.instances.filter((i) => i.groupId === g.id);
    const li = document.createElement('li');
    li.className = 'group-card';

    // Top Header Row
    const head = document.createElement('div');
    head.className = 'group-header-row';

    const left = document.createElement('div');
    left.className = 'stack-sm';

    const nameRow = document.createElement('div');
    nameRow.className = 'row-actions';
    const h3 = document.createElement('h3');
    h3.className = 'group-title';
    h3.textContent = g.clientName;

    const renameBtn = document.createElement('button');
    renameBtn.type = 'button';
    renameBtn.className = 'icon-eye-btn';
    renameBtn.title = 'Rename client';
    renameBtn.setAttribute('aria-label', `Rename ${g.clientName}`);
    renameBtn.append(createIcon('edit'));
    renameBtn.addEventListener('click', async () => {
      const next = window.prompt('Rename client group:', g.clientName);
      if (next === null) return;
      const trimmed = next.trim();
      if (!trimmed || trimmed === g.clientName) return;
      try {
        await api(`/api/admin/groups/${encodeURIComponent(g.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ clientName: trimmed }),
        });
        showToast(`Renamed to ${trimmed}`);
      } catch (err) {
        showToast(err.message);
      }
    });

    const statusBadge = document.createElement('span');
    statusBadge.className =
      g.status === 'RUNNING' ? 'badge badge-running' : g.status === 'PAUSED' ? 'badge badge-paused' : 'badge badge-completed';
    statusBadge.append(
      makeDot(g.status === 'RUNNING' ? 'online' : g.status === 'PAUSED' ? 'warn' : 'off'),
      document.createTextNode(g.status === 'RUNNING' ? 'Active' : g.status === 'PAUSED' ? 'Paused' : 'Completed')
    );

    const viewerBadge = document.createElement('span');
    viewerBadge.className = g.liveViewers > 0 ? 'badge badge-live' : g.viewersOnline > 0 ? 'badge badge-running' : 'badge';
    viewerBadge.append(
      createIcon('eye'),
      document.createTextNode(
        g.liveViewers > 0
          ? `${g.viewersOnline} Online (${g.liveViewers} Live)`
          : g.viewersOnline > 0
            ? `${g.viewersOnline} Viewing`
            : '0 Viewers'
      )
    );

    nameRow.append(h3, renameBtn, statusBadge, viewerBadge);
    left.append(nameRow);

    const codeRow = document.createElement('div');
    codeRow.className = 'row-actions';
    const codeChip = makeCodeRevealChip(g);

    const copyCodeBtn = document.createElement('button');
    copyCodeBtn.type = 'button';
    copyCodeBtn.className = 'btn btn-sm';
    copyCodeBtn.append(createIcon('copy'), document.createTextNode('Copy Code'));
    copyCodeBtn.addEventListener('click', async () => {
      await navigator.clipboard.writeText(g.code);
      showToast(isCodeHidden(g.id) ? 'Copied access code' : `Copied code ${g.code}`);
    });

    const copyLinkBtn = document.createElement('button');
    copyLinkBtn.type = 'button';
    copyLinkBtn.className = 'btn btn-sm';
    copyLinkBtn.append(createIcon('link'), document.createTextNode('Share Link'));
    copyLinkBtn.addEventListener('click', async () => {
      const link = `${location.origin}/v/${encodeURIComponent(g.code)}`;
      await navigator.clipboard.writeText(link);
      showToast('Copied direct client link.');
    });

    codeRow.append(codeChip, copyCodeBtn, copyLinkBtn);
    left.append(codeRow);

    const timerWrap = document.createElement('div');
    timerWrap.className = 'stack-sm';
    timerWrap.style.justifyItems = 'end';
    const timerPill = document.createElement('div');
    timerPill.className = 'timer-pill-lg';
    const clockEl = document.createElement('output');
    clockEl.setAttribute('data-group-clock', g.id);
    clockEl.textContent = formatClock(liveRemaining(g));
    timerPill.append(createIcon('clock'), clockEl);
    timerWrap.append(timerPill);
    if (g.endsAt) {
      const endLabel = document.createElement('span');
      endLabel.className = 'frame-meta';
      endLabel.textContent = g.status === 'COMPLETED' ? `Ended ${formatEndDateTime(g.endsAt)}` : `Ends ${formatEndDateTime(g.endsAt)}`;
      timerWrap.append(endLabel);
    }

    head.append(left, timerWrap);

    // Linked accounts summary
    const linkedSummary = document.createElement('div');
    linkedSummary.className = 'frame-meta';
    linkedSummary.textContent =
      linked.length > 0
        ? `Linked (${linked.length}): ${linked.map((i) => `${i.label}${i.isOnline ? '' : ' [offline]'}`).join(', ')}`
        : 'No game windows linked yet — click Link Accounts to assign windows.';

    // Organized Action Bar (Primary left · Safety + Overflow right)
    const actionBar = document.createElement('div');
    actionBar.className = 'group-actions-bar';

    const primaryGroup = document.createElement('div');
    primaryGroup.className = 'row-actions';

    const linkBtn = document.createElement('button');
    linkBtn.type = 'button';
    linkBtn.className = 'btn btn-sm btn-primary';
    linkBtn.append(createIcon('monitor'), document.createTextNode(`Link Accounts (${linked.length})`));
    linkBtn.addEventListener('click', () => openLinkDialog(g));

    const add30Btn = document.createElement('button');
    add30Btn.type = 'button';
    add30Btn.className = 'btn btn-sm';
    add30Btn.append(createIcon('plus'), document.createTextNode('30m'));
    add30Btn.addEventListener('click', async () => {
      try {
        await api(`/api/admin/groups/${encodeURIComponent(g.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ addMinutes: 30 }),
        });
        showToast(`Added +30 minutes to ${g.clientName}`);
      } catch (err) {
        showToast(err.message);
      }
    });

    primaryGroup.append(linkBtn, add30Btn);

    const secondaryGroup = document.createElement('div');
    secondaryGroup.className = 'row-actions';

    const privacyBtn = document.createElement('button');
    privacyBtn.type = 'button';
    privacyBtn.className = g.privacyMode ? 'btn btn-sm btn-warning' : 'btn btn-sm';
    privacyBtn.append(createIcon('shield'), document.createTextNode(g.privacyMode ? 'Shield ON' : 'Privacy Shield'));
    privacyBtn.addEventListener('click', async () => {
      try {
        await api(`/api/admin/groups/${encodeURIComponent(g.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ privacyMode: !g.privacyMode }),
        });
        showToast(!g.privacyMode ? 'Privacy Shield enabled (screens masked).' : 'Privacy Shield disabled.');
      } catch (err) {
        showToast(err.message);
      }
    });

    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'btn btn-icon-sm';
    moreBtn.setAttribute('aria-label', `More actions for ${g.clientName}`);
    moreBtn.append(createIcon('more'));
    moreBtn.addEventListener('click', () => openMorePopover(g));

    const controlBtn = document.createElement('button');
    controlBtn.type = 'button';
    controlBtn.className = g.allowControl ? 'btn btn-primary btn-sm' : 'btn btn-sm';
    controlBtn.append(createIcon('monitor'), document.createTextNode(g.allowControl ? 'Control ON' : 'Control OFF'));
    controlBtn.title = 'Allow this client to click & type on their assigned Roblox window';
    controlBtn.addEventListener('click', async () => {
      try {
        await api(`/api/admin/groups/${encodeURIComponent(g.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ allowControl: !g.allowControl }),
        });
        showToast(!g.allowControl ? 'Remote Control enabled for this client.' : 'Remote Control disabled.');
      } catch (err) {
        showToast(err.message);
      }
    });

    secondaryGroup.append(controlBtn, privacyBtn, moreBtn);
    actionBar.append(primaryGroup, secondaryGroup);

    li.append(head, linkedSummary, actionBar);
    groupsList.append(li);
  }
}

function renderState(data) {
  state.data = data;
  state.syncAtMs = Date.now();
  const machines = data.onlineMachines || [];
  const agentLabel =
    machines.length > 1
      ? `${machines.length} PCs Online (${machines.join(', ')})`
      : machines.length === 1
        ? `PC Online (${machines[0]})`
        : 'PC Agent Offline';
  agentStatusBadge.replaceChildren(makeDot(data.agentOnline ? 'online' : 'off'), document.createTextNode(agentLabel));
  agentStatusBadge.className = data.agentOnline ? 'badge badge-running' : 'badge badge-offline';
  renderStats();
  renderInstances();
  renderGroups();
  renderOverview();
}

function updatePickerSaveLabel(dialogEl, count) {
  const submitBtn = dialogEl.querySelector('button[type="submit"].btn-primary');
  if (!submitBtn) return;
  if (dialogEl === linkDialog) {
    submitBtn.textContent = `Save Linked Accounts (${count})`;
  } else {
    submitBtn.textContent = `Create & Generate Code (${count})`;
  }
}

function populateInstancePicker(listEl, checkedSet, searchQuery = '', targetGroupId = null, dialogEl = null) {
  listEl.replaceChildren();
  const q = searchQuery.trim().toLowerCase();
  // Only show valid online windows + any already-linked window of THIS target group (hide unlinked offline junk)
  const visiblePool = (state.data?.instances || []).filter(
    (inst) => inst.isOnline || (targetGroupId && inst.groupId === targetGroupId)
  );
  const instances = visiblePool.filter((inst) => {
    if (!q) return true;
    return `${inst.machineId || ''} ${inst.label} ${inst.accountUsername || ''} ${inst.windowTitle} ${inst.processName}`
      .toLowerCase()
      .includes(q);
  });

  if (dialogEl) updatePickerSaveLabel(dialogEl, checkedSet.size);

  if (!instances.length) {
    const li = document.createElement('li');
    li.className = 'frame-meta';
    li.textContent = visiblePool.length
      ? 'No matching windows found for your search.'
      : 'No online game windows detected yet.';
    listEl.append(li);
    return;
  }

  const groupsById = new Map((state.data?.groups || []).map((g) => [g.id, g.clientName]));
  for (const inst of instances) {
    const ownedByOther = Boolean(inst.groupId && inst.groupId !== targetGroupId);
    const li = document.createElement('li');
    const label = document.createElement('label');
    label.className = ownedByOther ? 'checkbox-row is-locked' : 'checkbox-row';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = inst.id;
    cb.disabled = ownedByOther;
    cb.checked = !ownedByOther && checkedSet.has(inst.id);
    cb.addEventListener('change', () => {
      if (cb.disabled) return;
      if (cb.checked) checkedSet.add(inst.id);
      else checkedSet.delete(inst.id);
      if (dialogEl) updatePickerSaveLabel(dialogEl, checkedSet.size);
    });

    const span = document.createElement('span');
    const baseText = formatInstanceDisplay(inst);
    const offlineTag = inst.isOnline ? '' : ' [offline]';
    const ownerTag = ownedByOther ? ` · Assigned to ${groupsById.get(inst.groupId) || 'another client'} (Locked)` : '';
    span.textContent = `${baseText}${offlineTag}${ownerTag}`;
    label.append(cb, span);
    li.append(label);
    listEl.append(li);
  }
}

function openLinkDialog(group) {
  state.linkingGroupId = group.id;
  linkTargetName.textContent = `${group.clientName} (${group.code})`;
  state.linkCheckedIds = new Set(state.data.instances.filter((i) => i.groupId === group.id).map((i) => i.id));
  linkPickerSearch.value = '';
  populateInstancePicker(linkInstancesPicker, state.linkCheckedIds, '', group.id, linkDialog);
  linkDialog.showModal();
}

const endsAtInput = document.getElementById('ends-at-input');

document.querySelectorAll('.preset-end-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const hours = Number(btn.dataset.hours) || 24;
    endsAtInput.value = toDateTimeLocalValue(Date.now() + hours * 3600_000);
  });
});

openCreateBtn.addEventListener('click', () => {
  createForm.reset();
  const nowMs = Date.now();
  endsAtInput.min = toDateTimeLocalValue(nowMs + 60_000);
  endsAtInput.value = toDateTimeLocalValue(nowMs + 24 * 3600_000);
  state.createCheckedIds = new Set();
  createPickerSearch.value = '';
  populateInstancePicker(createInstancesPicker, state.createCheckedIds, '', null, createDialog);
  createDialog.showModal();
});

createPickerSearch.addEventListener('input', () => {
  populateInstancePicker(createInstancesPicker, state.createCheckedIds, createPickerSearch.value, null, createDialog);
});
createSelectOnlineBtn.addEventListener('click', () => {
  for (const inst of state.data?.instances || []) {
    if (inst.isOnline && !inst.groupId) state.createCheckedIds.add(inst.id);
  }
  populateInstancePicker(createInstancesPicker, state.createCheckedIds, createPickerSearch.value, null, createDialog);
});
createUnselectAllBtn.addEventListener('click', () => {
  state.createCheckedIds.clear();
  populateInstancePicker(createInstancesPicker, state.createCheckedIds, createPickerSearch.value, null, createDialog);
});

linkPickerSearch.addEventListener('input', () => {
  populateInstancePicker(linkInstancesPicker, state.linkCheckedIds, linkPickerSearch.value, state.linkingGroupId, linkDialog);
});
linkSelectOnlineBtn.addEventListener('click', () => {
  for (const inst of state.data?.instances || []) {
    if (inst.isOnline && (!inst.groupId || inst.groupId === state.linkingGroupId)) {
      state.linkCheckedIds.add(inst.id);
    }
  }
  populateInstancePicker(linkInstancesPicker, state.linkCheckedIds, linkPickerSearch.value, state.linkingGroupId, linkDialog);
});
linkUnselectAllBtn.addEventListener('click', () => {
  state.linkCheckedIds.clear();
  populateInstancePicker(linkInstancesPicker, state.linkCheckedIds, linkPickerSearch.value, state.linkingGroupId, linkDialog);
  showToast('Unchecked all — click Save Linked Accounts to apply.');
});

cancelCreateBtn.addEventListener('click', () => createDialog.close());
cancelLinkBtn.addEventListener('click', () => linkDialog.close());
createDialog.addEventListener('close', () => {
  createDialog.returnValue = '';
});
linkDialog.addEventListener('close', () => {
  linkDialog.returnValue = '';
  state.linkingGroupId = null;
});

createForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!createForm.checkValidity()) {
    createForm.reportValidity();
    return;
  }
  const clientName = document.getElementById('client-name-input').value.trim();
  const endsAt = new Date(endsAtInput.value).getTime();
  if (!Number.isFinite(endsAt) || endsAt <= Date.now() + 30_000) {
    showToast('End date & time must be in the future.');
    return;
  }
  const notes = document.getElementById('notes-input').value.trim();
  const instanceIds = [...state.createCheckedIds];

  try {
    const res = await api('/api/admin/groups', {
      method: 'POST',
      body: JSON.stringify({ clientName, endsAt, notes, instanceIds }),
    });
    createDialog.close();
    showToast(`Created group! Code: ${res.code}`);
  } catch (err) {
    showToast(err.message);
  }
});

linkForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.linkingGroupId) return;
  const instanceIds = [...state.linkCheckedIds];
  try {
    await api(`/api/admin/groups/${encodeURIComponent(state.linkingGroupId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ instanceIds }),
    });
    linkDialog.close();
    showToast('Updated linked accounts.');
  } catch (err) {
    showToast(err.message);
  }
});

instanceSearch.addEventListener('input', () => renderInstances(true));
groupSearch.addEventListener('input', () => renderGroups(true));
overviewSearch.addEventListener('input', () => renderOverview(true));
overviewClearOfflineBtn.addEventListener('click', () => clearOfflineBtn.click());

for (const btn of overviewFilterBtns) {
  btn.addEventListener('click', () => {
    state.overviewFilter = btn.dataset.overviewFilter || 'all';
    for (const b of overviewFilterBtns) b.classList.toggle('is-active', b === btn);
    renderOverview(true);
  });
}

togglePreviewsBtn.addEventListener('click', () => {
  state.overviewPreviews = !state.overviewPreviews;
  togglePreviewsBtn.setAttribute('aria-pressed', String(state.overviewPreviews));
  togglePreviewsBtn.textContent = state.overviewPreviews ? 'Live Previews: ON' : 'Live Previews: Off';
  togglePreviewsBtn.classList.toggle('btn-primary', state.overviewPreviews);
  syncAdminMonitor();
  renderOverview(true);
});

function formatAgo(ts) {
  if (!ts) return 'never';
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 10) return 'just now';
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}

function swapAdminFrame(slotKey, imgEl, placeholderEl, instanceId, stamp) {
  let slot = state.frameLoading.get(slotKey);
  if (!slot) {
    slot = { inFlight: false, pending: null };
    state.frameLoading.set(slotKey, slot);
  }
  const url = `/api/admin/frame/${encodeURIComponent(instanceId)}?t=${stamp || Date.now()}`;
  if (slot.inFlight) {
    slot.pending = url;
    return;
  }
  slot.inFlight = true;
  const loader = new Image();
  const done = () => {
    slot.inFlight = false;
    if (slot.pending) {
      const next = slot.pending;
      slot.pending = null;
      const nextStamp = next.split('?t=')[1];
      swapAdminFrame(slotKey, imgEl, placeholderEl, instanceId, nextStamp);
    }
  };
  loader.onload = () => {
    imgEl.src = url;
    imgEl.classList.remove('hidden');
    if (placeholderEl) placeholderEl.classList.add('hidden');
    done();
  };
  loader.onerror = done;
  loader.src = url;
}

async function syncAdminMonitor() {
  if (!state.authenticated) return;
  const isOverview = state.activeView === 'overview';
  const active = Boolean((isOverview && state.overviewPreviews) || state.watchInstanceId);
  clearInterval(state.monitorHeartbeatTimer);
  state.monitorHeartbeatTimer = null;

  const push = () =>
    fetch('/api/admin/monitor', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        active,
        previewAll: Boolean(isOverview && state.overviewPreviews),
        watchInstanceId: state.watchInstanceId,
      }),
    }).catch(() => {});

  push();
  if (active) {
    state.monitorHeartbeatTimer = setInterval(push, 8000);
  }
}

function openAdminWatch(inst) {
  state.watchInstanceId = inst.id;
  adminWatchTitle.textContent = formatInstanceName(inst);
  adminWatchPc.textContent = inst.machineId || 'PC-1';
  adminWatchMeta.textContent = `${inst.processName} · ${inst.windowTitle}`;
  adminWatchFps.textContent = '30 FPS target';
  adminWatchImg.classList.add('hidden');
  adminWatchImg.removeAttribute('src');
  adminWatchPlaceholder.classList.remove('hidden');
  adminWatchDialog.showModal();
  syncAdminMonitor();
  swapAdminFrame('watch', adminWatchImg, adminWatchPlaceholder, inst.id, Date.now());
  clearInterval(state.watchPollTimer);
  state.watchPollTimer = setInterval(() => {
    if (!adminWatchDialog.open || !state.watchInstanceId) return;
    if (Date.now() - state.lastSseAt > 1200) {
      swapAdminFrame('watch', adminWatchImg, adminWatchPlaceholder, state.watchInstanceId, Date.now());
    }
  }, 450);
}

adminWatchDialog.addEventListener('close', () => {
  clearInterval(state.watchPollTimer);
  state.watchPollTimer = null;
  state.watchInstanceId = null;
  adminWatchImg.removeAttribute('src');
  syncAdminMonitor();
});

function renderOverview(force = false) {
  if (!state.data) return;
  const machines = state.data.machines || [];
  const allInst = state.data.instances || [];
  const groupsById = new Map((state.data.groups || []).map((g) => [g.id, g]));

  const offlineInstCount = allInst.filter((i) => !i.isOnline).length;
  const offlineMachineCount = machines.filter((m) => !m.online).length;
  const totalAlerts = offlineInstCount + offlineMachineCount;

  overviewAlertPill.textContent = String(totalAlerts);
  overviewAlertPill.classList.toggle('hidden', totalAlerts === 0);

  if (state.activeView !== 'overview') return;

  const onlineCount = allInst.filter((i) => i.isOnline).length;
  const unassignedCount = allInst.filter((i) => !i.groupId).length;
  overviewCountEl.textContent = String(allInst.length);
  overviewClearOfflineBtn.classList.toggle('hidden', offlineInstCount === 0);
  overviewClearOfflineBtn.textContent = `Clear Offline (${offlineInstCount})`;

  if (totalAlerts > 0) {
    overviewHealthBadge.className = 'badge badge-offline';
    overviewHealthBadge.replaceChildren(
      makeDot('off'),
      document.createTextNode(
        `${offlineInstCount} Window${offlineInstCount === 1 ? '' : 's'} Offline` +
          (offlineMachineCount > 0 ? ` · ${offlineMachineCount} PC Disconnected` : '')
      )
    );
  } else {
    overviewHealthBadge.className = 'badge badge-running';
    overviewHealthBadge.replaceChildren(makeDot('online'), document.createTextNode(`All Working (${onlineCount} Online)`));
  }

  for (const btn of overviewFilterBtns) {
    const f = btn.dataset.overviewFilter;
    if (f === 'all') btn.textContent = `All (${allInst.length})`;
    else if (f === 'online') btn.textContent = `Online (${onlineCount})`;
    else if (f === 'offline') btn.textContent = `Disconnected (${offlineInstCount})`;
    else if (f === 'unassigned') btn.textContent = `Unassigned (${unassignedCount})`;
  }

  overviewMachinesStrip.replaceChildren();
  if (machines.length === 0) {
    const emptyChip = document.createElement('span');
    emptyChip.className = 'machine-chip is-offline';
    emptyChip.append(makeDot('off'), document.createTextNode('No PC agents connected yet'));
    overviewMachinesStrip.append(emptyChip);
  } else {
    for (const m of machines) {
      const chip = document.createElement('span');
      chip.className = m.online ? 'machine-chip' : 'machine-chip is-offline';
      const detail = m.online
        ? `${m.id} · Online (${m.onlineWindows} active${m.offlineWindows ? `, ${m.offlineWindows} off` : ''})`
        : `${m.id} · Disconnected (${formatAgo(m.lastSeenAt)})`;
      chip.append(makeDot(m.online ? 'online' : 'off'), document.createTextNode(detail));
      overviewMachinesStrip.append(chip);
    }
  }

  const q = overviewSearch.value.trim().toLowerCase();
  const filtered = allInst
    .filter((inst) => {
      if (state.overviewFilter === 'online' && !inst.isOnline) return false;
      if (state.overviewFilter === 'offline' && inst.isOnline) return false;
      if (state.overviewFilter === 'unassigned' && inst.groupId) return false;
      if (!q) return true;
      const g = inst.groupId ? groupsById.get(inst.groupId) : null;
      return `${inst.machineId || ''} ${inst.label} ${inst.accountUsername || ''} ${inst.windowTitle} ${g?.clientName || ''}`
        .toLowerCase()
        .includes(q);
    })
    .sort((a, b) => Number(a.isOnline) - Number(b.isOnline) || (a.machineId || '').localeCompare(b.machineId || '') || a.label.localeCompare(b.label));

  noOverviewHint.classList.toggle('hidden', filtered.length > 0);

  const sig = JSON.stringify([
    state.overviewFilter,
    q,
    state.overviewPreviews,
    filtered.map((i) => [i.id, i.machineId, i.label, i.accountUsername, i.groupId, i.isOnline, i.privacyMode, i.demandTier]),
    (state.data.groups || []).map((g) => [g.id, g.clientName, g.status]),
  ]);

  if (!force && sig === state.lastOverviewSig) {
    // Only refresh frame images or offline timestamps without rebuilding cards
    for (const inst of filtered) {
      const ref = state.overviewCardRefs.get(inst.id);
      if (!ref) continue;
      if (inst.isOnline && state.overviewPreviews && inst.lastFrameAt && inst.lastFrameAt !== ref.lastFrameAt) {
        ref.lastFrameAt = inst.lastFrameAt;
        swapAdminFrame(`ov:${inst.id}`, ref.img, ref.placeholder, inst.id, inst.lastFrameAt);
      }
      if (!inst.isOnline && ref.statusNote) {
        ref.statusNote.textContent = `Last seen ${formatAgo(inst.lastSeenAt)}`;
      }
    }
    return;
  }
  state.lastOverviewSig = sig;
  state.overviewCardRefs.clear();
  overviewGrid.replaceChildren();

  for (const inst of filtered) {
    const grp = inst.groupId ? groupsById.get(inst.groupId) : null;
    const card = document.createElement('article');
    card.className = inst.isOnline ? 'monitor-card' : 'monitor-card is-disconnected';

    const stage = document.createElement('div');
    stage.className = 'monitor-stage';
    if (inst.isOnline) {
      stage.title = 'Click to watch live';
      stage.addEventListener('click', () => openAdminWatch(inst));
    }

    const stageTop = document.createElement('div');
    stageTop.className = 'monitor-stage-top';

    const pcBadge = document.createElement('span');
    pcBadge.className = 'badge badge-overlay';
    pcBadge.textContent = inst.machineId || 'PC-1';

    const stBadge = document.createElement('span');
    stBadge.className = inst.isOnline
      ? inst.demandTier === 2
        ? 'badge badge-live badge-overlay'
        : 'badge badge-running badge-overlay'
      : 'badge badge-offline badge-overlay';
    const stLabel = !inst.isOnline ? 'Disconnected' : inst.demandTier === 2 ? 'Live' : inst.demandTier === 1 ? 'Snapshot' : 'Online';
    stBadge.append(makeDot(inst.isOnline ? (inst.demandTier === 2 ? 'live' : 'online') : 'off'), document.createTextNode(stLabel));

    stageTop.append(pcBadge, stBadge);

    const img = document.createElement('img');
    img.className = 'frame-img hidden';
    img.alt = `${inst.label} preview`;
    img.width = 640;
    img.height = 360;

    const placeholder = document.createElement('div');
    placeholder.className = 'frame-placeholder';
    const phStrong = document.createElement('strong');
    phStrong.textContent = !inst.isOnline ? 'Disconnected' : state.overviewPreviews ? 'Waiting for frame…' : 'Preview Off (0% CPU)';
    const phSub = document.createElement('span');
    phSub.textContent = !inst.isOnline ? `Last seen ${formatAgo(inst.lastSeenAt)}` : 'Click Watch or enable Live Previews';
    placeholder.append(phStrong, phSub);

    stage.append(stageTop, img, placeholder);
    if (inst.isOnline && (state.overviewPreviews || inst.lastFrameAt)) {
      swapAdminFrame(`ov:${inst.id}`, img, placeholder, inst.id, inst.lastFrameAt || Date.now());
    }

    const body = document.createElement('div');
    body.className = 'monitor-card-body';

    const titleRow = document.createElement('div');
    titleRow.className = 'row-between';
    const titleEl = document.createElement('strong');
    titleEl.className = 'monitor-card-title';
    titleEl.textContent = formatInstanceName(inst);
    titleRow.append(titleEl);

    const metaRow = document.createElement('div');
    metaRow.className = 'row-between';
    const grpWrap = document.createElement('div');
    grpWrap.className = 'row-actions';
    if (grp) {
      const grpName = document.createElement('span');
      grpName.className = 'frame-meta';
      grpName.textContent = `${grp.clientName} ·`;
      grpWrap.append(grpName, makeCodeRevealChip(grp, true));
    } else {
      const grpName = document.createElement('span');
      grpName.className = 'frame-meta';
      grpName.textContent = 'Unassigned';
      grpWrap.append(grpName);
    }
    const statusNote = document.createElement('span');
    statusNote.className = 'frame-meta';
    statusNote.textContent = inst.isOnline ? inst.processName : `Last seen ${formatAgo(inst.lastSeenAt)}`;
    metaRow.append(grpWrap, statusNote);

    const actions = document.createElement('div');
    actions.className = 'row-between';

    if (grp) {
      const clock = document.createElement('span');
      clock.className = 'code-chip';
      clock.setAttribute('data-group-clock', grp.id);
      clock.textContent = formatClock(liveRemaining(grp));
      actions.append(clock);
    } else {
      const tag = document.createElement('span');
      tag.className = 'badge';
      tag.textContent = 'Not Linked';
      actions.append(tag);
    }

    const actBtn = document.createElement('button');
    actBtn.type = 'button';
    if (inst.isOnline) {
      actBtn.className = 'btn btn-primary btn-sm';
      actBtn.textContent = 'Watch Live';
      actBtn.addEventListener('click', () => openAdminWatch(inst));
    } else {
      actBtn.className = 'btn btn-danger btn-sm';
      actBtn.textContent = 'Remove';
      actBtn.addEventListener('click', async () => {
        try {
          await api(`/api/admin/instances/${encodeURIComponent(inst.id)}`, { method: 'DELETE' });
          showToast('Removed disconnected window.');
        } catch (err) {
          showToast(err.message);
        }
      });
    }
    actions.append(actBtn);

    body.append(titleRow, metaRow, actions);
    card.append(stage, body);
    overviewGrid.append(card);
    state.overviewCardRefs.set(inst.id, { img, placeholder, statusNote, lastFrameAt: inst.lastFrameAt || 0 });
  }
}

function connectAdminSse() {
  if (state.eventSource) state.eventSource.close();
  // Authenticated via HttpOnly cookie — zero secrets in URL!
  const es = new EventSource('/api/admin/events');
  state.eventSource = es;
  adminConnState.textContent = 'Connected · Live Admin Sync';

  es.addEventListener('state', (ev) => {
    state.lastSseAt = Date.now();
    renderState(JSON.parse(ev.data));
  });

  es.addEventListener('frame_updated', (ev) => {
    state.lastSseAt = Date.now();
    const { instanceId, updatedAt, measuredFps } = JSON.parse(ev.data);
    if (adminWatchDialog.open && state.watchInstanceId === instanceId) {
      if (measuredFps > 0) adminWatchFps.textContent = `${measuredFps} fps actual · 30 FPS target`;
      swapAdminFrame('watch', adminWatchImg, adminWatchPlaceholder, instanceId, updatedAt);
    }
    if (state.activeView === 'overview' && state.overviewPreviews) {
      const ref = state.overviewCardRefs.get(instanceId);
      if (ref) {
        ref.lastFrameAt = updatedAt;
        swapAdminFrame(`ov:${instanceId}`, ref.img, ref.placeholder, instanceId, updatedAt);
      }
    }
  });

  es.addEventListener('ping', () => {
    state.lastSseAt = Date.now();
  });

  es.onerror = () => {
    adminConnState.textContent = 'Reconnecting…';
  };
}

function enterConsole() {
  state.authenticated = true;
  authView.classList.add('hidden');
  appView.classList.remove('hidden');
  logoutBtn.classList.remove('hidden');
  refreshAdminState();
  connectAdminSse();
  syncAdminMonitor();
  if (state.activeView === 'catalog' || state.activeView === 'contacts') refreshAdminCatalog();
  clearInterval(state.pollTimer);
  // Resilience fallback: if any proxy/tunnel buffers SSE, keep Admin UI synced every 4s
  state.pollTimer = setInterval(() => {
    if (state.authenticated && Date.now() - state.lastSseAt > 4000) {
      refreshAdminState();
    }
  }, 4000);
}

async function unlockWithToken(token) {
  authServerError.classList.remove('visible');
  authServerError.textContent = '';
  try {
    const res = await fetch('/api/admin/auth', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      authServerError.textContent = body.error || 'Invalid admin token. Check terminal output or data/local-secrets.json.';
      authServerError.classList.add('visible');
      return;
    }
    tokenInput.value = '';
    enterConsole();
  } catch {
    authServerError.textContent = 'Cannot reach Songza Shop server.';
    authServerError.classList.add('visible');
  }
}

authForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!authForm.checkValidity()) {
    tokenInput.reportValidity();
    return;
  }
  unlockWithToken(tokenInput.value.trim());
});

logoutBtn.addEventListener('click', async () => {
  clearInterval(state.pollTimer);
  clearInterval(state.monitorHeartbeatTimer);
  clearInterval(state.watchPollTimer);
  state.pollTimer = null;
  state.monitorHeartbeatTimer = null;
  state.watchPollTimer = null;
  state.watchInstanceId = null;
  if (adminWatchDialog.open) adminWatchDialog.close();
  if (state.eventSource) state.eventSource.close();
  state.eventSource = null;
  await fetch('/api/admin/monitor', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ active: false }),
  }).catch(() => {});
  state.authenticated = false;
  await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
  appView.classList.add('hidden');
  logoutBtn.classList.add('hidden');
  authView.classList.remove('hidden');
  adminConnState.textContent = 'Locked';
  tokenInput.value = '';
  tokenInput.focus();
});

// Auto-restore authenticated HttpOnly cookie session on page load
fetch('/api/admin/session', { credentials: 'same-origin' })
  .then((r) => r.json())
  .then((data) => {
    if (data?.authenticated) enterConsole();
  })
  .catch(() => {});

// ---------------- ADMIN PRODUCTS & CATEGORIES MANAGER ----------------
const adminCatalogState = {
  categories: [],
  products: [],
  contacts: [],
  editingProductId: null,
  uploadedImageData: '',
};

function formatPeso(amount) {
  const num = Number(amount) || 0;
  return `₱${num.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function populateCategorySelect(selectedId = '') {
  if (!prodCategoryInput) return;
  prodCategoryInput.replaceChildren();
  const noneOpt = document.createElement('option');
  noneOpt.value = '';
  noneOpt.textContent = 'Uncategorized';
  prodCategoryInput.append(noneOpt);
  for (const cat of adminCatalogState.categories) {
    const opt = document.createElement('option');
    opt.value = cat.id;
    opt.textContent = cat.name;
    prodCategoryInput.append(opt);
  }
  prodCategoryInput.value = selectedId || '';
}

function renderAdminCatalog() {
  if (!adminProductsGrid || !adminCategoriesList) return;
  adminProductsCount.textContent = String(adminCatalogState.products.length);

  adminCategoriesList.replaceChildren();
  if (adminCatalogState.categories.length === 0) {
    const hint = document.createElement('span');
    hint.className = 'frame-meta';
    hint.textContent = 'No categories yet — add your first game or service category above.';
    adminCategoriesList.append(hint);
  } else {
    for (const cat of adminCatalogState.categories) {
      const chip = document.createElement('span');
      chip.className = 'machine-chip';
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'icon-eye-btn';
      del.title = `Delete ${cat.name}`;
      del.setAttribute('aria-label', `Delete category ${cat.name}`);
      del.append(createIcon('x'));
      del.addEventListener('click', async () => {
        try {
          const res = await api(`/api/admin/categories/${encodeURIComponent(cat.id)}`, { method: 'DELETE' });
          if (res.catalog) {
            adminCatalogState.categories = res.catalog.categories;
            adminCatalogState.products = res.catalog.products;
            renderAdminCatalog();
          }
          showToast(`Removed category ${cat.name}`);
        } catch (err) {
          showToast(err.message);
        }
      });
      chip.append(document.createTextNode(cat.name), del);
      adminCategoriesList.append(chip);
    }
  }

  adminProductsGrid.replaceChildren();
  if (adminCatalogState.products.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'catalog-empty';
    const strong = document.createElement('strong');
    strong.textContent = 'No products yet';
    const sub = document.createElement('span');
    sub.textContent = 'Click + Add Product to publish an item or pilot package to the storefront.';
    empty.append(strong, sub);
    adminProductsGrid.append(empty);
    return;
  }

  for (const p of adminCatalogState.products) {
    const card = document.createElement('article');
    card.className = 'product-card';

    const thumb = document.createElement('div');
    thumb.className = 'product-thumb';
    if (p.imageUrl) {
      const img = document.createElement('img');
      img.src = p.imageUrl;
      img.alt = p.title;
      thumb.append(img);
    } else {
      const ph = document.createElement('span');
      ph.className = 'frame-meta';
      ph.textContent = p.categoryName || 'No Image';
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

    const title = document.createElement('h3');
    title.className = 'product-title';
    title.textContent = p.title;

    const footer = document.createElement('div');
    footer.className = 'product-footer';
    const stock = document.createElement('span');
    stock.className = Number(p.stock) > 0 ? 'product-stock' : 'product-stock is-out';
    stock.textContent = `${p.stock} in stock`;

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

    const actions = document.createElement('div');
    actions.className = 'row-between';
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-sm';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => openProductModal(p));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger btn-sm';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', async () => {
      try {
        const res = await api(`/api/admin/products/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
        if (res.catalog) {
          adminCatalogState.categories = res.catalog.categories;
          adminCatalogState.products = res.catalog.products;
          renderAdminCatalog();
        }
        showToast(`Deleted ${p.title}`);
      } catch (err) {
        showToast(err.message);
      }
    });
    actions.append(editBtn, delBtn);

    body.append(title, footer, actions);
    card.append(thumb, body);
    adminProductsGrid.append(card);
  }
}

async function refreshAdminCatalog() {
  if (!state.authenticated) return;
  try {
    const res = await fetch('/api/admin/catalog', { credentials: 'same-origin', cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    adminCatalogState.categories = Array.isArray(data.categories) ? data.categories : [];
    adminCatalogState.products = Array.isArray(data.products) ? data.products : [];
    adminCatalogState.contacts = Array.isArray(data.contacts) ? data.contacts : [];
    renderAdminCatalog();
    renderAdminContacts();
  } catch {
    // ignore transient error
  }
}

function renderAdminContacts() {
  if (!adminContactsList || !adminContactsCount) return;
  adminContactsCount.textContent = String(adminCatalogState.contacts.length);
  adminContactsList.replaceChildren();

  if (adminCatalogState.contacts.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'catalog-empty';
    const strong = document.createElement('strong');
    strong.textContent = 'No contact links added yet';
    const sub = document.createElement('span');
    sub.textContent = 'Add your Discord, Facebook, Messenger, or Telegram above so customers can reach you.';
    empty.append(strong, sub);
    adminContactsList.append(empty);
    return;
  }

  for (const c of adminCatalogState.contacts) {
    const row = document.createElement('div');
    row.className = 'contact-link-card';

    const left = document.createElement('div');
    left.className = 'stack-sm';
    const top = document.createElement('div');
    top.className = 'row-actions';
    const badge = document.createElement('span');
    badge.className = 'contact-platform-badge';
    badge.append(createIcon(getPlatformIconName(c.platform)), document.createTextNode(c.platform));
    const lbl = document.createElement('strong');
    lbl.textContent = c.label;
    top.append(badge, lbl);
    const urlText = document.createElement('span');
    urlText.className = 'frame-meta';
    urlText.textContent = c.url;
    left.append(top, urlText);

    const actions = document.createElement('div');
    actions.className = 'row-actions';
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-sm';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', async () => {
      const nextLabel = window.prompt('Edit display label:', c.label);
      if (nextLabel === null) return;
      const nextUrl = window.prompt('Edit link or username/handle:', c.url);
      if (nextUrl === null) return;
      try {
        const res = await api(`/api/admin/contacts/${encodeURIComponent(c.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ label: nextLabel.trim(), url: nextUrl.trim() }),
        });
        if (res.catalog) {
          adminCatalogState.contacts = res.catalog.contacts || [];
          renderAdminContacts();
        }
        showToast('Updated contact link.');
      } catch (err) {
        showToast(err.message);
      }
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger btn-sm';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', async () => {
      try {
        const res = await api(`/api/admin/contacts/${encodeURIComponent(c.id)}`, { method: 'DELETE' });
        if (res.catalog) {
          adminCatalogState.contacts = res.catalog.contacts || [];
          renderAdminContacts();
        }
        showToast('Removed contact link.');
      } catch (err) {
        showToast(err.message);
      }
    });

    actions.append(editBtn, delBtn);
    row.append(left, actions);
    adminContactsList.append(row);
  }
}

addContactForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!addContactForm.checkValidity()) {
    addContactForm.reportValidity();
    return;
  }
  try {
    const res = await api('/api/admin/contacts', {
      method: 'POST',
      body: JSON.stringify({
        platform: contactPlatformInput.value,
        label: contactLabelInput.value.trim(),
        url: contactUrlInput.value.trim(),
      }),
    });
    contactLabelInput.value = '';
    contactUrlInput.value = '';
    if (res.catalog) {
      adminCatalogState.contacts = res.catalog.contacts || [];
      renderAdminContacts();
    }
    showToast('Added contact link.');
  } catch (err) {
    showToast(err.message);
  }
});

const prodCropperBox = document.getElementById('prod-cropper-box');
const prodCropCanvas = document.getElementById('prod-crop-canvas');
const prodCropZoom = document.getElementById('prod-crop-zoom');

const cropState = { img: null, zoom: 1, offsetX: 0, offsetY: 0, dragging: false, lastX: 0, lastY: 0 };

function drawProductCrop() {
  if (!prodCropCanvas || !cropState.img) return;
  const ctx = prodCropCanvas.getContext('2d');
  const cw = prodCropCanvas.width;
  const ch = prodCropCanvas.height;
  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = '#081012';
  ctx.fillRect(0, 0, cw, ch);

  const img = cropState.img;
  const baseScale = Math.max(cw / img.width, ch / img.height);
  const scale = baseScale * cropState.zoom;
  const dw = img.width * scale;
  const dh = img.height * scale;
  const maxOx = Math.max(0, (dw - cw) / 2);
  const maxOy = Math.max(0, (dh - ch) / 2);
  cropState.offsetX = Math.max(-maxOx, Math.min(maxOx, cropState.offsetX));
  cropState.offsetY = Math.max(-maxOy, Math.min(maxOy, cropState.offsetY));

  const dx = (cw - dw) / 2 + cropState.offsetX;
  const dy = (ch - dh) / 2 + cropState.offsetY;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function loadCropperSource(src) {
  if (!src || !prodCropperBox) {
    cropState.img = null;
    prodCropperBox?.classList.add('hidden');
    return;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    cropState.img = img;
    cropState.zoom = 1;
    cropState.offsetX = 0;
    cropState.offsetY = 0;
    if (prodCropZoom) prodCropZoom.value = '1';
    prodCropperBox.classList.remove('hidden');
    drawProductCrop();
  };
  img.onerror = () => {
    cropState.img = null;
    prodCropperBox.classList.add('hidden');
  };
  img.src = src;
}

prodCropZoom?.addEventListener('input', () => {
  cropState.zoom = Number(prodCropZoom.value) || 1;
  drawProductCrop();
});

prodCropCanvas?.addEventListener('pointerdown', (e) => {
  if (!cropState.img) return;
  cropState.dragging = true;
  cropState.lastX = e.clientX;
  cropState.lastY = e.clientY;
  prodCropCanvas.setPointerCapture(e.pointerId);
});

prodCropCanvas?.addEventListener('pointermove', (e) => {
  if (!cropState.dragging) return;
  cropState.offsetX += e.clientX - cropState.lastX;
  cropState.offsetY += e.clientY - cropState.lastY;
  cropState.lastX = e.clientX;
  cropState.lastY = e.clientY;
  drawProductCrop();
});

prodCropCanvas?.addEventListener('pointerup', () => {
  cropState.dragging = false;
});

function openProductModal(product = null) {
  adminCatalogState.editingProductId = product ? product.id : null;
  adminCatalogState.uploadedImageData = '';
  cropState.img = null;
  prodCropperBox?.classList.add('hidden');
  productForm.reset();
  productDialogTitle.textContent = product ? 'Edit Product' : 'Add Product';
  populateCategorySelect(product?.categoryId || '');
  if (product) {
    prodTitleInput.value = product.title || '';
    prodPriceInput.value = String(product.price ?? '');
    prodOrigPriceInput.value = product.originalPrice != null ? String(product.originalPrice) : '';
    prodStockInput.value = String(product.stock ?? 0);
    prodImageUrlInput.value = product.imageUrl && !product.imageUrl.startsWith('data:') ? product.imageUrl : '';
    if (product.imageUrl?.startsWith('data:')) {
      adminCatalogState.uploadedImageData = product.imageUrl;
      loadCropperSource(product.imageUrl);
    }
    prodDescInput.value = product.description || '';
  }
  productDialog.showModal();
}

openProductDialogBtn?.addEventListener('click', () => openProductModal(null));
cancelProductBtn?.addEventListener('click', () => productDialog.close());

prodImageFileInput?.addEventListener('change', () => {
  const file = prodImageFileInput.files?.[0];
  if (!file) return;
  if (file.size > 4_000_000) {
    showToast('Image too large (max 4 MB).');
    prodImageFileInput.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = String(reader.result || '');
    adminCatalogState.uploadedImageData = dataUrl;
    loadCropperSource(dataUrl);
  };
  reader.readAsDataURL(file);
});

addCategoryForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = newCategoryInput.value.trim();
  if (!name) return;
  try {
    const res = await api('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
    newCategoryInput.value = '';
    if (res.catalog) {
      adminCatalogState.categories = res.catalog.categories;
      adminCatalogState.products = res.catalog.products;
      renderAdminCatalog();
    }
    showToast(`Added category ${name}`);
  } catch (err) {
    showToast(err.message);
  }
});

productForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!productForm.checkValidity()) {
    productForm.reportValidity();
    return;
  }
  let croppedImage = adminCatalogState.uploadedImageData || prodImageUrlInput.value.trim();
  if (cropState.img && prodCropCanvas) {
    try {
      croppedImage = prodCropCanvas.toDataURL('image/jpeg', 0.88);
    } catch {
      // fall back to uncropped URL if tainted
    }
  }
  const payload = {
    title: prodTitleInput.value.trim(),
    categoryId: prodCategoryInput.value || null,
    price: Number(prodPriceInput.value),
    originalPrice: prodOrigPriceInput.value !== '' ? Number(prodOrigPriceInput.value) : null,
    stock: Number(prodStockInput.value) || 0,
    imageUrl: croppedImage,
    description: prodDescInput.value.trim(),
  };
  try {
    const isEdit = Boolean(adminCatalogState.editingProductId);
    const url = isEdit
      ? `/api/admin/products/${encodeURIComponent(adminCatalogState.editingProductId)}`
      : '/api/admin/products';
    const res = await api(url, { method: isEdit ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
    if (res.catalog) {
      adminCatalogState.categories = res.catalog.categories;
      adminCatalogState.products = res.catalog.products;
      renderAdminCatalog();
    }
    productDialog.close();
    showToast(isEdit ? 'Updated product.' : 'Published product.');
  } catch (err) {
    showToast(err.message);
  }
});
