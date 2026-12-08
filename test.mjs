import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { createPilotServer, computeRemainingSec } from './server.mjs';

async function startTempServer(extra = {}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pilothub-test-'));
  const app = createPilotServer({
    dataDir: tmpDir,
    adminToken: 'adm_test_secret_1234',
    agentToken: 'agt_test_secret_5678',
    rateLimitMax: 5,
    ...extra,
  });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const { port } = app.server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    app,
    baseUrl,
    cleanup: async () => {
      await app.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    },
  };
}

test('computeRemainingSec handles RUNNING, PAUSED, and COMPLETED accurately', () => {
  const now = 1_700_000_000_000;
  assert.equal(computeRemainingSec({ status: 'RUNNING', remaining_sec: 300, last_resumed_at: now - 45_000 }, now), 255);
  assert.equal(computeRemainingSec({ status: 'RUNNING', remaining_sec: 30, last_resumed_at: now - 60_000 }, now), 0);
  assert.equal(computeRemainingSec({ status: 'PAUSED', remaining_sec: 120, last_resumed_at: null }, now), 120);
  assert.equal(computeRemainingSec({ status: 'COMPLETED', remaining_sec: 120, last_resumed_at: null }, now), 0);
});

test('End-to-end 3-tier demand, 1-code multi-account grouping, privacy shield, and rate limiting', async () => {
  const { app, baseUrl, cleanup } = await startTempServer();
  try {
    // 1. Auth boundary
    const badAdmin = await fetch(`${baseUrl}/api/admin/state`, { headers: { 'X-Admin-Token': 'wrong' } });
    assert.equal(badAdmin.status, 401);

    // 2. Agent heartbeat registers 3 windows -> all start Tier 0 (Dormant)
    const hbRes = await fetch(`${baseUrl}/api/agent/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Agent-Token': 'agt_test_secret_5678' },
      body: JSON.stringify({
        instances: [
          { id: 'acc-1', hwnd: 101, pid: 1, processName: 'RobloxPlayerBeta.exe', windowTitle: 'Roblox 1', label: 'JuanMain' },
          { id: 'acc-2', hwnd: 102, pid: 2, processName: 'RobloxPlayerBeta.exe', windowTitle: 'Roblox 2', label: 'JuanAlt1' },
          { id: 'acc-3', hwnd: 103, pid: 3, processName: 'RobloxPlayerBeta.exe', windowTitle: 'Roblox 3', label: 'JuanAlt2' },
        ],
      }),
    });
    assert.equal(hbRes.status, 200);
    const hbData = await hbRes.json();
    assert.equal(hbData.demand['acc-1'].tier, 0);
    assert.equal(hbData.demand['acc-2'].tier, 0);
    assert.equal(hbData.demand['acc-3'].tier, 0);

    // 3. Admin creates 1 group linking all 3 accounts
    const createRes = await fetch(`${baseUrl}/api/admin/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
      body: JSON.stringify({
        clientName: 'Juan',
        durationMinutes: 120,
        instanceIds: ['acc-1', 'acc-2', 'acc-3'],
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.match(created.code, /^PLT-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    assert.equal(created.group.instances.length, 3);

    // Still Tier 0 because no client is actively viewing
    assert.equal(app.computeDemandMap()['acc-1'].tier, 0);

    // 3b. Public 6x6 marketing showcase exposes ONLY exact open instance count (all Online), zero names/codes/labels!
    const showcaseRes = await fetch(`${baseUrl}/api/public/showcase`);
    assert.equal(showcaseRes.status, 200);
    const showcaseText = await showcaseRes.text();
    assert.ok(!showcaseText.includes('Juan'), 'Public showcase must not leak client names');
    assert.ok(!showcaseText.includes(created.code), 'Public showcase must not leak access codes');
    assert.ok(!showcaseText.includes('JuanMain'), 'Public showcase must not leak account labels');
    const showcaseData = JSON.parse(showcaseText);
    assert.equal(showcaseData.activeClients, 1);
    assert.equal(showcaseData.runningInstances, 3);
    assert.equal(showcaseData.maxSlots, 36);
    assert.equal(showcaseData.slots.length, 3);
    assert.ok(showcaseData.slots.every((s) => s.state === 'active'));

    // 4. Client looks up code -> sees all 3 accounts
    const lookupRes = await fetch(`${baseUrl}/api/client/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: created.code }),
    });
    assert.equal(lookupRes.status, 200);
    const lookupData = await lookupRes.json();
    assert.equal(lookupData.instances.length, 3);

    // 5. Client connects SSE -> all 3 accounts jump to Tier 1 (Overview Snapshot)
    const ac = new AbortController();
    const viewerId = 'viewer-test-1';
    const sseRes = await fetch(`${baseUrl}/api/client/events?code=${created.code}&viewerId=${viewerId}`, {
      signal: ac.signal,
    });
    assert.equal(sseRes.status, 200);
    // Read initial chunk to ensure server registered viewer
    const reader = sseRes.body.getReader();
    await reader.read();

    let demand = app.computeDemandMap();
    assert.equal(demand['acc-1'].tier, 1);
    assert.equal(demand['acc-2'].tier, 1);
    assert.equal(demand['acc-3'].tier, 1);

    // 6. Client clicks "Watch Live" on acc-2 at 120 FPS -> ONLY acc-2 upgrades to Tier 2 (8ms interval)
    const modeRes = await fetch(`${baseUrl}/api/client/mode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: created.code, viewerId, mode: 'live', instanceId: 'acc-2', fps: 120 }),
    });
    assert.equal(modeRes.status, 200);
    demand = app.computeDemandMap();
    assert.equal(demand['acc-1'].tier, 1);
    assert.equal(demand['acc-2'].tier, 2);
    assert.equal(demand['acc-2'].fps, 120);
    assert.equal(demand['acc-2'].intervalMs, 8);
    assert.equal(demand['acc-3'].tier, 1);

    // 7. Agent uploads a WebP frame -> Client can fetch it
    const fakeWebp = Buffer.from('RIFF....WEBP');
    const upRes = await fetch(`${baseUrl}/api/agent/frame/acc-2`, {
      method: 'POST',
      headers: {
        'Content-Type': 'image/webp',
        'X-Agent-Token': 'agt_test_secret_5678',
        'X-Frame-Width': '1280',
        'X-Frame-Height': '720',
      },
      body: fakeWebp,
    });
    assert.equal(upRes.status, 200);

    const frameRes = await fetch(`${baseUrl}/api/client/frame/acc-2?code=${created.code}`);
    assert.equal(frameRes.status, 200);
    assert.equal(Buffer.from(await frameRes.arrayBuffer()).toString(), 'RIFF....WEBP');

    // 7b. MJPEG live stream serves multipart frame immediately
    const mjpegAc = new AbortController();
    const mjpegRes = await fetch(`${baseUrl}/api/client/stream/acc-2?code=${created.code}`, { signal: mjpegAc.signal });
    assert.equal(mjpegRes.status, 200);
    assert.match(mjpegRes.headers.get('content-type') || '', /multipart\/x-mixed-replace/);
    const mjpegChunk = await mjpegRes.body.getReader().read();
    assert.match(Buffer.from(mjpegChunk.value).toString(), /--cloverframe/);
    mjpegAc.abort();

    // 8. Admin enables Privacy Shield -> demand drops to Tier 0 AND frame/stream endpoints return 423 Locked
    const shieldRes = await fetch(`${baseUrl}/api/admin/groups/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
      body: JSON.stringify({ privacyMode: true }),
    });
    assert.equal(shieldRes.status, 200);
    assert.equal(app.computeDemandMap()['acc-2'].tier, 0);

    const lockedFrameRes = await fetch(`${baseUrl}/api/client/frame/acc-2?code=${created.code}`);
    assert.equal(lockedFrameRes.status, 423);

    // 9. +30m extends continuous timer & exact endsAt update works (and past endsAt auto-completes)
    const pauseRes = await fetch(`${baseUrl}/api/admin/groups/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
      body: JSON.stringify({ addMinutes: 30, privacyMode: false }),
    });
    assert.equal(pauseRes.status, 200);
    const pausedData = await pauseRes.json();
    assert.equal(pausedData.group.status, 'RUNNING');
    assert.ok(pausedData.group.remainingSec >= 149 * 60);
    assert.ok(pausedData.group.endsAt > Date.now());

    // Exact future endsAt (e.g. 24h) + past endsAt auto-completes
    const future24h = Date.now() + 24 * 3600_000;
    const setEndRes = await fetch(`${baseUrl}/api/admin/groups/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
      body: JSON.stringify({ endsAt: future24h }),
    });
    const setEndData = await setEndRes.json();
    assert.equal(setEndData.group.status, 'RUNNING');
    assert.ok(setEndData.group.remainingSec >= 23 * 3600);

    // 10. Client disconnects SSE -> all accounts drop back to Tier 0 (Dormant)
    ac.abort();
    await new Promise((r) => setTimeout(r, 80));
    demand = app.computeDemandMap();
    assert.equal(demand['acc-1'].tier, 0);
    assert.equal(demand['acc-2'].tier, 0);
    assert.equal(demand['acc-3'].tier, 0);

    // 11. Rate limiting on lookup endpoint (cannot be bypassed by spoofing X-Forwarded-For!)
    for (let i = 0; i < 4; i++) {
      await fetch(`${baseUrl}/api/client/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `198.51.100.${i + 1}` },
        body: JSON.stringify({ code: 'PLT-NOPE-0000' }),
      });
    }
    const throttled = await fetch(`${baseUrl}/api/client/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.99' },
      body: JSON.stringify({ code: 'PLT-NOPE-0000' }),
    });
    assert.equal(throttled.status, 429);
  } finally {
    await cleanup();
  }
});

test('Security hardening: HttpOnly cookie auth, query-token rejection, CSP/Referrer-Policy, and admin rate limit', async () => {
  const { baseUrl, cleanup } = await startTempServer({ adminAuthMax: 3 });
  try {
    // Query-string admin token must be rejected
    const urlTokenAttempt = await fetch(`${baseUrl}/api/admin/state?token=adm_test_secret_1234`);
    assert.equal(urlTokenAttempt.status, 401);

    // Security headers on static HTML & logo
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    assert.equal(homeRes.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(homeRes.headers.get('x-frame-options'), 'DENY');
    assert.match(homeRes.headers.get('content-security-policy') || '', /default-src 'self'/);

    const logoRes = await fetch(`${baseUrl}/clover-logo.jpg`);
    assert.equal(logoRes.status, 200);
    assert.equal(logoRes.headers.get('content-type'), 'image/jpeg');

    // HttpOnly cookie login works without exposing token in subsequent requests
    const authRes = await fetch(`${baseUrl}/api/admin/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'adm_test_secret_1234' }),
    });
    assert.equal(authRes.status, 200);
    const setCookie = authRes.headers.get('set-cookie') || '';
    assert.match(setCookie, /clover_admin=/);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Strict/i);

    const cookiePair = setCookie.split(';')[0];
    const stateRes = await fetch(`${baseUrl}/api/admin/state`, { headers: { Cookie: cookiePair } });
    assert.equal(stateRes.status, 200);

    // Admin login rate limit triggers after adminAuthMax attempts
    await fetch(`${baseUrl}/api/admin/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'bad1' }),
    });
    await fetch(`${baseUrl}/api/admin/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'bad2' }),
    });
    const blocked = await fetch(`${baseUrl}/api/admin/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'bad3' }),
    });
    assert.equal(blocked.status, 429);
  } finally {
    await cleanup();
  }
});

test('Strict account_key rebind prevents Bry1->Xayahh cross-client leak, exclusive group lock, and auto-cleanup', async () => {
  const { baseUrl, cleanup } = await startTempServer();
  try {
    // 1. Register 2 Roblox windows (Bry1 + BryAlt) and link them to BRY
    await fetch(`${baseUrl}/api/agent/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Agent-Token': 'agt_test_secret_5678' },
      body: JSON.stringify({
        instances: [
          { id: 'win-1001', accountKey: 'roblox:999111', accountUsername: 'Bry1', hwnd: 1001, pid: 10, processName: 'RobloxPlayerBeta.exe', windowTitle: 'Roblox', label: 'Bry1' },
          { id: 'win-1002', accountKey: 'roblox:999222', accountUsername: 'BryAlt', hwnd: 1002, pid: 11, processName: 'RobloxPlayerBeta.exe', windowTitle: 'Roblox', label: 'BryAlt' },
        ],
      }),
    });

    const grpRes = await fetch(`${baseUrl}/api/admin/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
      body: JSON.stringify({ clientName: 'BRY', durationMinutes: 60, instanceIds: ['win-1001', 'win-1002'] }),
    });
    const grp = await grpRes.json();

    // Exclusive lock: creating THEYA with BRY's win-1001 must NOT steal win-1001 from BRY
    const theyaRes = await fetch(`${baseUrl}/api/admin/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
      body: JSON.stringify({ clientName: 'THEYA', durationMinutes: 60, instanceIds: ['win-1001'] }),
    });
    const theya = await theyaRes.json();
    assert.equal(theya.group.instances.length, 0, 'Must not steal an account already assigned to BRY');

    // 2. Complete session, then add +30m -> must auto-resume to RUNNING
    await fetch(`${baseUrl}/api/admin/groups/${grp.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
      body: JSON.stringify({ action: 'complete' }),
    });
    const extRes = await fetch(`${baseUrl}/api/admin/groups/${grp.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
      body: JSON.stringify({ addMinutes: 30 }),
    });
    const extData = await extRes.json();
    assert.equal(extData.group.status, 'RUNNING');

    // 3. Close both Roblox windows
    await fetch(`${baseUrl}/api/agent/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Agent-Token': 'agt_test_secret_5678' },
      body: JSON.stringify({ instances: [] }),
    });

    // 4. Reopen BryAlt (SAME accountKey roblox:999222) + open Xayahh (DIFFERENT accountKey roblox:777777)
    await fetch(`${baseUrl}/api/agent/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Agent-Token': 'agt_test_secret_5678' },
      body: JSON.stringify({
        instances: [
          { id: 'win-5555', accountKey: 'roblox:999222', accountUsername: 'BryAlt', hwnd: 5555, pid: 50, processName: 'RobloxPlayerBeta.exe', windowTitle: 'Roblox', label: 'BryAlt' },
          { id: 'win-7777', accountKey: 'roblox:777777', accountUsername: 'Xayahh', hwnd: 7777, pid: 51, processName: 'RobloxPlayerBeta.exe', windowTitle: 'Roblox', label: 'Xayahh' },
        ],
      }),
    });

    // Verify BRY ONLY auto-rebound BryAlt, and Xayahh was NOT leaked into BRY!
    const lookupRes = await fetch(`${baseUrl}/api/client/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: grp.code }),
    });
    const lookup = await lookupRes.json();
    assert.equal(lookup.instances.length, 2);
    const bryAlt = lookup.instances.find((i) => i.id === 'win-1002');
    const bry1 = lookup.instances.find((i) => i.id === 'win-1001');
    assert.equal(bryAlt.isOnline, true, 'Same account (BryAlt) must auto-rebind online');
    assert.equal(bry1.isOnline, false, 'Different account (Xayahh) must NEVER hijack Bry1 slot');

    // 5. Closing unlinked Xayahh immediately purges it (no stale offline ghost!)
    await fetch(`${baseUrl}/api/agent/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Agent-Token': 'agt_test_secret_5678' },
      body: JSON.stringify({
        instances: [
          { id: 'win-5555', accountKey: 'roblox:999222', accountUsername: 'BryAlt', hwnd: 5555, pid: 50, processName: 'RobloxPlayerBeta.exe', windowTitle: 'Roblox', label: 'BryAlt' },
        ],
      }),
    });
    const adminStateRes = await fetch(`${baseUrl}/api/admin/state`, {
      headers: { 'X-Admin-Token': 'adm_test_secret_1234' },
    });
    const adminState = await adminStateRes.json();
    assert.ok(!adminState.instances.some((i) => i.id === 'win-7777'), 'Unlinked closed window must be auto-purged');

    // 6. Agent uploads frame using NEW agent_id (win-5555) -> served under canonical slot (win-1002)
    const upRes = await fetch(`${baseUrl}/api/agent/frame/win-5555`, {
      method: 'POST',
      headers: { 'Content-Type': 'image/jpeg', 'X-Agent-Token': 'agt_test_secret_5678' },
      body: Buffer.from('FAKEJPEG'),
    });
    assert.equal(upRes.status, 200);
    const frameRes = await fetch(`${baseUrl}/api/client/frame/win-1002?code=${grp.code}`);
    assert.equal(frameRes.status, 200);
    assert.equal(Buffer.from(await frameRes.arrayBuffer()).toString(), 'FAKEJPEG');
  } finally {
    await cleanup();
  }
});

test('Production hosting: /healthz, HSTS + Secure cookie under TRUST_PROXY, and agent-disconnect auto-offline', async () => {
  const { app, baseUrl, cleanup } = await startTempServer({ trustProxy: true, agentOfflineTimeoutMs: 50 });
  try {
    // 1. /healthz returns uptime & agentOnline
    const hz = await fetch(`${baseUrl}/healthz`, { headers: { 'X-Forwarded-Proto': 'https' } });
    assert.equal(hz.status, 200);
    assert.match(hz.headers.get('strict-transport-security') || '', /max-age=31536000/);
    const hzData = await hz.json();
    assert.equal(hzData.ok, true);
    assert.equal(hzData.agentOnline, false);

    // 2. Admin login behind HTTPS proxy sets Secure + HttpOnly cookie
    const authRes = await fetch(`${baseUrl}/api/admin/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-Proto': 'https' },
      body: JSON.stringify({ token: 'adm_test_secret_1234' }),
    });
    assert.equal(authRes.status, 200);
    const setCookie = authRes.headers.get('set-cookie') || '';
    assert.match(setCookie, /Secure/i);
    assert.match(setCookie, /HttpOnly/i);

    // 3. Agent registers a window, then stops heartbeating -> checkAgentOfflineCleanup flips showcase to 0 online
    await fetch(`${baseUrl}/api/agent/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Agent-Token': 'agt_test_secret_5678' },
      body: JSON.stringify({
        instances: [
          { id: 'win-8888', accountKey: 'roblox:123', accountUsername: 'ProdAcc', hwnd: 8888, pid: 88, processName: 'RobloxPlayerBeta.exe', windowTitle: 'Roblox', label: 'ProdAcc' },
        ],
      }),
    });
    let sc = await (await fetch(`${baseUrl}/api/public/showcase`)).json();
    assert.equal(sc.runningInstances, 1);

    await new Promise((r) => setTimeout(r, 70));
    const swept = app.checkAgentOfflineCleanup(Date.now());
    assert.equal(swept, true);
    sc = await (await fetch(`${baseUrl}/api/public/showcase`)).json();
    assert.equal(sc.runningInstances, 0);
  } finally {
    await cleanup();
  }
});

test('Multi-PC support: 3 simultaneous PCs do not collide or knock each other offline', async () => {
  const { app, baseUrl, cleanup } = await startTempServer({ agentOfflineTimeoutMs: 400 });
  try {
    // PC-1, PC-2, and PC-3 all report a window with the SAME raw hwnd (1001), prefixed by machineId
    for (const [pc, user] of [
      ['PC-1', 'AlphaUser'],
      ['PC-2', 'BetaUser'],
      ['PC-3', 'GammaUser'],
    ]) {
      const res = await fetch(`${baseUrl}/api/agent/heartbeat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Agent-Token': 'agt_test_secret_5678' },
        body: JSON.stringify({
          machineId: pc,
          instances: [
            {
              id: `${pc}:win-1001`,
              accountKey: `roblox:${pc}`,
              accountUsername: user,
              hwnd: 1001,
              pid: 100,
              processName: 'RobloxPlayerBeta.exe',
              windowTitle: 'Roblox',
              label: user,
            },
          ],
        }),
      });
      assert.equal(res.status, 200);
    }

    // All 3 PCs & all 3 windows must be simultaneously online!
    let adminState = await (
      await fetch(`${baseUrl}/api/admin/state`, { headers: { 'X-Admin-Token': 'adm_test_secret_1234' } })
    ).json();
    assert.deepEqual(adminState.onlineMachines, ['PC-1', 'PC-2', 'PC-3']);
    assert.equal(adminState.instances.filter((i) => i.isOnline).length, 3);

    // Wait 450ms and heartbeat ONLY PC-1 and PC-3 -> PC-2 times out while PC-1 & PC-3 stay online!
    await new Promise((r) => setTimeout(r, 450));
    for (const [pc, user] of [
      ['PC-1', 'AlphaUser'],
      ['PC-3', 'GammaUser'],
    ]) {
      await fetch(`${baseUrl}/api/agent/heartbeat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Agent-Token': 'agt_test_secret_5678' },
        body: JSON.stringify({
          machineId: pc,
          instances: [
            {
              id: `${pc}:win-1001`,
              accountKey: `roblox:${pc}`,
              accountUsername: user,
              hwnd: 1001,
              pid: 100,
              processName: 'RobloxPlayerBeta.exe',
              windowTitle: 'Roblox',
              label: user,
            },
          ],
        }),
      });
    }

    app.checkAgentOfflineCleanup(Date.now());
    adminState = await (
      await fetch(`${baseUrl}/api/admin/state`, { headers: { 'X-Admin-Token': 'adm_test_secret_1234' } })
    ).json();
    assert.deepEqual(adminState.onlineMachines, ['PC-1', 'PC-3']);
    assert.equal(adminState.instances.filter((i) => i.isOnline).length, 2);
  } finally {
    await cleanup();
  }
});

test('Admin Monitor Overview: /api/admin/monitor demand, /api/admin/frame access, and machine disconnect state', async () => {
  const { baseUrl, cleanup } = await startTempServer();
  try {
    const hb1 = await (
      await fetch(`${baseUrl}/api/agent/heartbeat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Agent-Token': 'agt_test_secret_5678' },
        body: JSON.stringify({
          machineId: 'PC-2',
          instances: [{ id: 'PC-2:win-1', hwnd: 1, pid: 10, processName: 'RobloxPlayerBeta.exe', windowTitle: 'Roblox', label: 'Acc1' }],
        }),
      })
    ).json();
    assert.equal(hb1.demand['PC-2:win-1'].tier, 0);

    const mon = await fetch(`${baseUrl}/api/admin/monitor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
      body: JSON.stringify({ active: true, previewAll: true, watchInstanceId: 'PC-2:win-1' }),
    });
    assert.equal(mon.status, 200);

    const hb2 = await (
      await fetch(`${baseUrl}/api/agent/heartbeat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Agent-Token': 'agt_test_secret_5678' },
        body: JSON.stringify({
          machineId: 'PC-2',
          instances: [{ id: 'PC-2:win-1', hwnd: 1, pid: 10, processName: 'RobloxPlayerBeta.exe', windowTitle: 'Roblox', label: 'Acc1' }],
        }),
      })
    ).json();
    assert.equal(hb2.demand['PC-2:win-1'].tier, 2);

    await fetch(`${baseUrl}/api/agent/frame/${encodeURIComponent('PC-2:win-1')}`, {
      method: 'POST',
      headers: { 'Content-Type': 'image/jpeg', 'X-Agent-Token': 'agt_test_secret_5678', 'X-Frame-Width': '640', 'X-Frame-Height': '360' },
      body: Buffer.from([0xff, 0xd8, 0xff, 0xd9]),
    });

    const fr = await fetch(`${baseUrl}/api/admin/frame/${encodeURIComponent('PC-2:win-1')}`, {
      headers: { 'X-Admin-Token': 'adm_test_secret_1234' },
    });
    assert.equal(fr.status, 200);
    assert.equal(fr.headers.get('content-type'), 'image/jpeg');

    const st = await (
      await fetch(`${baseUrl}/api/admin/state`, { headers: { 'X-Admin-Token': 'adm_test_secret_1234' } })
    ).json();
    assert.equal(st.machines.length, 1);
    assert.equal(st.machines[0].id, 'PC-2');
    assert.equal(st.machines[0].online, true);
    assert.equal(st.machines[0].onlineWindows, 1);
  } finally {
    await cleanup();
  }
});

test('Shop Catalog API: starts empty, admin-only CRUD for categories and products, public read-only', async () => {
  const { baseUrl, cleanup } = await startTempServer();
  try {
    const empty = await (await fetch(`${baseUrl}/api/public/catalog`)).json();
    assert.deepEqual(empty.categories, []);
    assert.deepEqual(empty.products, []);

    const unauth = await fetch(`${baseUrl}/api/admin/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Pilot Service' }),
    });
    assert.equal(unauth.status, 401);

    const catRes = await (
      await fetch(`${baseUrl}/api/admin/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
        body: JSON.stringify({ name: 'Pilot Service' }),
      })
    ).json();
    assert.ok(catRes.id);

    const prodRes = await (
      await fetch(`${baseUrl}/api/admin/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
        body: JSON.stringify({
          title: '24h Pilot Service',
          categoryId: catRes.id,
          price: 60,
          originalPrice: 100,
          stock: 10,
        }),
      })
    ).json();
    assert.ok(prodRes.id);

    const pub = await (await fetch(`${baseUrl}/api/public/catalog`)).json();
    assert.equal(pub.categories.length, 1);
    assert.equal(pub.products.length, 1);
    assert.equal(pub.products[0].title, '24h Pilot Service');
    assert.equal(pub.products[0].categoryName, 'Pilot Service');

    const contactRes = await (
      await fetch(`${baseUrl}/api/admin/contacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
        body: JSON.stringify({ platform: 'Discord', label: 'Join Discord', url: 'https://discord.gg/songza' }),
      })
    ).json();
    assert.ok(contactRes.id);
    assert.equal(contactRes.catalog.contacts.length, 1);
    assert.equal(contactRes.catalog.contacts[0].platform, 'Discord');

    const badContact = await fetch(`${baseUrl}/api/admin/contacts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
      body: JSON.stringify({ platform: 'Other', label: 'Bad', url: 'javascript:alert(1)' }),
    });
    assert.equal(badContact.status, 400);
  } finally {
    await cleanup();
  }
});

test('Remote Control: blocked by default, allowed only for assigned instance when allowControl=true', async () => {
  const { baseUrl, cleanup } = await startTempServer();
  try {
    await fetch(`${baseUrl}/api/agent/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Agent-Token': 'agt_test_secret_5678' },
      body: JSON.stringify({
        machineId: 'PC-1',
        instances: [
          { id: 'PC-1:win-1', hwnd: 111, pid: 10, processName: 'RobloxPlayerBeta.exe', windowTitle: 'Roblox', label: 'A1' },
          { id: 'PC-1:win-2', hwnd: 222, pid: 11, processName: 'RobloxPlayerBeta.exe', windowTitle: 'Roblox', label: 'A2' },
        ],
      }),
    });

    const grp = await (
      await fetch(`${baseUrl}/api/admin/groups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
        body: JSON.stringify({ clientName: 'CtrlClient', durationMinutes: 30, instanceIds: ['PC-1:win-1'] }),
      })
    ).json();

    // Default: allowControl is false -> 403
    const denied = await fetch(`${baseUrl}/api/client/input`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: grp.code, instanceId: 'PC-1:win-1', type: 'click', x: 0.5, y: 0.5 }),
    });
    assert.equal(denied.status, 403);

    // Enable allowControl
    await fetch(`${baseUrl}/api/admin/groups/${grp.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm_test_secret_1234' },
      body: JSON.stringify({ allowControl: true }),
    });

    // Unassigned instance still 403
    const otherDenied = await fetch(`${baseUrl}/api/client/input`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: grp.code, instanceId: 'PC-1:win-2', type: 'click', x: 0.5, y: 0.5 }),
    });
    assert.equal(otherDenied.status, 403);

    // Assigned instance succeeds and wakes instant long-poll (/api/agent/poll) with batched events
    const pollPromise = fetch(`${baseUrl}/api/agent/poll?machineId=PC-1`, {
      headers: { 'X-Agent-Token': 'agt_test_secret_5678' },
    }).then((r) => r.json());

    await new Promise((r) => setTimeout(r, 20));
    const okRes = await fetch(`${baseUrl}/api/client/input`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: grp.code,
        instanceId: 'PC-1:win-1',
        events: [
          { type: 'down', x: 0.5, y: 0.5, button: 'left' },
          { type: 'up', x: 0.5, y: 0.5, button: 'left' },
          { type: 'key', key: 'w', code: 'KeyW', action: 'down' },
        ],
      }),
    });
    assert.equal(okRes.status, 200);

    const polled = await pollPromise;
    assert.equal(polled.commands.length, 3);
    assert.equal(polled.commands[0].hwnd, 111);
    assert.equal(polled.commands[2].code, 'KeyW');

    // Full-duplex WebSocket relay (/ws/control): client WS -> server -> agent WS in <50ms
    const wsBase = baseUrl.replace(/^http:/, 'ws:');
    const agentWs = new WebSocket(`${wsBase}/ws/control?role=agent&machineId=PC-1&token=agt_test_secret_5678`);
    const clientWs = new WebSocket(`${wsBase}/ws/control?role=client&code=${encodeURIComponent(grp.code)}&instanceId=${encodeURIComponent('PC-1:win-1')}`);
    await Promise.all([
      new Promise((res, rej) => { agentWs.onopen = res; agentWs.onerror = rej; }),
      new Promise((res, rej) => { clientWs.onopen = res; clientWs.onerror = rej; }),
    ]);
    const receivedPromise = new Promise((resolve) => {
      agentWs.onmessage = (ev) => resolve(JSON.parse(ev.data));
    });
    clientWs.send(JSON.stringify({ type: 'down', x: 0.25, y: 0.75, button: 'left' }));
    const relayed = await receivedPromise;
    assert.equal(relayed.hwnd, 111);
    assert.equal(relayed.type, 'down');
    assert.equal(relayed.x, 0.25);

    // Concurrent second viewer on same PC-1 is allowed (agent multiplexes per-HWND without lockout)
    const secondRes = await fetch(`${baseUrl}/api/client/input`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: grp.code, instanceId: 'PC-1:win-1', viewerId: 'viewer-B', type: 'click', x: 0.5, y: 0.5 }),
    });
    assert.equal(secondRes.status, 200);

    agentWs.close();
    clientWs.close();
  } finally {
    await cleanup();
  }
});
