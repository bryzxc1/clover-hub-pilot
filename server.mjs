import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');

export function generateAccessCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return `PLT-${out.slice(0, 4)}-${out.slice(4, 8)}`;
}

export function computeRemainingSec(group, nowMs = Date.now()) {
  if (!group) return 0;
  if (group.status === 'COMPLETED') return 0;
  if (group.ends_at) {
    return Math.max(0, Math.floor((Number(group.ends_at) - nowMs) / 1000));
  }
  if (group.status === 'PAUSED') return Math.max(0, Math.floor(group.remaining_sec));
  if (group.status === 'RUNNING' && group.last_resumed_at) {
    const elapsed = Math.max(0, Math.floor((nowMs - group.last_resumed_at) / 1000));
    return Math.max(0, Math.floor(group.remaining_sec) - elapsed);
  }
  return Math.max(0, Math.floor(group.remaining_sec));
}

export function effectiveStatus(group, nowMs = Date.now()) {
  if (!group) return 'COMPLETED';
  if (group.status === 'RUNNING' && computeRemainingSec(group, nowMs) <= 0) {
    return 'COMPLETED';
  }
  return group.status;
}

function loadOrCreateSecrets(dataDir) {
  // In hosted production, prefer explicit env vars and never write them to disk
  if (process.env.ADMIN_TOKEN && process.env.AGENT_TOKEN) {
    return {
      adminToken: process.env.ADMIN_TOKEN.trim(),
      agentToken: process.env.AGENT_TOKEN.trim(),
    };
  }
  fs.mkdirSync(dataDir, { recursive: true });
  const envPath = path.join(dataDir, 'local-secrets.json');
  let saved = {};
  if (fs.existsSync(envPath)) {
    try {
      saved = JSON.parse(fs.readFileSync(envPath, 'utf8'));
    } catch {
      saved = {};
    }
  }
  const adminToken = (process.env.ADMIN_TOKEN || saved.adminToken || `adm_${crypto.randomBytes(16).toString('hex')}`).trim();
  const agentToken = (process.env.AGENT_TOKEN || saved.agentToken || `agt_${crypto.randomBytes(16).toString('hex')}`).trim();
  if (!saved.adminToken || !saved.agentToken) {
    fs.writeFileSync(envPath, JSON.stringify({ adminToken, agentToken }, null, 2), 'utf8');
  }
  return { adminToken, agentToken };
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''));
  const bufB = Buffer.from(String(b || ''));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data: blob: https:; style-src 'self'; script-src 'self'; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'self'",
};

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function createPilotServer(options = {}) {
  const dataDir = options.dataDir || DATA_DIR;
  fs.mkdirSync(dataDir, { recursive: true });
  const secrets = {
    adminToken: options.adminToken || loadOrCreateSecrets(dataDir).adminToken,
    agentToken: options.agentToken || loadOrCreateSecrets(dataDir).agentToken,
  };

  const dbPath = options.dbPath || path.join(dataDir, 'pilothub.db');
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS groups (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      client_name TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'RUNNING',
      duration_sec INTEGER NOT NULL,
      remaining_sec INTEGER NOT NULL,
      last_resumed_at INTEGER,
      ends_at INTEGER,
      privacy_mode INTEGER NOT NULL DEFAULT 0,
      allow_control INTEGER NOT NULL DEFAULT 0,
      control_expires_at INTEGER,
      control_request_at INTEGER,
      control_request_note TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS instances (
      id TEXT PRIMARY KEY,
      agent_id TEXT,
      machine_id TEXT NOT NULL DEFAULT 'PC-1',
      account_key TEXT,
      account_username TEXT,
      hwnd INTEGER,
      pid INTEGER,
      process_name TEXT NOT NULL,
      window_title TEXT NOT NULL,
      label TEXT NOT NULL,
      group_id TEXT REFERENCES groups(id) ON DELETE SET NULL,
      privacy_mode INTEGER NOT NULL DEFAULT 0,
      is_online INTEGER NOT NULL DEFAULT 1,
      last_seen_at INTEGER NOT NULL,
      last_frame_at INTEGER,
      frame_mime TEXT,
      frame_width INTEGER,
      frame_height INTEGER
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      price REAL NOT NULL,
      original_price REAL,
      stock INTEGER NOT NULL DEFAULT 0,
      image_url TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_links (
      id TEXT PRIMARY KEY,
      platform TEXT NOT NULL,
      label TEXT NOT NULL,
      url TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      side_note TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      sender TEXT NOT NULL,
      body TEXT NOT NULL,
      read_by_admin INTEGER NOT NULL DEFAULT 0,
      read_by_client INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_chat_group_created ON chat_messages(group_id, created_at);
  `);

  // Non-destructive migration for existing local SQLite databases
  for (const alter of [
    'ALTER TABLE groups ADD COLUMN ends_at INTEGER',
    'ALTER TABLE groups ADD COLUMN allow_control INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE groups ADD COLUMN control_expires_at INTEGER',
    'ALTER TABLE groups ADD COLUMN control_request_at INTEGER',
    "ALTER TABLE groups ADD COLUMN control_request_note TEXT NOT NULL DEFAULT ''",
    'ALTER TABLE instances ADD COLUMN agent_id TEXT',
    "ALTER TABLE instances ADD COLUMN machine_id TEXT NOT NULL DEFAULT 'PC-1'",
    'ALTER TABLE instances ADD COLUMN account_key TEXT',
    'ALTER TABLE instances ADD COLUMN account_username TEXT',
  ]) {
    try {
      db.exec(alter);
    } catch {
      // column already exists
    }
  }
  db.exec('UPDATE instances SET agent_id = id WHERE agent_id IS NULL');
  db.exec("UPDATE groups SET ends_at = last_resumed_at + (remaining_sec * 1000) WHERE ends_at IS NULL AND status = 'RUNNING' AND last_resumed_at IS NOT NULL");

  const INVALID_WINDOW_PATTERNS = [
    'windowsterminal.exe',
    'cmd.exe',
    'powershell.exe',
    'pwsh.exe',
    'roblox account manager',
    'evanovarram',
    'glasspanelform',
    'chrome.exe',
    'msedge.exe',
    'brave.exe',
    'firefox.exe',
    'code.exe',
  ];

  function purgeInvalidAndStaleInstances() {
    const all = db.prepare('SELECT id, process_name, window_title, group_id, is_online FROM instances').all();
    const delStmt = db.prepare('DELETE FROM instances WHERE id = ?');
    let removed = 0;
    for (const row of all) {
      const hay = `${row.process_name || ''} ${row.window_title || ''}`.toLowerCase();
      const isIgnored = INVALID_WINDOW_PATTERNS.some((p) => hay.includes(p));
      const isStaleUnlinked = !row.is_online && !row.group_id;
      if (isIgnored || isStaleUnlinked) {
        delStmt.run(row.id);
        frames.delete(row.id);
        removed += 1;
      }
    }
    return removed;
  }

  // Purge any leftover invalid/ignored windows (Command Prompt, RAM, GlassPanelForm, unlinked offline) on startup
  const startupFramesGuard = true;

  // In-memory state for transient high-frequency data (frames, viewer presence, SSE clients, rate limits)
  // ponytail: in-memory frame + presence maps keep SQLite zero-write for frames; ceiling is single-node server (~50 viewers). Upgrade to Redis + WebRTC SFU when scaling multi-node.
  const frames = new Map(); // canonicalInstanceId -> { buf: Buffer, mime: string, updatedAt: number, width: number, height: number }
  const mjpegStreams = new Map(); // canonicalInstanceId -> Set<{ res, groupId }>
  const frameRates = new Map(); // canonicalInstanceId -> number[] (timestamps in last 1000ms)
  const viewers = new Map(); // viewerId -> { id, code, groupId, tier: 1|2, fps: number, liveInstanceId: string|null, res, lastActiveAt }
  const adminStreams = new Set(); // Set<http.ServerResponse>
  const agentStreams = new Set(); // Set<http.ServerResponse>
  const publicStreams = new Set(); // Set<http.ServerResponse> for instant header counter & 6x6 showcase updates
  const rateLimits = new Map(); // key -> { count, resetAt }
  const agentHeartbeats = new Map(); // machineId -> lastHeartbeatAt (supports 3+ simultaneous Pilot PCs!)
  const machineLastSeen = new Map(); // machineId -> lastSeenAt (retained after disconnect for admin monitoring)
  const agentCommands = new Map(); // machineId -> Array<inputCmd>
  const agentPollWaiters = new Map(); // machineId -> Set<{ res, timer }>
  const agentWsSockets = new Map(); // machineId -> net.Socket (zero-latency full-duplex WS)
  const clientWsSockets = new Set(); // Set<net.Socket>
  const clientWsByGroup = new Map(); // groupId -> Set<net.Socket>
  const controlExpiryTimers = new Map(); // groupId -> Timeout
  let isClosed = false;

  function hasActiveControl(group, nowMs = Date.now()) {
    if (!group || !group.allow_control) return false;
    if (group.control_expires_at && nowMs >= Number(group.control_expires_at)) return false;
    return true;
  }

  function closeControlWsForGroup(groupId) {
    const set = clientWsByGroup.get(groupId);
    if (!set) return;
    for (const s of set) {
      try {
        s.destroy();
      } catch {}
    }
    clientWsByGroup.delete(groupId);
  }

  function clearControlExpiryTimer(groupId) {
    const t = controlExpiryTimers.get(groupId);
    if (t) {
      clearTimeout(t);
      controlExpiryTimers.delete(groupId);
    }
  }

  function revokeControlForGroup(groupId, reason = 'expired') {
    clearControlExpiryTimer(groupId);
    const existing = getGroupById(groupId);
    if (!existing) return;
    db.prepare('UPDATE groups SET allow_control = 0, control_expires_at = NULL WHERE id = ?').run(groupId);
    closeControlWsForGroup(groupId);
    if (reason === 'expired') {
      for (const v of viewers.values()) {
        if (v.groupId === groupId && v.res) {
          sendSse(v.res, 'control_expired', { groupId });
        }
      }
    }
    broadcastGroupUpdate(groupId);
  }

  function scheduleControlExpiry(groupId, expiresAt) {
    clearControlExpiryTimer(groupId);
    if (!expiresAt) return;
    const delay = Math.max(0, Number(expiresAt) - Date.now());
    const timer = setTimeout(() => {
      controlExpiryTimers.delete(groupId);
      revokeControlForGroup(groupId, 'expired');
    }, delay);
    timer.unref();
    controlExpiryTimers.set(groupId, timer);
  }

  function wsEncodeFrame(opcode, payloadBuf) {
    const payload = Buffer.isBuffer(payloadBuf) ? payloadBuf : Buffer.from(String(payloadBuf || ''), 'utf8');
    const len = payload.length;
    let header;
    if (len < 126) {
      header = Buffer.from([0x80 | opcode, len]);
    } else if (len < 65536) {
      header = Buffer.alloc(4);
      header[0] = 0x80 | opcode;
      header[1] = 126;
      header.writeUInt16BE(len, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x80 | opcode;
      header[1] = 127;
      header.writeBigUInt64BE(BigInt(len), 2);
    }
    return Buffer.concat([header, payload]);
  }

  function wsSendJson(socket, obj) {
    if (!socket || socket.destroyed || !socket.writable) return false;
    try {
      socket.write(wsEncodeFrame(0x1, Buffer.from(JSON.stringify(obj), 'utf8')));
      return true;
    } catch {
      return false;
    }
  }

  function attachWsParser(socket, onText, onClose) {
    let buf = Buffer.alloc(0);
    socket.on('data', (chunk) => {
      buf = buf.length ? Buffer.concat([buf, chunk]) : chunk;
      while (buf.length >= 2) {
        const b0 = buf[0];
        const b1 = buf[1];
        const opcode = b0 & 0x0f;
        const masked = (b1 & 0x80) !== 0;
        let payloadLen = b1 & 0x7f;
        let offset = 2;
        if (payloadLen === 126) {
          if (buf.length < 4) return;
          payloadLen = buf.readUInt16BE(2);
          offset = 4;
        } else if (payloadLen === 127) {
          if (buf.length < 10) return;
          payloadLen = Number(buf.readBigUInt64BE(2));
          offset = 10;
        }
        const maskLen = masked ? 4 : 0;
        if (payloadLen > 65536) {
          socket.destroy();
          return;
        }
        if (buf.length < offset + maskLen + payloadLen) return;
        let payload = buf.subarray(offset + maskLen, offset + maskLen + payloadLen);
        if (masked) {
          const mask = buf.subarray(offset, offset + 4);
          const unmasked = Buffer.allocUnsafe(payloadLen);
          for (let i = 0; i < payloadLen; i++) unmasked[i] = payload[i] ^ mask[i & 3];
          payload = unmasked;
        }
        buf = buf.subarray(offset + maskLen + payloadLen);

        if (opcode === 0x8) {
          try {
            socket.end(wsEncodeFrame(0x8, Buffer.alloc(0)));
          } catch {}
          socket.destroy();
          return;
        }
        if (opcode === 0x9) {
          try {
            socket.write(wsEncodeFrame(0xa, payload));
          } catch {}
          continue;
        }
        if (opcode === 0x1) {
          onText(payload.toString('utf8'));
        }
      }
    });
    socket.on('close', onClose);
    socket.on('error', () => {
      try {
        socket.destroy();
      } catch {}
    });
  }

  function dispatchInputCommand(machineId, cmd, deferPollFlush = false) {
    const ws = agentWsSockets.get(machineId);
    if (ws && wsSendJson(ws, cmd)) {
      return true;
    }
    let queue = agentCommands.get(machineId);
    if (!queue) {
      queue = [];
      agentCommands.set(machineId, queue);
    }
    queue.push(cmd);
    if (queue.length > 80) queue.shift();
    if (!deferPollFlush) flushAgentPoll(machineId);
    return false;
  }

  function flushAgentPoll(machineId) {
    const waiters = agentPollWaiters.get(machineId);
    if (!waiters || waiters.size === 0) return false;
    const cmds = agentCommands.get(machineId) || [];
    if (cmds.length === 0) return false;
    agentCommands.delete(machineId);
    for (const waiter of waiters) {
      clearTimeout(waiter.timer);
      if (!waiter.res.writableEnded) {
        sendJson(waiter.res, 200, { ok: true, commands: cmds });
      }
    }
    waiters.clear();
    agentPollWaiters.delete(machineId);
    return true;
  }
  const adminMonitor = { active: false, previewAll: false, watchInstanceId: null, updatedAt: 0 };

  if (startupFramesGuard) purgeInvalidAndStaleInstances();

  const LIVE_IDLE_TIMEOUT_MS = options.liveIdleTimeoutMs ?? 90_000;
  const AGENT_OFFLINE_TIMEOUT_MS = options.agentOfflineTimeoutMs ?? 25_000;
  const RATE_LIMIT_MAX = options.rateLimitMax ?? 25;
  const RATE_LIMIT_WINDOW_MS = options.rateLimitWindowMs ?? 60_000;
  const ADMIN_AUTH_MAX = options.adminAuthMax ?? 10;
  const ADMIN_AUTH_WINDOW_MS = options.adminAuthWindowMs ?? 300_000;
  const MAX_VIEWERS_PER_GROUP = options.maxViewersPerGroup ?? 10;
  const MAX_VIEWERS_GLOBAL = options.maxViewersGlobal ?? 120;
  const TRUST_PROXY = options.trustProxy ?? process.env.TRUST_PROXY === '1';
  const startedAtMs = Date.now();

  const adminCookieDigest = crypto.createHash('sha256').update(`clover-admin:${secrets.adminToken}`).digest('hex');

  function getClientIp(req) {
    if (TRUST_PROXY && req.headers['x-forwarded-for']) {
      return String(req.headers['x-forwarded-for']).split(',')[0].trim() || 'unknown';
    }
    return String(req.socket?.remoteAddress || 'unknown');
  }

  function checkRateLimit(bucket, ip, maxCount = RATE_LIMIT_MAX, windowMs = RATE_LIMIT_WINDOW_MS) {
    const now = Date.now();
    const key = `${bucket}:${ip}`;
    const entry = rateLimits.get(key);
    if (!entry || now >= entry.resetAt) {
      rateLimits.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (entry.count >= maxCount) return false;
    entry.count += 1;
    return true;
  }

  function getGroupById(id) {
    return db.prepare('SELECT * FROM groups WHERE id = ?').get(id);
  }

  function getGroupByCode(code) {
    const normalized = String(code || '').trim().toUpperCase();
    if (!normalized) return null;
    return db.prepare('SELECT * FROM groups WHERE code = ?').get(normalized);
  }

  function listInstancesForGroup(groupId) {
    return db.prepare('SELECT * FROM instances WHERE group_id = ? ORDER BY is_online DESC, label ASC').all(groupId);
  }

  function listAllInstances() {
    return db.prepare('SELECT * FROM instances ORDER BY is_online DESC, label ASC').all();
  }

  function sanitizeImageUrl(raw) {
    const val = String(raw || '').trim();
    if (!val) return '';
    if (val.startsWith('https://') || val.startsWith('http://') || val.startsWith('/') || val.startsWith('data:image/')) {
      return val.slice(0, 1_800_000);
    }
    return '';
  }

  function buildCatalog() {
    const categories = db
      .prepare('SELECT id, name, created_at AS createdAt FROM categories ORDER BY name COLLATE NOCASE ASC')
      .all();
    const products = db
      .prepare(
        `SELECT p.id, p.category_id AS categoryId, c.name AS categoryName, p.title, p.price,
                p.original_price AS originalPrice, p.stock, p.image_url AS imageUrl,
                p.description, p.created_at AS createdAt
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         ORDER BY p.created_at DESC`
      )
      .all();
    const services = db
      .prepare(
        `SELECT id, title, image_url AS imageUrl, description, side_note AS sideNote, created_at AS createdAt
         FROM services
         ORDER BY created_at DESC`
      )
      .all();
    const contacts = db
      .prepare('SELECT id, platform, label, url, created_at AS createdAt FROM contact_links ORDER BY created_at ASC')
      .all();
    return { categories, products, services, contacts };
  }

  function listChatMessages(groupId, limit = 200) {
    const rows = db
      .prepare(
        `SELECT id, group_id AS groupId, sender, body, read_by_admin AS readByAdmin,
                read_by_client AS readByClient, created_at AS createdAt
         FROM chat_messages
         WHERE group_id = ?
         ORDER BY created_at DESC
         LIMIT ?`
      )
      .all(groupId, limit);
    return rows.reverse().map((r) => ({
      ...r,
      readByAdmin: Boolean(r.readByAdmin),
      readByClient: Boolean(r.readByClient),
    }));
  }

  function buildAdminChatThreads(nowMs = Date.now()) {
    const viewerCounts = new Map();
    for (const v of viewers.values()) {
      viewerCounts.set(v.groupId, (viewerCounts.get(v.groupId) || 0) + 1);
    }
    const groups = listAllGroups();
    const lastMsgStmt = db.prepare(
      `SELECT id, sender, body, created_at AS createdAt
       FROM chat_messages
       WHERE group_id = ?
       ORDER BY created_at DESC
       LIMIT 1`
    );
    const unreadStmt = db.prepare(
      "SELECT COUNT(*) AS cnt FROM chat_messages WHERE group_id = ? AND sender = 'client' AND read_by_admin = 0"
    );
    const threads = groups.map((g) => {
      const last = lastMsgStmt.get(g.id);
      const unreadRow = unreadStmt.get(g.id);
      const activeControl = hasActiveControl(g, nowMs);
      return {
        groupId: g.id,
        code: g.code,
        clientName: g.client_name,
        status: effectiveStatus(g, nowMs),
        online: (viewerCounts.get(g.id) || 0) > 0,
        viewersOnline: viewerCounts.get(g.id) || 0,
        unreadCount: Number(unreadRow?.cnt || 0),
        lastMessage: last?.body || '',
        lastSender: last?.sender || null,
        lastMessageAt: last?.createdAt || null,
        allowControl: activeControl,
        controlExpiresAt: activeControl ? (g.control_expires_at || null) : null,
        controlRequestAt: g.control_request_at || null,
        createdAt: g.created_at,
      };
    });
    threads.sort((a, b) => {
      const ta = a.lastMessageAt || a.controlRequestAt || 0;
      const tb = b.lastMessageAt || b.controlRequestAt || 0;
      if (tb !== ta) return tb - ta;
      return b.createdAt - a.createdAt;
    });
    return threads;
  }

  function broadcastChatMessage(groupId, message) {
    for (const v of viewers.values()) {
      if (v.groupId === groupId && v.res) {
        sendSse(v.res, 'chat_message', message);
      }
    }
    for (const res of adminStreams) {
      sendSse(res, 'chat_message', message);
    }
  }

  function broadcastChatRead(groupId, reader) {
    const payload = { groupId, reader };
    for (const v of viewers.values()) {
      if (v.groupId === groupId && v.res) {
        sendSse(v.res, 'chat_read', payload);
      }
    }
    for (const res of adminStreams) {
      sendSse(res, 'chat_read', payload);
    }
  }

  function listAllGroups() {
    return db.prepare('SELECT * FROM groups ORDER BY created_at DESC').all();
  }

  function formatGroupForClient(group, nowMs = Date.now()) {
    const status = effectiveStatus(group, nowMs);
    const remainingSec = computeRemainingSec(group, nowMs);
    const groupMasked = Boolean(group.privacy_mode);
    const allowControl = hasActiveControl(group, nowMs);
    const unreadRow = db
      .prepare("SELECT COUNT(*) AS cnt FROM chat_messages WHERE group_id = ? AND sender = 'admin' AND read_by_client = 0")
      .get(group.id);
    const instances = listInstancesForGroup(group.id).map((inst) => {
      const masked = groupMasked || Boolean(inst.privacy_mode);
      const frameMeta = frames.get(inst.id);
      return {
        id: inst.id,
        label: inst.label,
        isOnline: Boolean(inst.is_online),
        privacyMode: masked,
        hasFrame: !masked && Boolean(frameMeta),
        lastFrameAt: masked ? null : (frameMeta?.updatedAt || inst.last_frame_at || null),
        frameWidth: frameMeta?.width || inst.frame_width || 1280,
        frameHeight: frameMeta?.height || inst.frame_height || 720,
      };
    });
    return {
      id: group.id,
      code: group.code,
      clientName: group.client_name,
      notes: group.notes,
      status,
      durationSec: group.duration_sec,
      remainingSec,
      endsAt: group.ends_at || (group.last_resumed_at ? group.last_resumed_at + remainingSec * 1000 : null),
      privacyMode: groupMasked,
      allowControl,
      controlExpiresAt: allowControl ? (group.control_expires_at || null) : null,
      controlRequestAt: group.control_request_at || null,
      unreadChatCount: Number(unreadRow?.cnt || 0),
      serverNowMs: nowMs,
      instances,
    };
  }

  function computeDemandMap(nowMs = Date.now()) {
    // Expire stale Tier 2 sessions back to Tier 1 so PC never stays hot on abandoned tabs
    for (const v of viewers.values()) {
      if (v.tier === 2 && nowMs - v.lastActiveAt > LIVE_IDLE_TIMEOUT_MS) {
        v.tier = 1;
        v.liveInstanceId = null;
        sendSse(v.res, 'mode_downgraded', { reason: 'idle_timeout', tier: 1 });
      }
    }

    const groupViewers = new Map(); // groupId -> { total, overviewFps, overviewQuality, liveInstanceFps: Map<instId, { fps, quality }> }
    for (const v of viewers.values()) {
      let info = groupViewers.get(v.groupId);
      if (!info) {
        info = { total: 0, overviewFps: 0, overviewQuality: 'sharp', liveInstanceFps: new Map() };
        groupViewers.set(v.groupId, info);
      }
      info.total += 1;
      const reqFps = Number(v.fps) || 5;
      const qRank = (q) => (q === 'ultra' ? 3 : q === 'sharp' ? 2 : 1);
      const vQual = v.quality || 'sharp';
      if (qRank(vQual) > qRank(info.overviewQuality)) info.overviewQuality = vQual;

      if (v.tier === 2 && v.liveInstanceId) {
        const liveFps = Math.min(120, Math.max(1, reqFps));
        const prev = info.liveInstanceFps.get(v.liveInstanceId);
        if (!prev || liveFps > prev.fps || qRank(vQual) > qRank(prev.quality)) {
          info.liveInstanceFps.set(v.liveInstanceId, {
            fps: Math.max(liveFps, prev?.fps || 0),
            quality: qRank(vQual) >= qRank(prev?.quality) ? vQual : prev.quality,
          });
        }
      } else {
        const gridFps = Math.min(120, Math.max(1, reqFps));
        if (gridFps > info.overviewFps) info.overviewFps = gridFps;
      }
    }

    const qualityProfile = (preset, isLive) => {
      if (preset === 'ultra') return { maxWidth: isLive ? 1920 : 1280, quality: isLive ? 80 : 76 };
      if (preset === 'sharp') return { maxWidth: isLive ? 1280 : 1024, quality: isLive ? 78 : 74 };
      return { maxWidth: isLive ? 1024 : 900, quality: isLive ? 74 : 70 };
    };

    const groupsById = new Map(listAllGroups().map((g) => [g.id, g]));
    const monitorActive = adminMonitor.active && nowMs - adminMonitor.updatedAt < 15_000;
    const demand = {};
    for (const inst of listAllInstances()) {
      const agentKey = inst.agent_id || inst.id;
      if (!inst.is_online) {
        demand[agentKey] = { tier: 0, intervalMs: 0, maxWidth: 0, reason: 'unassigned_or_offline' };
        continue;
      }

      let rule = null;
      if (inst.group_id) {
        const group = groupsById.get(inst.group_id);
        const gv = group && effectiveStatus(group, nowMs) !== 'COMPLETED' && !group.privacy_mode && !inst.privacy_mode
          ? groupViewers.get(group.id)
          : null;
        if (gv && gv.total > 0) {
          if (gv.liveInstanceFps.has(inst.id)) {
            const { fps, quality: preset } = gv.liveInstanceFps.get(inst.id);
            const prof = qualityProfile(preset, true);
            rule = {
              tier: 2,
              fps,
              intervalMs: Math.max(8, Math.round(1000 / fps)),
              maxWidth: prof.maxWidth,
              quality: prof.quality,
              reason: 'active_live',
            };
          } else {
            const fps = Math.max(1, gv.overviewFps);
            const prof = qualityProfile(gv.overviewQuality, false);
            rule = {
              tier: 1,
              fps,
              intervalMs: Math.max(8, Math.round(1000 / fps)),
              maxWidth: prof.maxWidth,
              quality: prof.quality,
              reason: 'overview',
            };
          }
        }
      }

      if (monitorActive) {
        if (adminMonitor.watchInstanceId === inst.id) {
          const fps = Math.max(rule?.fps || 0, 30);
          rule = {
            tier: 2,
            fps,
            intervalMs: Math.min(rule?.intervalMs || 999, 33),
            maxWidth: Math.max(rule?.maxWidth || 0, 1280),
            quality: Math.max(rule?.quality || 0, 84),
            reason: rule?.reason || 'admin_watch',
          };
        } else if (adminMonitor.previewAll) {
          const fps = Math.max(rule?.fps || 0, 4);
          rule = {
            tier: Math.max(rule?.tier || 0, 1),
            fps,
            intervalMs: Math.min(rule?.intervalMs || 999, 250),
            maxWidth: Math.max(rule?.maxWidth || 0, 640),
            quality: Math.max(rule?.quality || 0, 72),
            reason: rule?.reason || 'admin_overview',
          };
        }
      }

      demand[agentKey] = rule || { tier: 0, intervalMs: 0, maxWidth: 0, reason: inst.group_id ? 'no_viewers' : 'unassigned' };
    }
    return demand;
  }

  function getOnlineMachines(nowMs = Date.now()) {
    const online = [];
    for (const [mid, ts] of agentHeartbeats.entries()) {
      if (nowMs - ts < AGENT_OFFLINE_TIMEOUT_MS) online.push(mid);
    }
    return online.sort();
  }

  function buildAdminState(nowMs = Date.now()) {
    const demand = computeDemandMap(nowMs);
    const viewerSummary = new Map(); // groupId -> { count, liveCount }
    for (const v of viewers.values()) {
      const s = viewerSummary.get(v.groupId) || { count: 0, liveCount: 0 };
      s.count += 1;
      if (v.tier === 2) s.liveCount += 1;
      viewerSummary.set(v.groupId, s);
    }

    const unreadByGroup = new Map();
    for (const row of db
      .prepare("SELECT group_id, COUNT(*) AS cnt FROM chat_messages WHERE sender = 'client' AND read_by_admin = 0 GROUP BY group_id")
      .all()) {
      unreadByGroup.set(row.group_id, Number(row.cnt || 0));
    }
    let totalUnreadChat = 0;
    let pendingControlRequests = 0;

    const groups = listAllGroups().map((g) => {
      const vs = viewerSummary.get(g.id) || { count: 0, liveCount: 0 };
      const activeControl = hasActiveControl(g, nowMs);
      const unreadChatCount = unreadByGroup.get(g.id) || 0;
      totalUnreadChat += unreadChatCount;
      if (g.control_request_at) pendingControlRequests += 1;
      return {
        id: g.id,
        code: g.code,
        clientName: g.client_name,
        notes: g.notes,
        status: effectiveStatus(g, nowMs),
        durationSec: g.duration_sec,
        remainingSec: computeRemainingSec(g, nowMs),
        endsAt: g.ends_at || null,
        privacyMode: Boolean(g.privacy_mode),
        allowControl: activeControl,
        controlExpiresAt: activeControl ? (g.control_expires_at || null) : null,
        controlRequestAt: g.control_request_at || null,
        unreadChatCount,
        createdAt: g.created_at,
        viewersOnline: vs.count,
        liveViewers: vs.liveCount,
      };
    });

    const instances = listAllInstances().map((inst) => {
      const agentKey = inst.agent_id || inst.id;
      return {
        id: inst.id,
        agentId: agentKey,
        machineId: inst.machine_id || 'PC-1',
        accountKey: inst.account_key || null,
        accountUsername: inst.account_username || null,
        hwnd: inst.hwnd,
        pid: inst.pid,
        processName: inst.process_name,
        windowTitle: inst.window_title,
        label: inst.label,
        groupId: inst.group_id,
        privacyMode: Boolean(inst.privacy_mode),
        isOnline: Boolean(inst.is_online),
        lastSeenAt: inst.last_seen_at,
        lastFrameAt: frames.get(inst.id)?.updatedAt || inst.last_frame_at || null,
        demandTier: demand[agentKey]?.tier ?? 0,
      };
    });

    const onlineMachines = getOnlineMachines(nowMs);
    const machineMap = new Map();
    for (const [mid, ts] of machineLastSeen.entries()) {
      machineMap.set(mid, {
        id: mid,
        online: onlineMachines.includes(mid),
        lastSeenAt: ts,
        totalWindows: 0,
        onlineWindows: 0,
        offlineWindows: 0,
      });
    }
    for (const inst of instances) {
      const m = machineMap.get(inst.machineId) || {
        id: inst.machineId,
        online: onlineMachines.includes(inst.machineId),
        lastSeenAt: inst.lastSeenAt || null,
        totalWindows: 0,
        onlineWindows: 0,
        offlineWindows: 0,
      };
      m.totalWindows += 1;
      if (inst.isOnline) m.onlineWindows += 1;
      else m.offlineWindows += 1;
      if (!m.lastSeenAt || (inst.lastSeenAt && inst.lastSeenAt > m.lastSeenAt)) m.lastSeenAt = inst.lastSeenAt;
      machineMap.set(inst.machineId, m);
    }
    const machines = [...machineMap.values()].sort((a, b) => Number(a.online) - Number(b.online) || a.id.localeCompare(b.id));

    return {
      serverNowMs: nowMs,
      agentOnline: onlineMachines.length > 0,
      onlineMachines,
      machines,
      groups,
      instances,
      totalUnreadChat,
      pendingControlRequests,
    };
  }

  function sendSse(res, event, data) {
    if (!res || res.writableEnded) return;
    try {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    } catch {
      // client disconnected
    }
  }

  function broadcastPublicShowcase() {
    if (isClosed) return;
    const data = buildPublicShowcase();
    for (const res of publicStreams) {
      sendSse(res, 'showcase', data);
    }
    // Also push live showcase stats over active client SSE streams so clients never need 2 SSE connections!
    for (const v of viewers.values()) {
      sendSse(v.res, 'showcase', data);
    }
  }

  function broadcastAdminState() {
    if (isClosed) return;
    broadcastPublicShowcase();
    if (adminStreams.size === 0) return;
    const state = buildAdminState();
    for (const res of adminStreams) {
      sendSse(res, 'state', state);
    }
  }

  function broadcastAgentDemand() {
    if (isClosed) return;
    if (agentStreams.size === 0) return;
    const demand = computeDemandMap();
    for (const res of agentStreams) {
      sendSse(res, 'demand', { demand, serverNowMs: Date.now() });
    }
  }

  function buildPublicShowcase(nowMs = Date.now()) {
    const groups = listAllGroups();
    const instances = listAllInstances();

    let activeClients = 0;
    for (const g of groups) {
      if (effectiveStatus(g, nowMs) !== 'COMPLETED') activeClients += 1;
    }

    // Marketing 6x6 Showcase: shows ONLY the exact number of currently open game instances (up to 36), all marked Online!
    const onlineInstances = instances.filter((i) => Boolean(i.is_online));
    const maxSlots = 36;
    const slots = onlineInstances.slice(0, maxSlots).map((_, idx) => ({
      slot: idx + 1,
      state: 'active',
    }));

    return {
      serverNowMs: nowMs,
      agentOnline: getOnlineMachines(nowMs).length > 0,
      activeClients,
      totalClients: groups.length,
      runningInstances: onlineInstances.length,
      maxSlots,
      slots,
    };
  }

  function closeMjpegForGroup(groupId) {
    for (const [instId, set] of mjpegStreams.entries()) {
      for (const entry of set) {
        if (entry.groupId === groupId) {
          try {
            entry.res.end();
          } catch {
            // ignore
          }
          set.delete(entry);
        }
      }
      if (set.size === 0) mjpegStreams.delete(instId);
    }
  }

  function closeMjpegForInstance(instanceId) {
    const set = mjpegStreams.get(instanceId);
    if (!set) return;
    for (const entry of set) {
      try {
        entry.res.end();
      } catch {
        // ignore
      }
    }
    mjpegStreams.delete(instanceId);
  }

  function writeMjpegFrame(res, frame) {
    if (!res || res.writableEnded) return false;
    try {
      res.write(`--cloverframe\r\nContent-Type: ${frame.mime}\r\nContent-Length: ${frame.buf.length}\r\n\r\n`);
      res.write(frame.buf);
      res.write('\r\n');
      return true;
    } catch {
      return false;
    }
  }

  function recordAndMeasureFps(instanceId, nowMs) {
    let arr = frameRates.get(instanceId);
    if (!arr) {
      arr = [];
      frameRates.set(instanceId, arr);
    }
    arr.push(nowMs);
    const cutoff = nowMs - 1000;
    while (arr.length > 0 && arr[0] < cutoff) arr.shift();
    return arr.length;
  }

  function broadcastGroupUpdate(groupId) {
    const group = getGroupById(groupId);
    if (!group || group.privacy_mode || effectiveStatus(group) === 'COMPLETED') {
      closeMjpegForGroup(groupId);
    }
    const payload = group ? formatGroupForClient(group) : { deleted: true };
    for (const v of viewers.values()) {
      if (v.groupId === groupId) {
        sendSse(v.res, 'group_update', payload);
      }
    }
    broadcastAgentDemand();
    broadcastAdminState();
  }

  function broadcastFrameUpdate(instanceId, frame, measuredFps) {
    if (adminMonitor.active && Date.now() - adminMonitor.updatedAt < 15_000) {
      for (const res of adminStreams) {
        sendSse(res, 'frame_updated', {
          instanceId,
          updatedAt: frame.updatedAt,
          measuredFps,
        });
      }
    }

    const inst = db.prepare('SELECT group_id, privacy_mode FROM instances WHERE id = ?').get(instanceId);
    if (!inst || !inst.group_id || inst.privacy_mode) return;
    const group = getGroupById(inst.group_id);
    if (!group || group.privacy_mode || effectiveStatus(group) === 'COMPLETED') return;

    // Push directly into any live MJPEG <img> streams (zero per-frame HTTP overhead!)
    const streams = mjpegStreams.get(instanceId);
    if (streams && streams.size > 0) {
      for (const entry of streams) {
        if (!writeMjpegFrame(entry.res, frame)) {
          streams.delete(entry);
        }
      }
      if (streams.size === 0) mjpegStreams.delete(instanceId);
    }

    for (const v of viewers.values()) {
      if (v.groupId === inst.group_id) {
        sendSse(v.res, 'frame_updated', {
          instanceId,
          updatedAt: frame.updatedAt,
          width: frame.width,
          height: frame.height,
          measuredFps,
        });
      }
    }
  }

  function checkAgentOfflineCleanup(now = Date.now()) {
    let anyTimedOut = false;
    const affected = new Set();
    for (const [mid, ts] of agentHeartbeats.entries()) {
      if (now - ts <= AGENT_OFFLINE_TIMEOUT_MS) continue;
      const onlineRows = db.prepare('SELECT id, group_id FROM instances WHERE is_online = 1 AND machine_id = ?').all(mid);
      if (onlineRows.length > 0) {
        db.prepare('UPDATE instances SET is_online = 0 WHERE is_online = 1 AND machine_id = ?').run(mid);
        for (const row of onlineRows) {
          closeMjpegForInstance(row.id);
          if (row.group_id) affected.add(row.group_id);
        }
        anyTimedOut = true;
      }
      agentHeartbeats.delete(mid);
    }
    if (!anyTimedOut) return false;
    purgeInvalidAndStaleInstances();
    for (const gid of affected) broadcastGroupUpdate(gid);
    broadcastAdminState();
    return true;
  }

  // Periodic housekeeping: agent-disconnect offline sweep + poll-viewer expiry + auto-complete + idle Tier 2 + SSE keepalive
  const housekeepingTimer = setInterval(() => {
    const now = Date.now();
    for (const [k, entry] of rateLimits.entries()) {
      if (now >= entry.resetAt) rateLimits.delete(k);
    }
    const agentTimedOut = checkAgentOfflineCleanup(now);
    let changed = agentTimedOut;
    let demandChanged = false;
    // Expire poll-only viewers (e.g. Cloudflare Tunnel) that stopped syncing for >15s
    for (const [vid, v] of viewers.entries()) {
      if (!v.res && now - v.lastActiveAt > 15_000) {
        viewers.delete(vid);
        demandChanged = true;
      }
    }
    if (adminMonitor.active && now - adminMonitor.updatedAt > 15_000) {
      adminMonitor.active = false;
      adminMonitor.previewAll = false;
      adminMonitor.watchInstanceId = null;
      demandChanged = true;
    }
    const runningGroups = db.prepare("SELECT * FROM groups WHERE status = 'RUNNING'").all();
    for (const g of runningGroups) {
      if (computeRemainingSec(g, now) <= 0) {
        db.prepare("UPDATE groups SET status = 'COMPLETED', remaining_sec = 0, last_resumed_at = NULL, allow_control = 0, control_expires_at = NULL, control_request_at = NULL WHERE id = ?").run(g.id);
        clearControlExpiryTimer(g.id);
        closeControlWsForGroup(g.id);
        broadcastGroupUpdate(g.id);
        changed = true;
      }
    }
    const timedControlGroups = db.prepare('SELECT id, control_expires_at FROM groups WHERE allow_control = 1 AND control_expires_at IS NOT NULL').all();
    for (const g of timedControlGroups) {
      if (now >= Number(g.control_expires_at)) {
        revokeControlForGroup(g.id, 'expired');
        changed = true;
      }
    }
    // Check idle live viewers
    for (const v of viewers.values()) {
      if (v.tier === 2 && now - v.lastActiveAt > LIVE_IDLE_TIMEOUT_MS) {
        v.tier = 1;
        v.liveInstanceId = null;
        if (v.res) sendSse(v.res, 'mode_downgraded', { reason: 'idle_timeout', tier: 1 });
        demandChanged = true;
      }
      if (v.res) sendSse(v.res, 'ping', { serverNowMs: now });
    }
    for (const res of adminStreams) sendSse(res, 'ping', { serverNowMs: now });
    for (const res of agentStreams) sendSse(res, 'ping', { serverNowMs: now });
    for (const res of publicStreams) sendSse(res, 'ping', { serverNowMs: now });
    if (demandChanged) {
      broadcastAgentDemand();
      broadcastAdminState();
    } else if (!changed && adminStreams.size > 0) {
      // periodic sync when needed
    }
  }, 10_000);
  housekeepingTimer.unref();

  // Restore any active timed remote-control expirations across restarts
  for (const row of db.prepare('SELECT id, control_expires_at FROM groups WHERE allow_control = 1 AND control_expires_at IS NOT NULL').all()) {
    if (Date.now() >= Number(row.control_expires_at)) {
      db.prepare('UPDATE groups SET allow_control = 0, control_expires_at = NULL WHERE id = ?').run(row.id);
    } else {
      scheduleControlExpiry(row.id, row.control_expires_at);
    }
  }

  function isHttpsRequest(req) {
    if (!TRUST_PROXY) return false;
    const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
    if (proto === 'https') return true;
    const cfVisitor = String(req.headers['cf-visitor'] || '');
    return cfVisitor.includes('"https"');
  }

  function securityHeadersFor(req) {
    if (req && isHttpsRequest(req)) {
      return {
        ...SECURITY_HEADERS,
        'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      };
    }
    return SECURITY_HEADERS;
  }

  function sendJson(res, status, data, extraHeaders = {}, req = null) {
    if (!res || res.writableEnded || res.destroyed) return;
    const body = JSON.stringify(data);
    res.writeHead(status, {
      ...securityHeadersFor(req),
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    });
    res.end(body);
  }

  function readBody(req, maxBytes = 256 * 1024) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let total = 0;
      req.on('data', (chunk) => {
        total += chunk.length;
        if (total > maxBytes) {
          reject(Object.assign(new Error('Payload too large'), { status: 413 }));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => resolve(Buffer.concat(chunks)));
      req.on('error', reject);
    });
  }

  async function readJson(req, maxBytes = 256 * 1024) {
    const buf = await readBody(req, maxBytes);
    if (!buf.length) return {};
    try {
      return JSON.parse(buf.toString('utf8'));
    } catch {
      throw Object.assign(new Error('Invalid JSON body'), { status: 400 });
    }
  }

  function requireAdmin(req) {
    const headerToken = req.headers['x-admin-token'];
    if (headerToken && safeEqual(headerToken, secrets.adminToken)) return true;
    const cookies = parseCookies(req.headers.cookie);
    if (cookies.clover_admin && safeEqual(cookies.clover_admin, adminCookieDigest)) return true;
    return false;
  }

  function requireAgent(req) {
    const token = req.headers['x-agent-token'];
    return safeEqual(token, secrets.agentToken);
  }

  function serveStatic(res, relPath, req = null) {
    const safeRel = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
    const fullPath = path.join(PUBLIC_DIR, safeRel);
    if (!fullPath.startsWith(PUBLIC_DIR) || !fs.existsSync(fullPath)) {
      sendJson(res, 404, { error: 'Not found' });
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const isMedia = ['.jpg', '.jpeg', '.png', '.webp', '.svg', '.ico'].includes(ext);
    res.writeHead(200, {
      ...securityHeadersFor(req),
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': isMedia ? 'public, max-age=86400' : 'no-store, must-revalidate',
    });
    fs.createReadStream(fullPath).pipe(res);
  }

  function openSse(res, req = null) {
    res.writeHead(200, {
      ...securityHeadersFor(req),
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders?.();
    // 2KB padding comment forces Cloudflare / Nginx edge proxies to flush SSE chunks immediately
    res.write(`: connected ${' '.repeat(2048)}\n\n`);
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = url.pathname;
      const method = req.method || 'GET';
      const clientIp = getClientIp(req);

      // Health check & Public Privacy-Safe 6x6 Showcase Stats
      if (method === 'GET' && (pathname === '/api/health' || pathname === '/healthz')) {
        const now = Date.now();
        return sendJson(
          res,
          200,
          {
            ok: true,
            uptimeSec: Math.floor((now - startedAtMs) / 1000),
            agentOnline: getOnlineMachines(now).length > 0,
            onlineMachines: getOnlineMachines(now),
            serverNowMs: now,
          },
          {},
          req
        );
      }

      if (method === 'GET' && pathname === '/api/public/showcase') {
        return sendJson(res, 200, buildPublicShowcase());
      }

      if (method === 'GET' && pathname === '/api/public/catalog') {
        return sendJson(res, 200, buildCatalog());
      }

      if (method === 'GET' && pathname === '/api/public/events') {
        openSse(res, req);
        publicStreams.add(res);
        sendSse(res, 'showcase', buildPublicShowcase());
        req.on('close', () => publicStreams.delete(res));
        return;
      }

      // ---------------- CLIENT API ----------------
      if (method === 'POST' && pathname === '/api/client/lookup') {
        if (!checkRateLimit('lookup', clientIp)) {
          return sendJson(res, 429, { error: 'Too many code attempts. Please wait a minute and try again.' });
        }
        const body = await readJson(req);
        const code = String(body.code || '').trim().toUpperCase();
        if (!/^[A-Z0-9-]{6,24}$/.test(code)) {
          return sendJson(res, 400, { error: 'Enter a valid access code (example: PLT-XXXX-XXXX).' });
        }
        const group = getGroupByCode(code);
        if (!group) {
          return sendJson(res, 404, { error: 'Access code not found. Double-check the code from your pilot.' });
        }
        return sendJson(res, 200, formatGroupForClient(group));
      }

      if (method === 'GET' && pathname === '/api/client/events') {
        const code = String(url.searchParams.get('code') || '').trim().toUpperCase();
        const group = getGroupByCode(code);
        if (!group) {
          if (!checkRateLimit('lookup', clientIp)) return sendJson(res, 429, { error: 'Too many attempts' });
          return sendJson(res, 404, { error: 'Access code not found' });
        }
        if (viewers.size >= MAX_VIEWERS_GLOBAL) {
          return sendJson(res, 429, { error: 'Server viewer capacity reached. Try again shortly.' });
        }
        let groupCount = 0;
        for (const v of viewers.values()) {
          if (v.groupId === group.id) groupCount += 1;
        }
        if (groupCount >= MAX_VIEWERS_PER_GROUP) {
          return sendJson(res, 429, { error: 'Too many open tabs on this access code. Close an existing tab first.' });
        }

        const viewerId = url.searchParams.get('viewerId') || crypto.randomUUID();
        openSse(res, req);
        const viewer = {
          id: viewerId,
          code: group.code,
          groupId: group.id,
          tier: 1,
          fps: 5,
          liveInstanceId: null,
          res,
          lastActiveAt: Date.now(),
        };
        viewers.set(viewerId, viewer);
        sendSse(res, 'connected', { viewerId, tier: 1 });
        sendSse(res, 'group_update', formatGroupForClient(group));
        sendSse(res, 'showcase', buildPublicShowcase());
        broadcastAgentDemand();
        broadcastAdminState();

        req.on('close', () => {
          viewers.delete(viewerId);
          broadcastAgentDemand();
          broadcastAdminState();
        });
        return;
      }

      if (method === 'POST' && pathname === '/api/client/mode') {
        const body = await readJson(req);
        const code = String(body.code || '').trim().toUpperCase();
        const viewerId = String(body.viewerId || '').trim();
        const group = getGroupByCode(code);
        if (!group || !viewerId) {
          return sendJson(res, 404, { error: 'Active viewer session not found' });
        }
        let viewer = viewers.get(viewerId);
        if (!viewer) {
          if (viewers.size >= MAX_VIEWERS_GLOBAL) {
            return sendJson(res, 429, { error: 'Server viewer capacity reached' });
          }
          viewer = {
            id: viewerId,
            code: group.code,
            groupId: group.id,
            tier: 1,
            fps: 5,
            liveInstanceId: null,
            res: null,
            lastActiveAt: Date.now(),
          };
          viewers.set(viewerId, viewer);
        }
        if (!safeEqual(viewer.code, group.code)) {
          return sendJson(res, 404, { error: 'Active viewer session not found' });
        }
        const mode = body.mode === 'live' ? 'live' : 'overview';
        const rawFps = Number(body.fps);
        if (Number.isFinite(rawFps) && rawFps >= 1) {
          viewer.fps = Math.min(120, Math.max(1, Math.round(rawFps)));
        }
        if (['auto', 'sharp', 'ultra'].includes(body.quality)) {
          viewer.quality = body.quality;
        }
        viewer.lastActiveAt = Date.now();
        if (mode === 'live') {
          const instanceId = String(body.instanceId || '');
          const inst = db.prepare('SELECT id, group_id FROM instances WHERE id = ?').get(instanceId);
          if (!inst || inst.group_id !== viewer.groupId) {
            return sendJson(res, 404, { error: 'Account instance not found in your group' });
          }
          viewer.tier = 2;
          viewer.liveInstanceId = instanceId;
          if (!viewer.fps) viewer.fps = 15;
        } else {
          viewer.tier = 1;
          viewer.liveInstanceId = null;
        }
        broadcastAgentDemand();
        broadcastAdminState();
        return sendJson(res, 200, { ok: true, tier: viewer.tier, fps: viewer.fps, liveInstanceId: viewer.liveInstanceId });
      }

      if (method === 'POST' && pathname === '/api/client/sync') {
        const body = await readJson(req);
        const code = String(body.code || '').trim().toUpperCase();
        const viewerId = String(body.viewerId || '').trim();
        const group = getGroupByCode(code);
        if (!group) {
          return sendJson(res, 404, { deleted: true, error: 'Access code not found' });
        }
        if (viewerId) {
          let viewer = viewers.get(viewerId);
          if (!viewer && viewers.size < MAX_VIEWERS_GLOBAL) {
            viewer = {
              id: viewerId,
              code: group.code,
              groupId: group.id,
              tier: 1,
              fps: 5,
              liveInstanceId: null,
              res: null,
              lastActiveAt: Date.now(),
            };
            viewers.set(viewerId, viewer);
            broadcastAgentDemand();
            broadcastAdminState();
          } else if (viewer && safeEqual(viewer.code, group.code)) {
            viewer.lastActiveAt = Date.now();
          }
        }
        const now = Date.now();
        const formatted = formatGroupForClient(group, now);
        const measuredFps = {};
        for (const inst of formatted.instances) {
          const arr = frameRates.get(inst.id);
          measuredFps[inst.id] = arr ? arr.filter((t) => now - t <= 1000).length : 0;
        }
        const lastChatRow = db.prepare('SELECT MAX(created_at) AS lastAt FROM chat_messages WHERE group_id = ?').get(group.id);
        return sendJson(res, 200, {
          group: formatted,
          showcase: buildPublicShowcase(now),
          measuredFps,
          lastChatAt: lastChatRow?.lastAt || null,
        });
      }

      if (method === 'POST' && pathname === '/api/client/control-request') {
        const body = await readJson(req);
        const code = String(body.code || '').trim().toUpperCase();
        const group = getGroupByCode(code);
        if (!group) return sendJson(res, 404, { error: 'Invalid access code' });
        const now = Date.now();
        if (effectiveStatus(group, now) === 'COMPLETED') {
          return sendJson(res, 403, { error: 'Session ended' });
        }
        if (body.action === 'cancel') {
          db.prepare("UPDATE groups SET control_request_at = NULL, control_request_note = '' WHERE id = ?").run(group.id);
          broadcastGroupUpdate(group.id);
          return sendJson(res, 200, { ok: true, group: formatGroupForClient(getGroupById(group.id), now) });
        }
        if (hasActiveControl(group, now)) {
          return sendJson(res, 200, { ok: true, alreadyAllowed: true, group: formatGroupForClient(group, now) });
        }
        const note = String(body.note || '').trim().slice(0, 160);
        db.prepare('UPDATE groups SET control_request_at = ?, control_request_note = ? WHERE id = ?').run(now, note, group.id);
        const updated = getGroupById(group.id);
        for (const r of adminStreams) {
          sendSse(r, 'control_request', {
            groupId: updated.id,
            clientName: updated.client_name,
            code: updated.code,
            requestedAt: now,
            note,
          });
        }
        broadcastGroupUpdate(group.id);
        return sendJson(res, 200, { ok: true, group: formatGroupForClient(updated, now) });
      }

      if (method === 'GET' && pathname === '/api/client/chat') {
        const code = String(url.searchParams.get('code') || '').trim().toUpperCase();
        const group = getGroupByCode(code);
        if (!group) return sendJson(res, 404, { error: 'Access code not found' });
        const messages = listChatMessages(group.id);
        const unreadCount = messages.filter((m) => m.sender === 'admin' && !m.readByClient).length;
        return sendJson(res, 200, { messages, unreadCount });
      }

      if (method === 'POST' && pathname === '/api/client/chat') {
        const body = await readJson(req);
        const code = String(body.code || '').trim().toUpperCase();
        const group = getGroupByCode(code);
        if (!group) return sendJson(res, 404, { error: 'Access code not found' });
        const text = String(body.body || '').trim().slice(0, 1000);
        if (!text) return sendJson(res, 400, { error: 'Message cannot be empty.' });
        const now = Date.now();
        const id = crypto.randomUUID();
        db.prepare(
          `INSERT INTO chat_messages (id, group_id, sender, body, read_by_admin, read_by_client, created_at)
           VALUES (?, ?, 'client', ?, 0, 1, ?)`
        ).run(id, group.id, text, now);
        const message = {
          id,
          groupId: group.id,
          clientName: group.client_name,
          sender: 'client',
          body: text,
          readByAdmin: false,
          readByClient: true,
          createdAt: now,
        };
        broadcastChatMessage(group.id, message);
        broadcastAdminState();
        return sendJson(res, 201, { ok: true, message });
      }

      if (method === 'POST' && pathname === '/api/client/chat/read') {
        const body = await readJson(req);
        const code = String(body.code || '').trim().toUpperCase();
        const group = getGroupByCode(code);
        if (!group) return sendJson(res, 404, { error: 'Access code not found' });
        db.prepare("UPDATE chat_messages SET read_by_client = 1 WHERE group_id = ? AND sender = 'admin' AND read_by_client = 0").run(group.id);
        broadcastChatRead(group.id, 'client');
        return sendJson(res, 200, { ok: true });
      }

      if (method === 'POST' && pathname === '/api/client/input') {
        const body = await readJson(req);
        const code = String(body.code || '').trim().toUpperCase();
        const instanceId = String(body.instanceId || '').trim();
        const group = getGroupByCode(code);
        const now = Date.now();
        if (!group) return sendJson(res, 404, { error: 'Invalid access code' });
        if (effectiveStatus(group, now) === 'COMPLETED') return sendJson(res, 403, { error: 'Session ended' });
        if (!hasActiveControl(group, now)) {
          if (group.allow_control && group.control_expires_at && now >= Number(group.control_expires_at)) {
            revokeControlForGroup(group.id, 'expired');
          }
          return sendJson(res, 403, { error: 'Remote control is disabled or expired for this session' });
        }
        if (group.privacy_mode) return sendJson(res, 403, { error: 'Privacy Shield is active' });

        const inst = db.prepare('SELECT id, hwnd, machine_id, group_id, is_online, privacy_mode FROM instances WHERE id = ?').get(instanceId);
        if (!inst || inst.group_id !== group.id || inst.privacy_mode || !inst.is_online) {
          return sendJson(res, 403, { error: 'Instance not controllable' });
        }

        const rawEvents = Array.isArray(body.events) ? body.events.slice(0, 30) : [body];
        const targetMachineId = inst.machine_id || 'PC-1';
        req.socket?.setNoDelay?.(true);

        for (const ev of rawEvents) {
          const cmd = {
            id: crypto.randomUUID(),
            machineId: targetMachineId,
            hwnd: inst.hwnd,
            type: String(ev.type || 'click').slice(0, 16),
            x: Math.max(0, Math.min(1, Number(ev.x) || 0)),
            y: Math.max(0, Math.min(1, Number(ev.y) || 0)),
            dx: Math.max(-400, Math.min(400, Math.round(Number(ev.dx) || 0))),
            dy: Math.max(-400, Math.min(400, Math.round(Number(ev.dy) || 0))),
            button: String(ev.button || 'left').slice(0, 8),
            deltaY: Number(ev.deltaY) || 0,
            key: String(ev.key || '').slice(0, 24),
            code: String(ev.code || '').slice(0, 24),
            action: String(ev.action || 'press').slice(0, 8),
          };
          dispatchInputCommand(targetMachineId, cmd, true);
        }
        flushAgentPoll(targetMachineId);
        return sendJson(res, 200, { ok: true });
      }

      if (method === 'GET' && pathname.startsWith('/api/client/stream/')) {
        const instanceId = decodeURIComponent(pathname.slice('/api/client/stream/'.length));
        const code = String(url.searchParams.get('code') || '').trim().toUpperCase();
        const group = getGroupByCode(code);
        if (!group) return sendJson(res, 404, { error: 'Access code not found' });
        const inst = db.prepare('SELECT * FROM instances WHERE id = ? AND group_id = ?').get(instanceId, group.id);
        if (!inst) return sendJson(res, 404, { error: 'Account not found' });
        if (effectiveStatus(group) === 'COMPLETED') {
          return sendJson(res, 410, { error: 'Pilot session completed' });
        }
        if (group.privacy_mode || inst.privacy_mode) {
          return sendJson(res, 423, { error: 'Privacy shield active' });
        }

        res.writeHead(200, {
          ...SECURITY_HEADERS,
          'Content-Type': 'multipart/x-mixed-replace; boundary=cloverframe',
          'Cache-Control': 'no-store, no-cache',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
        });

        let set = mjpegStreams.get(instanceId);
        if (!set) {
          set = new Set();
          mjpegStreams.set(instanceId, set);
        }
        const entry = { res, groupId: group.id };
        set.add(entry);

        const existing = frames.get(instanceId);
        if (existing) writeMjpegFrame(res, existing);

        req.on('close', () => {
          set.delete(entry);
          if (set.size === 0) mjpegStreams.delete(instanceId);
        });
        return;
      }

      if (method === 'GET' && pathname.startsWith('/api/client/frame/')) {
        const instanceId = decodeURIComponent(pathname.slice('/api/client/frame/'.length));
        const code = String(url.searchParams.get('code') || '').trim().toUpperCase();
        const group = getGroupByCode(code);
        if (!group) return sendJson(res, 404, { error: 'Access code not found' });
        const inst = db.prepare('SELECT * FROM instances WHERE id = ? AND group_id = ?').get(instanceId, group.id);
        if (!inst) return sendJson(res, 404, { error: 'Account not found' });
        if (effectiveStatus(group) === 'COMPLETED') {
          return sendJson(res, 410, { error: 'Pilot session completed' });
        }
        if (group.privacy_mode || inst.privacy_mode) {
          return sendJson(res, 423, { error: 'Privacy shield active' });
        }
        const frame = frames.get(instanceId);
        if (!frame) return sendJson(res, 204, {});
        res.writeHead(200, {
          ...SECURITY_HEADERS,
          'Content-Type': frame.mime,
          'Content-Length': frame.buf.length,
          'Cache-Control': 'no-store',
          'X-Frame-Timestamp': String(frame.updatedAt),
        });
        res.end(frame.buf);
        return;
      }

      // ---------------- ADMIN API ----------------
      if (method === 'POST' && pathname === '/api/admin/auth') {
        if (!checkRateLimit('admin_auth', clientIp, ADMIN_AUTH_MAX, ADMIN_AUTH_WINDOW_MS)) {
          return sendJson(res, 429, { error: 'Too many admin login attempts. Please wait 5 minutes.' });
        }
        const body = await readJson(req);
        if (!safeEqual(body.token, secrets.adminToken)) {
          return sendJson(res, 401, { error: 'Invalid admin token' });
        }
        const isHttps = isHttpsRequest(req);
        const cookie = `clover_admin=${encodeURIComponent(adminCookieDigest)}; HttpOnly; SameSite=Strict; Path=/${isHttps ? '; Secure' : ''}`;
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookie }, req);
      }

      if (method === 'POST' && pathname === '/api/admin/logout') {
        return sendJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': 'clover_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' }
        );
      }

      if (method === 'GET' && pathname === '/api/admin/session') {
        return sendJson(res, 200, { authenticated: requireAdmin(req) });
      }

      if (pathname.startsWith('/api/admin/')) {
        if (!requireAdmin(req)) {
          return sendJson(res, 401, { error: 'Unauthorized admin request' });
        }

        if (method === 'GET' && pathname === '/api/admin/state') {
          return sendJson(res, 200, buildAdminState());
        }

        if (method === 'GET' && pathname === '/api/admin/events') {
          openSse(res, req);
          adminStreams.add(res);
          sendSse(res, 'state', buildAdminState());
          req.on('close', () => adminStreams.delete(res));
          return;
        }

        if (method === 'POST' && pathname === '/api/admin/monitor') {
          const body = await readJson(req);
          const now = Date.now();
          adminMonitor.active = Boolean(body.active);
          adminMonitor.previewAll = adminMonitor.active && Boolean(body.previewAll);
          adminMonitor.watchInstanceId = adminMonitor.active && body.watchInstanceId ? String(body.watchInstanceId) : null;
          adminMonitor.updatedAt = now;
          broadcastAgentDemand();
          broadcastAdminState();
          return sendJson(res, 200, { ok: true });
        }

        if (method === 'GET' && pathname.startsWith('/api/admin/frame/')) {
          const instanceId = decodeURIComponent(pathname.slice('/api/admin/frame/'.length));
          const frame = frames.get(instanceId);
          if (!frame) return sendJson(res, 204, {});
          res.writeHead(200, {
            'Content-Type': frame.mime,
            'Content-Length': frame.buf.length,
            'Cache-Control': 'no-store',
            'X-Frame-Timestamp': String(frame.updatedAt),
          });
          res.end(frame.buf);
          return;
        }

        if (method === 'POST' && pathname === '/api/admin/groups') {
          const body = await readJson(req);
          const clientName = String(body.clientName || '').trim();
          if (!clientName || clientName.length > 80) {
            return sendJson(res, 400, { error: 'Client name is required (max 80 characters).' });
          }
          const now = Date.now();
          let endsAt = null;
          let durationSec = 0;

          if (body.endsAt !== undefined && body.endsAt !== null && body.endsAt !== '') {
            const parsedEndsAt = typeof body.endsAt === 'number' ? body.endsAt : Date.parse(String(body.endsAt));
            if (!Number.isFinite(parsedEndsAt) || parsedEndsAt <= now + 30_000) {
              return sendJson(res, 400, { error: 'End date & time must be in the future.' });
            }
            endsAt = Math.round(parsedEndsAt);
            durationSec = Math.max(60, Math.round((endsAt - now) / 1000));
          } else {
            const durationMinutes = Number(body.durationMinutes);
            if (!Number.isFinite(durationMinutes) || durationMinutes <= 0 || durationMinutes > 129_600) {
              return sendJson(res, 400, { error: 'Duration must be between 1 and 129,600 minutes (90 days).' });
            }
            durationSec = Math.round(durationMinutes * 60);
            endsAt = now + durationSec * 1000;
          }

          const id = crypto.randomUUID();
          let code = generateAccessCode();
          while (getGroupByCode(code)) code = generateAccessCode();
          const notes = String(body.notes || '').trim().slice(0, 300);

          // Continuous non-pausable session from creation until exact endsAt
          db.prepare(`
            INSERT INTO groups (id, code, client_name, notes, status, duration_sec, remaining_sec, last_resumed_at, ends_at, privacy_mode, created_at)
            VALUES (?, ?, ?, ?, 'RUNNING', ?, ?, ?, ?, 0, ?)
          `).run(id, code, clientName, notes, durationSec, durationSec, now, endsAt, now);

          if (Array.isArray(body.instanceIds) && body.instanceIds.length > 0) {
            // Exclusive assignment lock: only assign unassigned windows (never steal from another client group!)
            const assignStmt = db.prepare('UPDATE instances SET group_id = ? WHERE id = ? AND group_id IS NULL');
            for (const instId of body.instanceIds) {
              assignStmt.run(id, String(instId));
            }
          }
          broadcastAgentDemand();
          broadcastAdminState();
          return sendJson(res, 201, { id, code, group: formatGroupForClient(getGroupById(id), now) });
        }

        const groupMatch = pathname.match(/^\/api\/admin\/groups\/([^/]+)$/);
        if (groupMatch) {
          const groupId = decodeURIComponent(groupMatch[1]);
          const group = getGroupById(groupId);
          if (!group) return sendJson(res, 404, { error: 'Client group not found' });

          if (method === 'DELETE') {
            db.prepare('DELETE FROM groups WHERE id = ?').run(groupId);
            clearControlExpiryTimer(groupId);
            closeControlWsForGroup(groupId);
            broadcastGroupUpdate(groupId);
            return sendJson(res, 200, { ok: true });
          }

          if (method === 'PATCH') {
            const body = await readJson(req);
            const now = Date.now();
            let status = effectiveStatus(group, now);
            let remainingSec = computeRemainingSec(group, now);
            let durationSec = group.duration_sec;
            let lastResumedAt = group.last_resumed_at;
            let endsAt = group.ends_at || (group.last_resumed_at ? group.last_resumed_at + remainingSec * 1000 : now + remainingSec * 1000);
            let clientName = group.client_name;
            let notes = group.notes;
            let privacyMode = group.privacy_mode;
            let allowControl = group.allow_control;
            let controlExpiresAt = group.control_expires_at ?? null;
            let controlRequestAt = group.control_request_at ?? null;
            let controlRequestNote = group.control_request_note ?? '';
            let code = group.code;
            let notifyDenied = false;

            if (body.controlAction === 'approve') {
              const minsRaw = Number(body.controlMinutes);
              const mins = Number.isFinite(minsRaw) ? Math.min(120, Math.max(0.01, minsRaw)) : 10;
              allowControl = 1;
              controlExpiresAt = now + Math.round(mins * 60_000);
              controlRequestAt = null;
              controlRequestNote = '';
            } else if (body.controlAction === 'deny') {
              controlRequestAt = null;
              controlRequestNote = '';
              notifyDenied = true;
            } else if (body.controlAction === 'revoke') {
              allowControl = 0;
              controlExpiresAt = null;
              controlRequestAt = null;
              controlRequestNote = '';
            } else if (typeof body.allowControl === 'boolean') {
              allowControl = body.allowControl ? 1 : 0;
              if (body.allowControl) {
                const minsRaw = body.controlMinutes !== undefined && body.controlMinutes !== null && body.controlMinutes !== ''
                  ? Number(body.controlMinutes)
                  : null;
                controlExpiresAt = minsRaw !== null && Number.isFinite(minsRaw) && minsRaw > 0
                  ? now + Math.round(Math.min(120, Math.max(0.01, minsRaw)) * 60_000)
                  : null;
                controlRequestAt = null;
                controlRequestNote = '';
              } else {
                controlExpiresAt = null;
                controlRequestAt = null;
                controlRequestNote = '';
              }
            }

            if (typeof body.clientName === 'string' && body.clientName.trim()) {
              clientName = body.clientName.trim().slice(0, 80);
            }
            if (typeof body.notes === 'string') {
              notes = body.notes.trim().slice(0, 300);
            }
            if (typeof body.privacyMode === 'boolean') {
              privacyMode = body.privacyMode ? 1 : 0;
            }
            if (body.endsAt !== undefined && body.endsAt !== null && body.endsAt !== '') {
              const parsedEndsAt = typeof body.endsAt === 'number' ? body.endsAt : Date.parse(String(body.endsAt));
              if (!Number.isFinite(parsedEndsAt)) {
                return sendJson(res, 400, { error: 'Invalid end date & time.' });
              }
              endsAt = Math.round(parsedEndsAt);
              if (endsAt <= now) {
                status = 'COMPLETED';
                remainingSec = 0;
                lastResumedAt = null;
              } else {
                status = 'RUNNING';
                remainingSec = Math.max(1, Math.floor((endsAt - now) / 1000));
                durationSec = Math.max(durationSec, remainingSec);
                lastResumedAt = now;
              }
            } else if (typeof body.addMinutes === 'number' && Number.isFinite(body.addMinutes) && body.addMinutes !== 0) {
              const deltaMs = Math.round(body.addMinutes * 60) * 1000;
              const baseEnd = status === 'COMPLETED' ? now : Math.max(now, endsAt);
              endsAt = baseEnd + deltaMs;
              if (endsAt <= now) {
                status = 'COMPLETED';
                remainingSec = 0;
                lastResumedAt = null;
              } else {
                status = 'RUNNING';
                remainingSec = Math.max(1, Math.floor((endsAt - now) / 1000));
                if (deltaMs > 0) durationSec += Math.round(deltaMs / 1000);
                lastResumedAt = now;
              }
            }
            if (body.action === 'complete') {
              status = 'COMPLETED';
              remainingSec = 0;
              endsAt = now;
              lastResumedAt = null;
            } else if (body.action === 'regenerate_code') {
              code = generateAccessCode();
              while (getGroupByCode(code)) code = generateAccessCode();
            }

            db.prepare(`
              UPDATE groups
              SET code = ?, client_name = ?, notes = ?, status = ?, duration_sec = ?, remaining_sec = ?, last_resumed_at = ?, ends_at = ?, privacy_mode = ?, allow_control = ?, control_expires_at = ?, control_request_at = ?, control_request_note = ?
              WHERE id = ?
            `).run(
              code,
              clientName,
              notes,
              status,
              durationSec,
              remainingSec,
              lastResumedAt,
              endsAt,
              privacyMode,
              allowControl,
              controlExpiresAt,
              controlRequestAt,
              controlRequestNote,
              groupId
            );

            if (allowControl && controlExpiresAt) {
              scheduleControlExpiry(groupId, controlExpiresAt);
            } else {
              clearControlExpiryTimer(groupId);
              if (!allowControl) closeControlWsForGroup(groupId);
            }
            if (notifyDenied) {
              for (const v of viewers.values()) {
                if (v.groupId === groupId && v.res) {
                  sendSse(v.res, 'control_denied', { groupId });
                }
              }
            }

            if (Array.isArray(body.instanceIds)) {
              const desired = new Set(body.instanceIds.map(String));
              // Unassign any instance currently in this group that is no longer selected
              const current = listInstancesForGroup(groupId);
              for (const inst of current) {
                if (!desired.has(inst.id)) {
                  db.prepare('UPDATE instances SET group_id = NULL WHERE id = ?').run(inst.id);
                  closeMjpegForInstance(inst.id);
                }
              }
              // Exclusive lock: only assign unassigned instances (or ones already in this group) — NEVER steal another client's window!
              const assignStmt = db.prepare('UPDATE instances SET group_id = ? WHERE id = ? AND (group_id IS NULL OR group_id = ?)');
              for (const instId of desired) {
                assignStmt.run(groupId, instId, groupId);
              }
              // Clean up any offline unlinked ghosts right away
              purgeInvalidAndStaleInstances();
            }

            // If code changed, close old SSE viewers on old code
            if (code !== group.code) {
              for (const [vid, v] of viewers.entries()) {
                if (v.groupId === groupId) {
                  sendSse(v.res, 'code_revoked', { reason: 'regenerated' });
                  v.res.end();
                  viewers.delete(vid);
                }
              }
            }

            broadcastGroupUpdate(groupId);
            return sendJson(res, 200, { ok: true, group: formatGroupForClient(getGroupById(groupId), now) });
          }
        }

        const instMatch = pathname.match(/^\/api\/admin\/instances\/([^/]+)$/);
        if (instMatch) {
          const instId = decodeURIComponent(instMatch[1]);
          const inst = db.prepare('SELECT * FROM instances WHERE id = ?').get(instId);
          if (!inst) return sendJson(res, 404, { error: 'Instance not found' });

          if (method === 'DELETE') {
            const oldGroupId = inst.group_id;
            db.prepare('DELETE FROM instances WHERE id = ?').run(instId);
            frames.delete(instId);
            if (oldGroupId) broadcastGroupUpdate(oldGroupId);
            else {
              broadcastAgentDemand();
              broadcastAdminState();
            }
            return sendJson(res, 200, { ok: true });
          }

          if (method === 'PATCH') {
            const body = await readJson(req);
            const oldGroupId = inst.group_id;
            const label = typeof body.label === 'string' && body.label.trim() ? body.label.trim().slice(0, 60) : inst.label;
            const privacyMode = typeof body.privacyMode === 'boolean' ? (body.privacyMode ? 1 : 0) : inst.privacy_mode;
            let groupId = inst.group_id;
            if (body.groupId === null || body.groupId === '') {
              groupId = null;
            } else if (typeof body.groupId === 'string') {
              if (!getGroupById(body.groupId)) return sendJson(res, 400, { error: 'Target group not found' });
              groupId = body.groupId;
            }
            db.prepare('UPDATE instances SET label = ?, group_id = ?, privacy_mode = ? WHERE id = ?').run(
              label,
              groupId,
              privacyMode,
              instId
            );
            if (privacyMode) closeMjpegForInstance(instId);
            if (oldGroupId && oldGroupId !== groupId) broadcastGroupUpdate(oldGroupId);
            if (groupId) broadcastGroupUpdate(groupId);
            else {
              broadcastAgentDemand();
              broadcastAdminState();
            }
            return sendJson(res, 200, { ok: true });
          }
        }

        // ---------------- ADMIN CATALOG (CATEGORIES & PRODUCTS) ----------------
        if (method === 'GET' && pathname === '/api/admin/catalog') {
          return sendJson(res, 200, buildCatalog());
        }

        if (method === 'POST' && pathname === '/api/admin/categories') {
          const body = await readJson(req);
          const name = String(body.name || '').trim().slice(0, 48);
          if (!name) return sendJson(res, 400, { error: 'Category name is required.' });
          const existing = db.prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(?)').get(name);
          if (existing) return sendJson(res, 409, { error: 'Category already exists.' });
          const id = crypto.randomUUID();
          db.prepare('INSERT INTO categories (id, name, created_at) VALUES (?, ?, ?)').run(id, name, Date.now());
          return sendJson(res, 201, { id, name, catalog: buildCatalog() });
        }

        const catMatch = pathname.match(/^\/api\/admin\/categories\/([^/]+)$/);
        if (catMatch && method === 'DELETE') {
          const catId = decodeURIComponent(catMatch[1]);
          db.prepare('DELETE FROM categories WHERE id = ?').run(catId);
          return sendJson(res, 200, { ok: true, catalog: buildCatalog() });
        }

        if (method === 'POST' && pathname === '/api/admin/products') {
          const body = await readJson(req, 2 * 1024 * 1024);
          const title = String(body.title || '').trim().slice(0, 80);
          const price = Number(body.price);
          const origRaw = body.originalPrice !== undefined && body.originalPrice !== null && body.originalPrice !== '' ? Number(body.originalPrice) : null;
          const stock = Math.max(0, Math.floor(Number(body.stock) || 0));
          const categoryId = body.categoryId ? String(body.categoryId) : null;
          const imageUrl = sanitizeImageUrl(body.imageUrl);
          const description = String(body.description || '').trim().slice(0, 2000);
          if (!title) return sendJson(res, 400, { error: 'Product title is required.' });
          if (!Number.isFinite(price) || price < 0) return sendJson(res, 400, { error: 'Valid price is required.' });
          const originalPrice = Number.isFinite(origRaw) && origRaw > price ? origRaw : null;
          if (categoryId && !db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)) {
            return sendJson(res, 400, { error: 'Selected category not found.' });
          }
          const id = crypto.randomUUID();
          db.prepare(
            `INSERT INTO products (id, category_id, title, price, original_price, stock, image_url, description, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(id, categoryId, title, price, originalPrice, stock, imageUrl, description, Date.now());
          return sendJson(res, 201, { id, catalog: buildCatalog() });
        }

        const prodMatch = pathname.match(/^\/api\/admin\/products\/([^/]+)$/);
        if (prodMatch) {
          const prodId = decodeURIComponent(prodMatch[1]);
          const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(prodId);
          if (!existing) return sendJson(res, 404, { error: 'Product not found.' });

          if (method === 'DELETE') {
            db.prepare('DELETE FROM products WHERE id = ?').run(prodId);
            return sendJson(res, 200, { ok: true, catalog: buildCatalog() });
          }

          if (method === 'PATCH') {
            const body = await readJson(req, 2 * 1024 * 1024);
            const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 80) : existing.title;
            const price = body.price !== undefined && Number.isFinite(Number(body.price)) && Number(body.price) >= 0 ? Number(body.price) : existing.price;
            let originalPrice = existing.original_price;
            if (body.originalPrice !== undefined) {
              const r = body.originalPrice === null || body.originalPrice === '' ? null : Number(body.originalPrice);
              originalPrice = Number.isFinite(r) && r > price ? r : null;
            }
            const stock = body.stock !== undefined ? Math.max(0, Math.floor(Number(body.stock) || 0)) : existing.stock;
            const categoryId = body.categoryId === '' || body.categoryId === null ? null : body.categoryId !== undefined ? String(body.categoryId) : existing.category_id;
            const imageUrl = body.imageUrl !== undefined ? sanitizeImageUrl(body.imageUrl) : existing.image_url;
            const description = body.description !== undefined ? String(body.description || '').trim().slice(0, 2000) : existing.description;
            db.prepare(
              `UPDATE products SET category_id = ?, title = ?, price = ?, original_price = ?, stock = ?, image_url = ?, description = ? WHERE id = ?`
            ).run(categoryId, title, price, originalPrice, stock, imageUrl, description, prodId);
            return sendJson(res, 200, { ok: true, catalog: buildCatalog() });
          }
        }

        // ---------------- ADMIN PILOTING SERVICES ----------------
        if (method === 'POST' && pathname === '/api/admin/services') {
          const body = await readJson(req, 2 * 1024 * 1024);
          const title = String(body.title || '').trim().slice(0, 80);
          const imageUrl = sanitizeImageUrl(body.imageUrl);
          const description = String(body.description || '').trim().slice(0, 2000);
          const sideNote = String(body.sideNote || '').trim().slice(0, 1200);
          if (!title) return sendJson(res, 400, { error: 'Game / service name is required.' });
          const id = crypto.randomUUID();
          db.prepare(
            `INSERT INTO services (id, title, image_url, description, side_note, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`
          ).run(id, title, imageUrl, description, sideNote, Date.now());
          return sendJson(res, 201, { id, catalog: buildCatalog() });
        }

        const svcMatch = pathname.match(/^\/api\/admin\/services\/([^/]+)$/);
        if (svcMatch) {
          const svcId = decodeURIComponent(svcMatch[1]);
          const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(svcId);
          if (!existing) return sendJson(res, 404, { error: 'Service not found.' });

          if (method === 'DELETE') {
            db.prepare('DELETE FROM services WHERE id = ?').run(svcId);
            return sendJson(res, 200, { ok: true, catalog: buildCatalog() });
          }

          if (method === 'PATCH') {
            const body = await readJson(req, 2 * 1024 * 1024);
            const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 80) : existing.title;
            const imageUrl = body.imageUrl !== undefined ? sanitizeImageUrl(body.imageUrl) : existing.image_url;
            const description = body.description !== undefined ? String(body.description || '').trim().slice(0, 2000) : existing.description;
            const sideNote = body.sideNote !== undefined ? String(body.sideNote || '').trim().slice(0, 1200) : existing.side_note;
            db.prepare(
              'UPDATE services SET title = ?, image_url = ?, description = ?, side_note = ? WHERE id = ?'
            ).run(title, imageUrl, description, sideNote, svcId);
            return sendJson(res, 200, { ok: true, catalog: buildCatalog() });
          }
        }

        // ---------------- ADMIN CLIENT CHAT ----------------
        if (method === 'GET' && pathname === '/api/admin/chat/threads') {
          return sendJson(res, 200, { threads: buildAdminChatThreads() });
        }

        const chatReadMatch = pathname.match(/^\/api\/admin\/chat\/([^/]+)\/read$/);
        if (chatReadMatch && method === 'POST') {
          const groupId = decodeURIComponent(chatReadMatch[1]);
          if (!getGroupById(groupId)) return sendJson(res, 404, { error: 'Client group not found.' });
          db.prepare("UPDATE chat_messages SET read_by_admin = 1 WHERE group_id = ? AND sender = 'client' AND read_by_admin = 0").run(groupId);
          broadcastChatRead(groupId, 'admin');
          broadcastAdminState();
          return sendJson(res, 200, { ok: true });
        }

        const chatGroupMatch = pathname.match(/^\/api\/admin\/chat\/([^/]+)$/);
        if (chatGroupMatch) {
          const groupId = decodeURIComponent(chatGroupMatch[1]);
          const group = getGroupById(groupId);
          if (!group) return sendJson(res, 404, { error: 'Client group not found.' });

          if (method === 'GET') {
            return sendJson(res, 200, {
              groupId,
              clientName: group.client_name,
              code: group.code,
              messages: listChatMessages(groupId),
            });
          }

          if (method === 'POST') {
            const body = await readJson(req);
            const text = String(body.body || '').trim().slice(0, 1000);
            if (!text) return sendJson(res, 400, { error: 'Message cannot be empty.' });
            const now = Date.now();
            const id = crypto.randomUUID();
            db.prepare(
              `INSERT INTO chat_messages (id, group_id, sender, body, read_by_admin, read_by_client, created_at)
               VALUES (?, ?, 'admin', ?, 1, 0, ?)`
            ).run(id, groupId, text, now);
            const message = {
              id,
              groupId,
              clientName: group.client_name,
              sender: 'admin',
              body: text,
              readByAdmin: true,
              readByClient: false,
              createdAt: now,
            };
            broadcastChatMessage(groupId, message);
            broadcastAdminState();
            return sendJson(res, 201, { ok: true, message });
          }
        }

        // ---------------- ADMIN OWNER CONTACT LINKS ----------------
        if (method === 'POST' && pathname === '/api/admin/contacts') {
          const body = await readJson(req);
          const platform = String(body.platform || 'Other').trim().slice(0, 32) || 'Other';
          const label = String(body.label || '').trim().slice(0, 80);
          const urlVal = String(body.url || '').trim().slice(0, 300);
          if (!label || !urlVal) return sendJson(res, 400, { error: 'Label and link or handle are required.' });
          if (/^\s*javascript:/i.test(urlVal) || /^\s*data:/i.test(urlVal)) {
            return sendJson(res, 400, { error: 'Unsafe URL scheme rejected.' });
          }
          const id = crypto.randomUUID();
          db.prepare('INSERT INTO contact_links (id, platform, label, url, created_at) VALUES (?, ?, ?, ?, ?)').run(
            id,
            platform,
            label,
            urlVal,
            Date.now()
          );
          return sendJson(res, 201, { id, catalog: buildCatalog() });
        }

        const contactMatch = pathname.match(/^\/api\/admin\/contacts\/([^/]+)$/);
        if (contactMatch) {
          const cid = decodeURIComponent(contactMatch[1]);
          const existing = db.prepare('SELECT * FROM contact_links WHERE id = ?').get(cid);
          if (!existing) return sendJson(res, 404, { error: 'Contact link not found.' });
          if (method === 'DELETE') {
            db.prepare('DELETE FROM contact_links WHERE id = ?').run(cid);
            return sendJson(res, 200, { ok: true, catalog: buildCatalog() });
          }
          if (method === 'PATCH') {
            const body = await readJson(req);
            const platform = typeof body.platform === 'string' && body.platform.trim() ? body.platform.trim().slice(0, 32) : existing.platform;
            const label = typeof body.label === 'string' && body.label.trim() ? body.label.trim().slice(0, 80) : existing.label;
            const urlVal = typeof body.url === 'string' && body.url.trim() ? body.url.trim().slice(0, 300) : existing.url;
            if (/^\s*javascript:/i.test(urlVal) || /^\s*data:/i.test(urlVal)) {
              return sendJson(res, 400, { error: 'Unsafe URL scheme rejected.' });
            }
            db.prepare('UPDATE contact_links SET platform = ?, label = ?, url = ? WHERE id = ?').run(platform, label, urlVal, cid);
            return sendJson(res, 200, { ok: true, catalog: buildCatalog() });
          }
        }
      }

      // ---------------- AGENT API ----------------
      if (pathname.startsWith('/api/agent/')) {
        if (!requireAgent(req)) {
          return sendJson(res, 401, { error: 'Unauthorized agent request' });
        }

        if (method === 'GET' && pathname === '/api/agent/script') {
          const scriptPath = path.join(__dirname, 'agent.py');
          if (!fs.existsSync(scriptPath)) return sendJson(res, 404, { error: 'agent.py not found' });
          res.writeHead(200, { 'Content-Type': 'text/x-python; charset=utf-8', 'Cache-Control': 'no-store' });
          fs.createReadStream(scriptPath).pipe(res);
          return;
        }

        if (method === 'GET' && pathname === '/api/agent/poll') {
          req.socket?.setNoDelay?.(true);
          const machineId = String(url.searchParams.get('machineId') || req.headers['x-machine-id'] || 'PC-1')
            .trim()
            .replace(/[^A-Za-z0-9._-]/g, '-')
            .slice(0, 40) || 'PC-1';
          const queued = agentCommands.get(machineId);
          if (queued && queued.length > 0) {
            agentCommands.delete(machineId);
            return sendJson(res, 200, { ok: true, commands: queued });
          }
          let waiters = agentPollWaiters.get(machineId);
          if (!waiters) {
            waiters = new Set();
            agentPollWaiters.set(machineId, waiters);
          }
          const waiter = {
            res,
            timer: setTimeout(() => {
              waiters.delete(waiter);
              if (waiters.size === 0) agentPollWaiters.delete(machineId);
              if (!res.writableEnded) sendJson(res, 200, { ok: true, commands: [] });
            }, 22_000),
          };
          waiters.add(waiter);
          req.on('close', () => {
            clearTimeout(waiter.timer);
            waiters.delete(waiter);
            if (waiters.size === 0) agentPollWaiters.delete(machineId);
          });
          return;
        }

        if (method === 'GET' && pathname === '/api/agent/events') {
          openSse(res, req);
          agentStreams.add(res);
          sendSse(res, 'demand', { demand: computeDemandMap(), serverNowMs: Date.now() });
          req.on('close', () => agentStreams.delete(res));
          return;
        }

        if (method === 'GET' && pathname === '/api/agent/demand') {
          return sendJson(res, 200, { demand: computeDemandMap(), serverNowMs: Date.now() });
        }

        if (method === 'POST' && pathname === '/api/agent/heartbeat') {
          const body = await readJson(req);
          const list = Array.isArray(body.instances) ? body.instances : [];
          const machineId = String(body.machineId || req.headers['x-machine-id'] || 'PC-1')
            .trim()
            .replace(/[^A-Za-z0-9._-]/g, '-')
            .slice(0, 40) || 'PC-1';
          const now = Date.now();
          agentHeartbeats.set(machineId, now);
          machineLastSeen.set(machineId, now);

          const seenCanonicalIds = new Set();
          const affectedGroups = new Set();
          const findByAgentIdStmt = db.prepare('SELECT * FROM instances WHERE agent_id = ? OR id = ?');
          const findOfflineByAccountKeyStmt = db.prepare(
            'SELECT * FROM instances WHERE account_key = ? AND is_online = 0 ORDER BY (group_id IS NOT NULL) DESC, last_seen_at DESC LIMIT 1'
          );
          const insertStmt = db.prepare(`
            INSERT INTO instances (id, agent_id, machine_id, account_key, account_username, hwnd, pid, process_name, window_title, label, group_id, privacy_mode, is_online, last_seen_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, 1, ?)
          `);
          const updateStmt = db.prepare(`
            UPDATE instances
            SET agent_id = ?,
                machine_id = ?,
                account_key = COALESCE(?, account_key),
                account_username = COALESCE(?, account_username),
                hwnd = ?,
                pid = ?,
                process_name = ?,
                window_title = ?,
                label = CASE WHEN (? IS NOT NULL AND (label = 'Roblox' OR label = process_name)) THEN ? ELSE label END,
                is_online = 1,
                last_seen_at = ?
            WHERE id = ?
          `);

          // Pass 1: Match windows that already belong to an existing row (same agent_id)
          const unmatched = [];
          for (const item of list) {
            const rawId = String(item.id || '').trim();
            if (!rawId) continue;
            const agentId = rawId;
            const hwnd = Number.isFinite(Number(item.hwnd)) ? Number(item.hwnd) : null;
            const pid = Number.isFinite(Number(item.pid)) ? Number(item.pid) : null;
            const processName = String(item.processName || 'Unknown').slice(0, 80);
            const windowTitle = String(item.windowTitle || 'Untitled Window').slice(0, 160);
            const accountKey = item.accountKey ? String(item.accountKey).trim().slice(0, 80) : null;
            const accountUsername = item.accountUsername ? String(item.accountUsername).trim().slice(0, 40) : null;

            const hay = `${processName} ${windowTitle}`.toLowerCase();
            if (INVALID_WINDOW_PATTERNS.some((p) => hay.includes(p))) continue;

            const existing = findByAgentIdStmt.get(agentId, agentId);
            if (existing) {
              if (existing.account_key && accountKey && existing.account_key !== accountKey && existing.group_id) {
                const oldGid = existing.group_id;
                db.prepare('UPDATE instances SET group_id = NULL, account_key = ?, account_username = ? WHERE id = ?').run(
                  accountKey,
                  accountUsername,
                  existing.id
                );
                closeMjpegForInstance(existing.id);
                affectedGroups.add(oldGid);
              }
              seenCanonicalIds.add(existing.id);
              updateStmt.run(
                agentId,
                machineId,
                accountKey,
                accountUsername,
                hwnd,
                pid,
                processName,
                windowTitle,
                accountUsername,
                accountUsername,
                now,
                existing.id
              );
              if ((!existing.is_online || (accountUsername && existing.label !== accountUsername)) && existing.group_id) {
                affectedGroups.add(existing.group_id);
              }
            } else {
              unmatched.push({ agentId, hwnd, pid, processName, windowTitle, accountKey, accountUsername, label: item.label });
            }
          }

          // Mark missing online instances offline STRICTLY for THIS machineId (never touches other PCs!)
          const currentlyOnline = db.prepare('SELECT id, group_id FROM instances WHERE is_online = 1 AND machine_id = ?').all(machineId);
          const offlineStmt = db.prepare('UPDATE instances SET is_online = 0 WHERE id = ?');
          for (const row of currentlyOnline) {
            if (!seenCanonicalIds.has(row.id)) {
              offlineStmt.run(row.id);
              if (row.group_id) affectedGroups.add(row.group_id);
            }
          }

          // Pass 2: STRICT Auto-Rebind ONLY on EXACT account_key match (even across PCs if you move an account!)
          for (const item of unmatched) {
            let rebound = null;
            if (item.accountKey) {
              const byKey = findOfflineByAccountKeyStmt.get(item.accountKey);
              if (byKey && !seenCanonicalIds.has(byKey.id)) rebound = byKey;
            }

            if (rebound) {
              seenCanonicalIds.add(rebound.id);
              updateStmt.run(
                item.agentId,
                machineId,
                item.accountKey,
                item.accountUsername,
                item.hwnd,
                item.pid,
                item.processName,
                item.windowTitle,
                item.accountUsername,
                item.accountUsername,
                now,
                rebound.id
              );
              if (rebound.group_id) affectedGroups.add(rebound.group_id);
            } else {
              const defaultLabel = String(item.accountUsername || item.label || item.windowTitle || item.processName).slice(0, 60);
              seenCanonicalIds.add(item.agentId);
              insertStmt.run(
                item.agentId,
                item.agentId,
                machineId,
                item.accountKey,
                item.accountUsername,
                item.hwnd,
                item.pid,
                item.processName,
                item.windowTitle,
                defaultLabel,
                now
              );
            }
          }

          purgeInvalidAndStaleInstances();

          for (const gid of affectedGroups) {
            broadcastGroupUpdate(gid);
          }
          broadcastAdminState();
          const pendingCommands = agentCommands.get(machineId) || [];
          agentCommands.delete(machineId);
          return sendJson(res, 200, { ok: true, machineId, demand: computeDemandMap(now), commands: pendingCommands, serverNowMs: now });
        }

        if (method === 'POST' && pathname.startsWith('/api/agent/frame/')) {
          const reportedId = decodeURIComponent(pathname.slice('/api/agent/frame/'.length));
          const inst = db.prepare('SELECT id, group_id, privacy_mode FROM instances WHERE agent_id = ? OR id = ?').get(reportedId, reportedId);
          if (!inst) return sendJson(res, 404, { error: 'Unknown instance' });
          const instanceId = inst.id;

          const mime = String(req.headers['content-type'] || 'image/jpeg').split(';')[0].trim();
          if (!['image/webp', 'image/jpeg', 'image/png'].includes(mime)) {
            return sendJson(res, 415, { error: 'Unsupported image format' });
          }
          const buf = await readBody(req, 3 * 1024 * 1024);
          if (!buf.length) return sendJson(res, 400, { error: 'Empty frame' });

          const width = Number(req.headers['x-frame-width']) || 1280;
          const height = Number(req.headers['x-frame-height']) || 720;
          const now = Date.now();
          const frameObj = { buf, mime, updatedAt: now, width, height };
          frames.set(instanceId, frameObj);
          const measuredFps = recordAndMeasureFps(instanceId, now);
          db.prepare('UPDATE instances SET last_frame_at = ?, frame_mime = ?, frame_width = ?, frame_height = ? WHERE id = ?')
            .run(now, mime, width, height, instanceId);

          broadcastFrameUpdate(instanceId, frameObj, measuredFps);
          return sendJson(res, 200, { ok: true, updatedAt: now, measuredFps });
        }
      }

      // ---------------- STATIC ROUTES ----------------
      if (method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
        return serveStatic(res, 'index.html', req);
      }
      if (method === 'GET' && (pathname === '/admin' || pathname === '/admin.html')) {
        return serveStatic(res, 'admin.html', req);
      }
      if (method === 'GET' && pathname.startsWith('/v/')) {
        return serveStatic(res, 'index.html', req);
      }
      if (method === 'GET') {
        return serveStatic(res, pathname.replace(/^\/+/, ''), req);
      }

      sendJson(res, 405, { error: 'Method not allowed' });
    } catch (err) {
      if (err?.code === 'ECONNRESET' || err?.message === 'aborted' || req.aborted || res.destroyed) {
        return;
      }
      const status = err?.status || 500;
      if (status >= 500) console.error('[Server Error]', err);
      if (!res.headersSent && !res.writableEnded && !res.destroyed) {
        sendJson(res, status, { error: status >= 500 ? 'Internal server error' : err.message });
      }
    }
  });

  function close() {
    isClosed = true;
    clearInterval(housekeepingTimer);
    for (const t of controlExpiryTimers.values()) clearTimeout(t);
    controlExpiryTimers.clear();
    for (const v of viewers.values()) v.res?.end?.();
    for (const set of mjpegStreams.values()) {
      for (const entry of set) entry.res.end();
    }
    for (const r of adminStreams) r.end();
    for (const r of agentStreams) r.end();
    for (const r of publicStreams) r.end();
    for (const s of agentWsSockets.values()) s.destroy();
    for (const s of clientWsSockets) s.destroy();
    viewers.clear();
    mjpegStreams.clear();
    adminStreams.clear();
    agentStreams.clear();
    publicStreams.clear();
    agentWsSockets.clear();
    clientWsSockets.clear();
    clientWsByGroup.clear();
    db.close();
    return new Promise((resolve) => server.close(resolve));
  }

  server.on('upgrade', (req, socket) => {
    try {
      const u = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (u.pathname !== '/ws/control') {
        socket.end('HTTP/1.1 404 Not Found\r\n\r\n');
        return;
      }
      const wsKey = req.headers['sec-websocket-key'];
      if (!wsKey) {
        socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
        return;
      }
      const role = u.searchParams.get('role') || 'client';
      if (role === 'agent') {
        const token = String(req.headers['x-agent-token'] || u.searchParams.get('token') || '');
        if (!safeEqual(token, secrets.agentToken)) {
          socket.end('HTTP/1.1 401 Unauthorized\r\n\r\n');
          return;
        }
        const machineId =
          String(u.searchParams.get('machineId') || req.headers['x-machine-id'] || 'PC-1')
            .trim()
            .replace(/[^A-Za-z0-9._-]/g, '-')
            .slice(0, 40) || 'PC-1';
        const accept = crypto
          .createHash('sha1')
          .update(`${wsKey}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
          .digest('base64');
        socket.setNoDelay(true);
        socket.write(
          `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`
        );
        const prev = agentWsSockets.get(machineId);
        if (prev && prev !== socket) prev.destroy();
        agentWsSockets.set(machineId, socket);
        const queued = agentCommands.get(machineId);
        if (queued && queued.length > 0) {
          agentCommands.delete(machineId);
          for (const c of queued) wsSendJson(socket, c);
        }
        const pingTimer = setInterval(() => {
          if (!socket.destroyed && socket.writable) {
            try {
              socket.write(wsEncodeFrame(0x9, Buffer.alloc(0)));
            } catch {}
          }
        }, 20_000);
        attachWsParser(
          socket,
          () => {},
          () => {
            clearInterval(pingTimer);
            if (agentWsSockets.get(machineId) === socket) agentWsSockets.delete(machineId);
          }
        );
        return;
      }

      // Client WebSocket control channel (multi-client allowed; agent multiplexes per-HWND cleanly)
      const code = String(u.searchParams.get('code') || '').trim().toUpperCase();
      const instanceId = String(u.searchParams.get('instanceId') || '').trim();
      const group = getGroupByCode(code);
      const nowWs = Date.now();
      if (!group || !hasActiveControl(group, nowWs) || effectiveStatus(group, nowWs) === 'COMPLETED') {
        socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
        return;
      }
      const inst = db
        .prepare('SELECT id, hwnd, machine_id, group_id, is_online, privacy_mode FROM instances WHERE id = ?')
        .get(instanceId);
      if (!inst || inst.group_id !== group.id || inst.privacy_mode || !inst.is_online) {
        socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
        return;
      }
      const accept = crypto
        .createHash('sha1')
        .update(`${wsKey}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
        .digest('base64');
      socket.setNoDelay(true);
      socket.write(
        `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`
      );
      let cachedMachineId = inst.machine_id || 'PC-1';
      clientWsSockets.add(socket);
      let groupWsSet = clientWsByGroup.get(group.id);
      if (!groupWsSet) {
        groupWsSet = new Set();
        clientWsByGroup.set(group.id, groupWsSet);
      }
      groupWsSet.add(socket);
      let lastAuthCheckAt = Date.now();
      let cachedHwnd = inst.hwnd;
      let cachedAllowed = true;

      const pingTimer = setInterval(() => {
        if (!socket.destroyed && socket.writable) {
          try {
            socket.write(wsEncodeFrame(0x9, Buffer.alloc(0)));
          } catch {}
        }
      }, 25_000);

      attachWsParser(
        socket,
        (text) => {
          const now = Date.now();
          if (now - lastAuthCheckAt > 1500) {
            lastAuthCheckAt = now;
            const g = getGroupByCode(code);
            const cur = g
              ? db.prepare('SELECT hwnd, machine_id, group_id, is_online, privacy_mode FROM instances WHERE id = ?').get(instanceId)
              : null;
            cachedAllowed = Boolean(
              g && hasActiveControl(g, now) && effectiveStatus(g, now) !== 'COMPLETED' && cur && cur.group_id === g.id && !cur.privacy_mode && cur.is_online
            );
            if (cur) {
              cachedHwnd = cur.hwnd;
              cachedMachineId = cur.machine_id || 'PC-1';
            }
          }
          if (!cachedAllowed) {
            socket.destroy();
            return;
          }
          try {
            const ev = JSON.parse(text);
            const cmd = {
              id: crypto.randomUUID(),
              machineId: cachedMachineId,
              hwnd: cachedHwnd,
              type: String(ev.type || 'click').slice(0, 16),
              x: Math.max(0, Math.min(1, Number(ev.x) || 0)),
              y: Math.max(0, Math.min(1, Number(ev.y) || 0)),
              dx: Math.max(-400, Math.min(400, Math.round(Number(ev.dx) || 0))),
              dy: Math.max(-400, Math.min(400, Math.round(Number(ev.dy) || 0))),
              button: String(ev.button || 'left').slice(0, 8),
              deltaY: Number(ev.deltaY) || 0,
              key: String(ev.key || '').slice(0, 24),
              code: String(ev.code || '').slice(0, 24),
              action: String(ev.action || 'press').slice(0, 8),
            };
            dispatchInputCommand(cachedMachineId, cmd);
          } catch {
            // ignore malformed frame
          }
        },
        () => {
          clearInterval(pingTimer);
          clientWsSockets.delete(socket);
          const s = clientWsByGroup.get(group.id);
          if (s) {
            s.delete(socket);
            if (s.size === 0) clientWsByGroup.delete(group.id);
          }
        }
      );
    } catch {
      try {
        socket.destroy();
      } catch {}
    }
  });

  return { server, db, secrets, close, computeDemandMap, checkAgentOfflineCleanup };
}

// Run directly when executed as main module
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const port = Number(process.env.PORT || 3080);
  const isCloud = Boolean(
    process.env.PORT ||
      process.env.RENDER ||
      process.env.RAILWAY_ENVIRONMENT ||
      process.env.FLY_APP_NAME ||
      process.env.NODE_ENV === 'production'
  );
  const host = process.env.HOST || (isCloud ? '0.0.0.0' : '127.0.0.1');
  const { server, secrets, close } = createPilotServer();

  const shutdown = (signal) => {
    console.log(`\n[Server] Received ${signal}, shutting down cleanly...`);
    close().finally(() => process.exit(0));
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  server.listen(port, host, () => {
    const displayHost = host === '0.0.0.0' ? 'localhost' : host;
    const usingEnvSecrets = Boolean(process.env.ADMIN_TOKEN && process.env.AGENT_TOKEN);
    console.log('');
    console.log('=======================================================');
    console.log('  Clover Hub Pilot — Server Running');
    console.log('=======================================================');
    console.log(`  Listening     : http://${host}:${port}`);
    console.log(`  Client Portal : http://${displayHost}:${port}/`);
    console.log(`  Admin Panel   : http://${displayHost}:${port}/admin`);
    if (usingEnvSecrets) {
      console.log('  Tokens        : Loaded from ADMIN_TOKEN / AGENT_TOKEN env vars');
    } else {
      console.log(`  Admin Token   : ${secrets.adminToken}`);
      console.log(`  Agent Token   : ${secrets.agentToken}`);
      console.log('  Secrets saved : data/local-secrets.json');
    }
    console.log(`  Trust Proxy   : ${process.env.TRUST_PROXY === '1' ? 'ENABLED' : 'OFF (local mode)'}`);
    console.log('=======================================================');
    console.log('');
  });
}
