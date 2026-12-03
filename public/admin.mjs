import {
  createIcon,
  formatClock,
  formatEndDateTime,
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
const groupsPanel = document.getElementById('groups-panel');
const windowsPanel = document.getElementById('windows-panel');
const tabSplit = document.getElementById('tab-split');
const tabGroups = document.getElementById('tab-groups');
const tabWindows = document.getElementById('tab-windows');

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
  activeView: localStorage.getItem('clover_admin_view') || 'split',
};

// Clear any legacy token previously stored in sessionStorage
sessionStorage.removeItem('pilothub_admin_token');

function setAdminView(view) {
  state.activeView = ['split', 'groups', 'windows'].includes(view) ? view : 'split';
  localStorage.setItem('clover_admin_view', state.activeView);
  workspaceGrid.dataset.view = state.activeView;
  tabSplit.setAttribute('aria-selected', String(state.activeView === 'split'));
  tabGroups.setAttribute('aria-selected', String(state.activeView === 'groups'));
  tabWindows.setAttribute('aria-selected', String(state.activeView === 'windows'));
  groupsPanel.classList.toggle('hidden', state.activeView === 'windows');
  windowsPanel.classList.toggle('hidden', state.activeView === 'groups');
}

setAdminView(state.activeView);
tabSplit.addEventListener('click', () => setAdminView('split'));
tabGroups.addEventListener('click', () => setAdminView('groups'));
tabWindows.addEventListener('click', () => setAdminView('windows'));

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
    strong.textContent = inst.accountUsername ? `${inst.label} (${inst.accountUsername})` : inst.label;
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
    groups.map((g) => [g.id, g.clientName, g.code, g.status, g.privacyMode, g.viewersOnline, g.liveViewers]),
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

    nameRow.append(h3, statusBadge, viewerBadge);
    left.append(nameRow);

    const codeRow = document.createElement('div');
    codeRow.className = 'row-actions';
    const codeChip = document.createElement('span');
    codeChip.className = 'code-chip';
    codeChip.textContent = g.code;

    const copyCodeBtn = document.createElement('button');
    copyCodeBtn.type = 'button';
    copyCodeBtn.className = 'btn btn-sm';
    copyCodeBtn.append(createIcon('copy'), document.createTextNode('Copy Code'));
    copyCodeBtn.addEventListener('click', async () => {
      await navigator.clipboard.writeText(g.code);
      showToast(`Copied code ${g.code}`);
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

    secondaryGroup.append(privacyBtn, moreBtn);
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
    authServerError.textContent = 'Cannot reach Clover Hub Pilot server.';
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
  state.pollTimer = null;
  if (state.eventSource) state.eventSource.close();
  state.eventSource = null;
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
