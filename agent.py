"""
Clover Hub Pilot — Windows Capture Agent
- Window-only capture via Win32 PrintWindow (never captures full desktop or overlapping windows)
- Fast parallel per-window capture + C++ OpenCV JPEG encoding for smooth 1–120 FPS streaming
- 3-Tier Viewer-Aware Engine:
    Tier 0 (Dormant)  : 0 captures, 0% capture overhead when nobody is viewing
    Tier 1 (Overview) : Multi-account grid at client-chosen FPS
    Tier 2 (Live)     : Single focused window up to 120 FPS target
"""

from __future__ import annotations

import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import ctypes
from ctypes import wintypes
import datetime
import io
import json
import os
import re
import socket
import ssl
import struct
import sys
import threading
import time
from pathlib import Path
from urllib.parse import quote, urlparse

import requests
from requests.adapters import HTTPAdapter
from PIL import Image, ImageDraw, ImageGrab, ImageStat

try:
    import cv2
    import numpy as np
    HAS_CV2 = True
except ImportError:
    HAS_CV2 = False

try:
    from windows_capture import WindowsCapture, Frame as WgcFrame, InternalCaptureControl as WgcInternalControl
    HAS_WGC = True
except Exception:
    HAS_WGC = False

try:
    import win32gui
    import win32process
    import win32ui
    HAS_WIN32 = True
    try:
        ctypes.windll.shcore.SetProcessDpiAwareness(2)
    except Exception:
        try:
            ctypes.windll.user32.SetProcessDPIAware()
        except Exception:
            pass
except ImportError:
    HAS_WIN32 = False


PW_RENDERFULLCONTENT = 0x00000002
PROCESS_QUERY_LIMITED_INFORMATION = 0x1000

if os.name == "nt":
    class _MOUSEINPUT(ctypes.Structure):
        _fields_ = [
            ("dx", wintypes.LONG),
            ("dy", wintypes.LONG),
            ("mouseData", wintypes.DWORD),
            ("dwFlags", wintypes.DWORD),
            ("time", wintypes.DWORD),
            ("dwExtraInfo", ctypes.c_size_t),
        ]

    class _KEYBDINPUT(ctypes.Structure):
        _fields_ = [
            ("wVk", wintypes.WORD),
            ("wScan", wintypes.WORD),
            ("dwFlags", wintypes.DWORD),
            ("time", wintypes.DWORD),
            ("dwExtraInfo", ctypes.c_size_t),
        ]

    class _INPUT_UNION(ctypes.Union):
        _fields_ = [("mi", _MOUSEINPUT), ("ki", _KEYBDINPUT)]

    class _INPUT(ctypes.Structure):
        _fields_ = [("type", wintypes.DWORD), ("union", _INPUT_UNION)]

    _USER32 = ctypes.WinDLL("user32", use_last_error=True)
    _USER32.SendInput.argtypes = (wintypes.UINT, ctypes.POINTER(_INPUT), ctypes.c_int)
    _USER32.SendInput.restype = wintypes.UINT
else:
    _USER32 = None
IGNORED_PROCESSES = {
    "textinputhost.exe",
    "applicationframehost.exe",
    "shellexperiencehost.exe",
    "startmenuexperiencehost.exe",
    "searchhost.exe",
    "systemsettings.exe",
    "lockapp.exe",
    "progman",
    "windowsterminal.exe",
    "cmd.exe",
    "powershell.exe",
    "pwsh.exe",
    "conhost.exe",
    "code.exe",
    "chrome.exe",
    "msedge.exe",
    "brave.exe",
    "firefox.exe",
    "opera.exe",
}
MANAGER_KEYWORDS = (
    "roblox account manager",
    "evanovarram",
    "glasspanelform",
    "clover hub pilot",
)


def get_process_name(pid: int) -> str:
    if not pid:
        return "Unknown"
    kernel32 = ctypes.windll.kernel32
    handle = kernel32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, pid)
    if not handle:
        return f"pid-{pid}"
    try:
        buf = ctypes.create_unicode_buffer(512)
        size = wintypes.DWORD(len(buf))
        if kernel32.QueryFullProcessImageNameW(handle, 0, buf, ctypes.byref(size)):
            return os.path.basename(buf.value)
        return f"pid-{pid}"
    finally:
        kernel32.CloseHandle(handle)


# Cache: pid -> (last_checked_monotonic, account_key, username)
ROBLOX_PID_CACHE: dict[int, tuple[float, str | None, str | None]] = {}
ROBLOX_UID_NAME_CACHE: dict[str, str] = {}


class FILETIME(ctypes.Structure):
    _fields_ = [("dwLowDateTime", wintypes.DWORD), ("dwHighDateTime", wintypes.DWORD)]


def get_process_start_utc(pid: int) -> float | None:
    if not pid:
        return None
    kernel32 = ctypes.windll.kernel32
    handle = kernel32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, pid)
    if not handle:
        return None
    try:
        ct, et, kt, ut = FILETIME(), FILETIME(), FILETIME(), FILETIME()
        if not kernel32.GetProcessTimes(handle, ctypes.byref(ct), ctypes.byref(et), ctypes.byref(kt), ctypes.byref(ut)):
            return None
        ft = (ct.dwHighDateTime << 32) | ct.dwLowDateTime
        # Windows FILETIME (100ns since 1601-01-01) -> Unix epoch seconds
        return (ft / 10_000_000.0) - 11_644_473_600.0
    finally:
        kernel32.CloseHandle(handle)


def resolve_roblox_username_api(user_id: str) -> str | None:
    if user_id in ROBLOX_UID_NAME_CACHE:
        return ROBLOX_UID_NAME_CACHE[user_id]
    try:
        resp = requests.get(f"https://users.roblox.com/v1/users/{user_id}", timeout=2.5)
        if resp.status_code == 200:
            name = str(resp.json().get("name") or "").strip()
            if name:
                ROBLOX_UID_NAME_CACHE[user_id] = name
                return name
    except Exception:
        pass
    return None


def parse_roblox_log_identity(log_path: Path) -> tuple[str | None, str | None]:
    try:
        txt = log_path.read_text(encoding="utf-8", errors="ignore")
    except Exception:
        return None, None
    m_uid = re.search(r"userid:(\d+)", txt, re.IGNORECASE) or re.search(r'"userId"\s*:\s*(\d+)', txt)
    m_uname = re.search(r'UserName(?:%22|")(?::|%3a)(?:%22|")([A-Za-z0-9_]{3,24})', txt, re.IGNORECASE)
    uid = m_uid.group(1) if m_uid else None
    uname = m_uname.group(1) if m_uname else None
    if uid and not uname:
        uname = resolve_roblox_username_api(uid)
    account_key = f"roblox:{uid}" if uid else (f"roblox_user:{uname.lower()}" if uname else None)
    return account_key, uname


def resolve_roblox_identities(pids: list[int]) -> dict[int, tuple[str | None, str | None]]:
    """Match running Roblox PIDs 1-to-1 with Roblox's UTC-timestamped *_Player_*_last.log files."""
    now = time.monotonic()
    result: dict[int, tuple[str | None, str | None]] = {}
    need_scan: list[int] = []

    for pid in pids:
        cached = ROBLOX_PID_CACHE.get(pid)
        # If we already resolved BOTH key and username, keep cached; otherwise re-check every 6s until player joins game
        if cached and ((cached[1] and cached[2]) or (now - cached[0] < 6.0)):
            result[pid] = (cached[1], cached[2])
        else:
            need_scan.append(pid)

    if not need_scan:
        return result

    local_app = os.environ.get("LOCALAPPDATA")
    logs_dir = Path(local_app) / "Roblox" / "logs" if local_app else None
    log_entries: list[tuple[float, Path]] = []
    if logs_dir and logs_dir.exists():
        ts_re = re.compile(r"_(\d{8}T\d{6}Z)_Player_")
        for p in sorted(logs_dir.glob("*_Player_*_last.log"), key=lambda x: x.stat().st_mtime, reverse=True)[:40]:
            if "CrashHandler" in p.name:
                continue
            m = ts_re.search(p.name)
            if not m:
                continue
            try:
                dt = datetime.datetime.strptime(m.group(1), "%Y%m%dT%H%M%SZ").replace(tzinfo=datetime.timezone.utc)
                log_entries.append((dt.timestamp(), p))
            except Exception:
                continue

    used_logs: set[Path] = set()
    for pid in need_scan:
        start_ts = get_process_start_utc(pid)
        best_path: Path | None = None
        best_diff = 999.0
        if start_ts is not None:
            for log_ts, p in log_entries:
                if p in used_logs:
                    continue
                diff = log_ts - start_ts
                # Roblox creates its Player log 0–25 seconds after process start
                if -3.0 <= diff <= 25.0 and abs(diff) < best_diff:
                    best_diff = abs(diff)
                    best_path = p
        if best_path:
            used_logs.add(best_path)
            acc_key, uname = parse_roblox_log_identity(best_path)
        else:
            acc_key, uname = None, None
        ROBLOX_PID_CACHE[pid] = (now, acc_key, uname)
        result[pid] = (acc_key, uname)

    return result


def enumerate_windows(filter_terms: list[str], include_managers: bool = False, machine_id: str = "PC-1") -> list[dict]:
    if not HAS_WIN32:
        return []
    raw_found: list[dict] = []

    def callback(hwnd, _):
        if not win32gui.IsWindowVisible(hwnd):
            return True
        title = (win32gui.GetWindowText(hwnd) or "").strip()
        if not title:
            return True
        is_minimized = bool(win32gui.IsIconic(hwnd))
        if not is_minimized:
            try:
                left, top, right, bottom = win32gui.GetWindowRect(hwnd)
            except Exception:
                return True
            w, h = right - left, bottom - top
            if w < 220 or h < 160:
                return True
        _, pid = win32process.GetWindowThreadProcessId(hwnd)
        proc = get_process_name(pid)
        if proc.lower() in IGNORED_PROCESSES:
            return True
        hay = f"{proc} {title}".lower()
        if not include_managers and any(k in hay for k in MANAGER_KEYWORDS):
            return True
        if filter_terms and not any(term in hay for term in filter_terms):
            return True
        raw_found.append(
            {
                "id": f"{machine_id}:win-{hwnd}",
                "hwnd": int(hwnd),
                "pid": int(pid),
                "processName": proc,
                "windowTitle": f"{title} (Minimized)" if is_minimized else title,
                "baseTitle": title[:50],
            }
        )
        return True

    win32gui.EnumWindows(callback, None)

    # Batch-resolve Roblox usernames & UserIds 1-to-1 by process start time
    roblox_pids = [item["pid"] for item in raw_found if "roblox" in item["processName"].lower()]
    identities = resolve_roblox_identities(roblox_pids) if roblox_pids else {}

    found: list[dict] = []
    for item in raw_found:
        acc_key, uname = identities.get(item["pid"], (None, None))
        found.append(
            {
                "id": item["id"],
                "accountKey": acc_key,
                "accountUsername": uname,
                "hwnd": item["hwnd"],
                "pid": item["pid"],
                "processName": item["processName"],
                "windowTitle": item["windowTitle"],
                "label": uname if uname else item["baseTitle"],
            }
        )
    return found


def encode_bgr_jpeg(bgr: np.ndarray, max_width: int, quality: int) -> tuple[bytes, str, int, int]:
    """Resize if needed and encode an OpenCV BGR array to JPEG bytes."""
    out_w, out_h = bgr.shape[1], bgr.shape[0]
    if max_width > 0 and out_w > max_width:
        ratio = max_width / float(out_w)
        out_w = max_width
        out_h = max(1, int(out_h * ratio))
        bgr = cv2.resize(bgr, (out_w, out_h), interpolation=cv2.INTER_LINEAR)
    ok, enc = cv2.imencode(".jpg", bgr, [int(cv2.IMWRITE_JPEG_QUALITY), max(45, min(95, quality))])
    if not ok:
        raise RuntimeError("cv2.imencode failed")
    return enc.tobytes(), "image/jpeg", out_w, out_h


def encode_fast_jpeg_bgrx(bmp_bytes: bytes, bm_w: int, bm_h: int, max_width: int, quality: int) -> tuple[bytes, str, int, int]:
    arr = np.frombuffer(bmp_bytes, dtype=np.uint8).reshape((bm_h, bm_w, 4))
    return encode_bgr_jpeg(arr[:, :, :3], max_width, quality)


def is_window_unoccluded(hwnd: int, rect: tuple[int, int, int, int]) -> bool:
    """Check if any visible, non-cloaked window overlaps hwnd above it in Z-order."""
    if win32gui.GetForegroundWindow() == hwnd:
        return True
    left, top, right, bottom = rect
    cloaked = ctypes.c_int(0)
    cur = hwnd
    try:
        while True:
            cur = win32gui.GetWindow(cur, 3)  # GW_HWNDPREV
            if not cur:
                return True
            if not win32gui.IsWindowVisible(cur) or win32gui.IsIconic(cur):
                continue
            if ctypes.windll.dwmapi.DwmGetWindowAttribute(cur, 14, ctypes.byref(cloaked), ctypes.sizeof(cloaked)) == 0 and cloaked.value:
                continue
            cl, ct, cr, cb = win32gui.GetWindowRect(cur)
            if cr <= cl or cb <= ct:
                continue
            if cr > left and cl < right and cb > top and ct < bottom:
                return False
    except Exception:
        return False


class WgcSession:
    """Persistent Windows Graphics Capture session for a single HWND (zero-flicker, works behind other windows)."""

    def __init__(self, hwnd: int):
        self.hwnd = hwnd
        self.lock = threading.Lock()
        self.latest_bgr: np.ndarray | None = None
        self.closed = False
        self.failed = False
        self.ctrl = None
        self.started_at = time.monotonic()
        self._start()

    def _start(self):
        for border in (False, None):
            try:
                cap = WindowsCapture(
                    cursor_capture=True,
                    draw_border=border,
                    minimum_update_interval=1,
                    window_hwnd=self.hwnd,
                )

                @cap.event
                def on_frame_arrived(frame: WgcFrame, control: WgcInternalControl):
                    if self.closed:
                        control.stop()
                        return
                    bgr = frame.frame_buffer[:, :, :3].copy()
                    with self.lock:
                        self.latest_bgr = bgr

                @cap.event
                def on_closed():
                    self.closed = True

                self.ctrl = cap.start_free_threaded()
                return
            except Exception:
                continue
        self.failed = True
        self.closed = True

    def get_latest(self) -> np.ndarray | None:
        with self.lock:
            return self.latest_bgr

    def stop(self):
        self.closed = True
        ctrl = self.ctrl
        self.ctrl = None
        if ctrl is not None:
            try:
                ctrl.stop()
            except Exception:
                pass


class WgcPool:
    """Manages active WGC sessions only for windows currently being watched (Tier > 0)."""

    def __init__(self):
        self.lock = threading.Lock()
        self.sessions: dict[int, WgcSession] = {}

    def get_frame(self, hwnd: int) -> np.ndarray | None:
        if not (HAS_WGC and HAS_CV2):
            return None
        with self.lock:
            sess = self.sessions.get(hwnd)
            if sess and (sess.closed or sess.failed):
                self.sessions.pop(hwnd, None)
                sess = None
            if sess is None:
                sess = WgcSession(hwnd)
                self.sessions[hwnd] = sess
        if sess.failed:
            return None
        frame = sess.get_latest()
        if frame is None and (time.monotonic() - sess.started_at) < 0.35:
            deadline = sess.started_at + 0.35
            while frame is None and not sess.closed and time.monotonic() < deadline:
                time.sleep(0.015)
                frame = sess.get_latest()
        return frame

    def sync_active(self, active_hwnds: set[int]):
        stale: list[WgcSession] = []
        with self.lock:
            for hwnd in list(self.sessions):
                sess = self.sessions[hwnd]
                if hwnd not in active_hwnds or sess.closed or sess.failed or win32gui.IsIconic(hwnd):
                    stale.append(self.sessions.pop(hwnd))
        for sess in stale:
            sess.stop()

    def stop_all(self):
        with self.lock:
            stale = list(self.sessions.values())
            self.sessions.clear()
        for sess in stale:
            sess.stop()


def capture_window_frame(
    hwnd: int,
    max_width: int,
    quality: int,
    wgc_pool: WgcPool | None = None,
) -> tuple[bytes, str, int, int] | None:
    if not HAS_WIN32 or not win32gui.IsWindow(hwnd) or win32gui.IsIconic(hwnd):
        return None
    try:
        # 1. Preferred: Windows Graphics Capture (zero blink/flash even for background/covered windows)
        if wgc_pool is not None and HAS_WGC and HAS_CV2:
            bgr = wgc_pool.get_frame(hwnd)
            if bgr is not None:
                return encode_bgr_jpeg(bgr, max_width, quality)

        left, top, right, bottom = win32gui.GetWindowRect(hwnd)
        width = right - left
        height = bottom - top
        if width <= 0 or height <= 0:
            return None

        # 2. Zero-flicker screen rect capture whenever the window isn't covered by another window
        if is_window_unoccluded(hwnd, (left, top, right, bottom)):
            grab = ImageGrab.grab(bbox=(left, top, right, bottom), all_screens=True)
            if HAS_CV2:
                return encode_bgr_jpeg(cv2.cvtColor(np.array(grab), cv2.COLOR_RGB2BGR), max_width, quality)
            if max_width > 0 and grab.width > max_width:
                ratio = max_width / float(grab.width)
                grab = grab.resize((max_width, max(1, int(grab.height * ratio))), Image.Resampling.BILINEAR)
            buf = io.BytesIO()
            grab.save(buf, format="JPEG", quality=max(45, min(95, quality)), optimize=False)
            return buf.getvalue(), "image/jpeg", grab.width, grab.height

        # 3. Last-resort fallback only if WGC is unavailable and window is occluded
        hwnd_dc = win32gui.GetWindowDC(hwnd)
        mfc_dc = win32ui.CreateDCFromHandle(hwnd_dc)
        save_dc = mfc_dc.CreateCompatibleDC()
        bitmap = win32ui.CreateBitmap()
        bitmap.CreateCompatibleBitmap(mfc_dc, width, height)
        save_dc.SelectObject(bitmap)

        res = ctypes.windll.user32.PrintWindow(hwnd, save_dc.GetSafeHdc(), PW_RENDERFULLCONTENT)
        if res != 1:
            win32gui.DeleteObject(bitmap.GetHandle())
            save_dc.DeleteDC()
            mfc_dc.DeleteDC()
            win32gui.ReleaseDC(hwnd, hwnd_dc)
            return None

        bmp_info = bitmap.GetInfo()
        bmp_bytes = bitmap.GetBitmapBits(True)
        bm_w, bm_h = bmp_info["bmWidth"], bmp_info["bmHeight"]

        win32gui.DeleteObject(bitmap.GetHandle())
        save_dc.DeleteDC()
        mfc_dc.DeleteDC()
        win32gui.ReleaseDC(hwnd, hwnd_dc)

        # Ultra-fast C++ OpenCV path (~2ms per frame -> smooth 30–60+ FPS!)
        if HAS_CV2:
            return encode_fast_jpeg_bgrx(bmp_bytes, bm_w, bm_h, max_width, quality)

        # Fallback Pillow path
        img = Image.frombuffer("RGB", (bm_w, bm_h), bmp_bytes, "raw", "BGRX", 0, 1)
        if max_width > 0 and img.width > max_width:
            ratio = max_width / float(img.width)
            img = img.resize((max_width, max(1, int(img.height * ratio))), Image.Resampling.BILINEAR)
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=max(45, min(90, quality)), optimize=False)
        return buf.getvalue(), "image/jpeg", img.width, img.height
    except Exception as exc:
        print(f"[Agent] Capture error (hwnd={hwnd}): {exc}", flush=True)
        return None


def render_demo_frame(inst: dict, tier: int, fps: int, seq: int, max_width: int, quality: int) -> tuple[bytes, str, int, int]:
    w = min(max_width or 960, 1280)
    h = int(w * 9 / 16)
    img = Image.new("RGB", (w, h), (15, 19, 30))
    draw = ImageDraw.Draw(img)

    for gx in range(0, w, 48):
        draw.line([(gx, 0), (gx, h)], fill=(25, 33, 52), width=1)
    for gy in range(0, h, 48):
        draw.line([(0, gy), (w, gy)], fill=(25, 33, 52), width=1)

    bar_x0, bar_y0 = 40, h - 70
    bar_w = w - 80
    pct = ((time.time() * 0.45 + hash(inst["id"]) % 7) % 1.0)
    draw.rounded_rectangle([bar_x0, bar_y0, bar_x0 + bar_w, bar_y0 + 22], radius=8, fill=(30, 41, 66))
    accent = (56, 189, 248) if tier == 2 else (52, 211, 153)
    draw.rounded_rectangle([bar_x0, bar_y0, bar_x0 + int(bar_w * pct), bar_y0 + 22], radius=8, fill=accent)

    draw.rounded_rectangle([32, 28, w - 32, 140], radius=14, fill=(22, 29, 46), outline=(56, 72, 108), width=2)
    mode_label = f"TIER 2 LIVE ({fps} FPS)" if tier == 2 else f"TIER 1 GRID ({fps} FPS)"
    draw.text((54, 48), f"ACCOUNT: {inst['label']}   ({inst['processName']})", fill=(241, 245, 249))
    draw.text((54, 78), f"MODE: {mode_label}   |   FRAME #{seq}", fill=accent)
    draw.text((54, 106), f"CLOCK: {time.strftime('%H:%M:%S')}   |   ACTIVITY: {int(pct * 100)}%", fill=(148, 163, 184))

    cx = int(w * (0.15 + 0.7 * pct))
    cy = int(h * 0.54)
    draw.ellipse([cx - 26, cy - 26, cx + 26, cy + 26], fill=accent, outline=(255, 255, 255), width=2)

    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=max(45, min(90, quality)), optimize=False)
    return buf.getvalue(), "image/jpeg", w, h


def load_local_agent_token() -> str:
    secrets_path = Path(__file__).resolve().parent / "data" / "local-secrets.json"
    if secrets_path.exists():
        try:
            data = json.loads(secrets_path.read_text(encoding="utf-8"))
            return str(data.get("agentToken", ""))
        except Exception:
            return ""
    return ""


class PilotAgent:
    def __init__(
        self,
        server_url: str,
        token: str,
        filter_terms: list[str],
        demo: bool,
        include_managers: bool = False,
        machine_id: str = "",
    ):
        self.server_url = server_url.rstrip("/")
        self.token = token
        self.machine_id = re.sub(r"[^A-Za-z0-9._-]", "-", (machine_id or socket.gethostname() or "PC-1").strip())[:40] or "PC-1"
        self.filter_terms = [t.strip().lower() for t in filter_terms if t.strip()]
        self.demo = demo
        self.include_managers = include_managers
        self.headers = {"X-Agent-Token": self.token, "X-Machine-Id": self.machine_id}
        self.thread_local = threading.local()

        self.lock = threading.Lock()
        self.input_lock = threading.Lock()
        self.demand: dict[str, dict] = {}
        self.instances: dict[str, dict] = {}
        self.last_capture_at: dict[str, float] = {}
        self.in_flight_count: dict[str, int] = {}
        self.frame_seq: dict[str, int] = {}
        self.last_sse_at = 0.0
        self.wake_event = threading.Event()
        self.stop_event = threading.Event()
        self.pool = ThreadPoolExecutor(max_workers=16)
        self.input_pool = ThreadPoolExecutor(max_workers=1)
        self._seen_cmd_ids: list[str] = []
        self._mouse_down_at = 0.0
        self._key_down_at: dict[int, float] = {}
        self._uipi_warned = False
        self._ws_connected = False
        self._latest_move_seq = 0
        self._last_active_hwnd = 0
        self._last_action_at = 0.0
        self._held_keys_by_hwnd: dict[int, set[int]] = {}
        self._held_btn_by_hwnd: dict[int, str] = {}
        self._rect_cache: dict[int, tuple[float, tuple[int, int, int, int]]] = {}
        self._metrics_cache: tuple[float, tuple[int, int, int, int]] = (0.0, (0, 0, 1920, 1080))
        self.wgc_pool = WgcPool()

    def get_session(self) -> requests.Session:
        sess = getattr(self.thread_local, "session", None)
        if sess is None:
            sess = requests.Session()
            adapter = HTTPAdapter(pool_connections=16, pool_maxsize=28)
            sess.mount("http://", adapter)
            sess.mount("https://", adapter)
            sess.headers.update(self.headers)
            self.thread_local.session = sess
        return sess

    def get_current_instances(self) -> list[dict]:
        if self.demo:
            return [
                {"id": f"{self.machine_id}:demo-acc-1", "accountKey": f"demo:{self.machine_id}:1", "accountUsername": "JuanMain", "hwnd": 1001, "pid": 4101, "processName": "RobloxPlayerBeta.exe", "windowTitle": "Roblox - JuanMain", "label": "JuanMain"},
                {"id": f"{self.machine_id}:demo-acc-2", "accountKey": f"demo:{self.machine_id}:2", "accountUsername": "JuanAlt1", "hwnd": 1002, "pid": 4102, "processName": "RobloxPlayerBeta.exe", "windowTitle": "Roblox - JuanAlt1", "label": "JuanAlt1"},
                {"id": f"{self.machine_id}:demo-acc-3", "accountKey": f"demo:{self.machine_id}:3", "accountUsername": "JuanAlt2", "hwnd": 1003, "pid": 4103, "processName": "RobloxPlayerBeta.exe", "windowTitle": "Roblox - JuanAlt2", "label": "JuanAlt2"},
            ]
        return enumerate_windows(self.filter_terms, include_managers=self.include_managers, machine_id=self.machine_id)

    def sse_demand_loop(self):
        url = f"{self.server_url}/api/agent/events"
        sess = requests.Session()
        sess.headers.update(self.headers)
        while not self.stop_event.is_set():
            try:
                with sess.get(url, stream=True, timeout=(5, 65)) as resp:
                    if resp.status_code != 200:
                        time.sleep(3)
                        continue
                    event_name = ""
                    for raw in resp.iter_lines(chunk_size=1, decode_unicode=True):
                        if self.stop_event.is_set():
                            break
                        if raw is None:
                            continue
                        if raw.startswith("event:"):
                            event_name = raw[6:].strip()
                        elif raw.startswith("data:") and event_name == "demand":
                            payload = json.loads(raw[5:].strip())
                            with self.lock:
                                self.demand = payload.get("demand", {})
                                self.last_sse_at = time.monotonic()
                            self.wake_event.set()
                        elif raw.startswith("data:") and event_name == "input":
                            cmd = json.loads(raw[5:].strip())
                            if cmd.get("machineId") == self.machine_id:
                                self.input_pool.submit(self.execute_remote_input, cmd)
            except Exception:
                time.sleep(2)

    @staticmethod
    def _ws_recv_exact(sock: socket.socket, n: int) -> bytes:
        chunks = []
        rem = n
        while rem > 0:
            data = sock.recv(rem)
            if not data:
                raise ConnectionError("WebSocket closed")
            chunks.append(data)
            rem -= len(data)
        return b"".join(chunks)

    @staticmethod
    def _ws_send_masked(sock: socket.socket, opcode: int, payload: bytes = b""):
        mask = os.urandom(4)
        length = len(payload)
        if length < 126:
            header = bytes([0x80 | opcode, 0x80 | length])
        elif length < 65536:
            header = bytes([0x80 | opcode, 0x80 | 126]) + struct.pack("!H", length)
        else:
            header = bytes([0x80 | opcode, 0x80 | 127]) + struct.pack("!Q", length)
        masked = bytes(b ^ mask[i & 3] for i, b in enumerate(payload))
        sock.sendall(header + mask + masked)

    def ws_control_loop(self):
        parsed = urlparse(self.server_url)
        is_tls = parsed.scheme == "https"
        host = parsed.hostname or "127.0.0.1"
        port = parsed.port or (443 if is_tls else 80)
        path = f"/ws/control?role=agent&machineId={quote(self.machine_id, safe='')}"
        host_hdr = f"{host}:{port}" if (parsed.port and parsed.port not in (80, 443)) else host

        while not self.stop_event.is_set():
            sock = None
            try:
                raw_sock = socket.create_connection((host, port), timeout=10)
                raw_sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
                if is_tls:
                    ctx = ssl.create_default_context()
                    sock = ctx.wrap_socket(raw_sock, server_hostname=host)
                else:
                    sock = raw_sock
                sock.settimeout(45)

                ws_key = base64.b64encode(os.urandom(16)).decode("ascii")
                req = (
                    f"GET {path} HTTP/1.1\r\n"
                    f"Host: {host_hdr}\r\n"
                    f"Upgrade: websocket\r\n"
                    f"Connection: Upgrade\r\n"
                    f"Sec-WebSocket-Key: {ws_key}\r\n"
                    f"Sec-WebSocket-Version: 13\r\n"
                    f"X-Agent-Token: {self.token}\r\n"
                    f"X-Machine-Id: {self.machine_id}\r\n\r\n"
                ).encode("ascii")
                sock.sendall(req)

                hdr_buf = b""
                while b"\r\n\r\n" not in hdr_buf:
                    chunk = sock.recv(1024)
                    if not chunk:
                        raise ConnectionError("WS handshake closed")
                    hdr_buf += chunk
                    if len(hdr_buf) > 8192:
                        raise ConnectionError("WS header too large")
                status_line = hdr_buf.split(b"\r\n", 1)[0].decode("latin1", errors="ignore")
                if "101" not in status_line:
                    raise ConnectionError(f"WS upgrade rejected: {status_line}")

                self._ws_connected = True
                print(f"[Agent:{self.machine_id}] WebSocket control channel connected (real-time mode).", flush=True)
                leftover = hdr_buf.split(b"\r\n\r\n", 1)[1]

                def recv_exact(n: int) -> bytes:
                    nonlocal leftover
                    if len(leftover) >= n:
                        out = leftover[:n]
                        leftover = leftover[n:]
                        return out
                    out = leftover
                    leftover = b""
                    return out + self._ws_recv_exact(sock, n - len(out))

                while not self.stop_event.is_set():
                    b0, b1 = recv_exact(2)
                    opcode = b0 & 0x0F
                    masked = (b1 & 0x80) != 0
                    plen = b1 & 0x7F
                    if plen == 126:
                        plen = struct.unpack("!H", recv_exact(2))[0]
                    elif plen == 127:
                        plen = struct.unpack("!Q", recv_exact(8))[0]
                    mask_key = recv_exact(4) if masked else None
                    payload = recv_exact(plen) if plen else b""
                    if mask_key:
                        payload = bytes(b ^ mask_key[i & 3] for i, b in enumerate(payload))

                    if opcode == 0x8:
                        break
                    if opcode == 0x9:
                        self._ws_send_masked(sock, 0xA, payload)
                    elif opcode == 0x1:
                        cmd = json.loads(payload.decode("utf-8"))
                        if cmd.get("machineId") == self.machine_id:
                            if cmd.get("type") == "move":
                                self._latest_move_seq += 1
                                cmd["_move_seq"] = self._latest_move_seq
                            self.input_pool.submit(self.execute_remote_input, cmd)
            except Exception:
                pass
            finally:
                self._ws_connected = False
                if sock:
                    try:
                        sock.close()
                    except Exception:
                        pass
            self.stop_event.wait(2.0)

    def input_poll_loop(self):
        url = f"{self.server_url}/api/agent/poll?machineId={quote(self.machine_id, safe='')}"
        sess = requests.Session()
        adapter = HTTPAdapter(pool_connections=2, pool_maxsize=4)
        sess.mount("http://", adapter)
        sess.mount("https://", adapter)
        sess.headers.update(self.headers)
        while not self.stop_event.is_set():
            if self._ws_connected:
                self.stop_event.wait(2.0)
                continue
            try:
                resp = sess.get(url, timeout=(5, 30))
                if resp.status_code == 200:
                    data = resp.json()
                    for cmd in data.get("commands", []):
                        self.input_pool.submit(self.execute_remote_input, cmd)
                else:
                    time.sleep(1.5)
            except Exception:
                time.sleep(1.0)

    def heartbeat_loop(self):
        url = f"{self.server_url}/api/agent/heartbeat"
        sess = requests.Session()
        sess.headers.update(self.headers)
        last_sig = None
        while not self.stop_event.is_set():
            try:
                inst_list = self.get_current_instances()
                sig = tuple((i["id"], i["windowTitle"]) for i in inst_list)
                if sig != last_sig:
                    last_sig = sig
                    names = ", ".join(f"{i['processName']} ({i['windowTitle']})" for i in inst_list) or "none"
                    print(f"[Agent] Detected {len(inst_list)} window(s): {names}", flush=True)
                with self.lock:
                    self.instances = {item["id"]: item for item in inst_list}
                resp = sess.post(url, json={"machineId": self.machine_id, "instances": inst_list}, timeout=6)
                if resp.status_code == 200:
                    data = resp.json()
                    with self.lock:
                        self.demand = data.get("demand", {})
                    for cmd in data.get("commands", []):
                        self.input_pool.submit(self.execute_remote_input, cmd)
                    self.wake_event.set()
                elif resp.status_code == 401:
                    print("[Agent] Unauthorized! Check --token or data/local-secrets.json", flush=True)
            except Exception as exc:
                print(f"[Agent] Heartbeat waiting for server ({exc})", flush=True)
            # Faster 2s sync if SSE is buffered by an edge tunnel, 5s otherwise
            sse_fresh = (time.monotonic() - self.last_sse_at) < 12.0
            self.stop_event.wait(5.0 if sse_fresh else 2.0)

    def _focus_window(self, hwnd: int):
        user32 = ctypes.windll.user32
        kernel32 = ctypes.windll.kernel32
        if win32gui.GetForegroundWindow() == hwnd:
            return
        fg = user32.GetForegroundWindow()
        fg_tid = user32.GetWindowThreadProcessId(fg, None) if fg else 0
        target_tid = user32.GetWindowThreadProcessId(hwnd, None)
        cur_tid = kernel32.GetCurrentThreadId()
        attached_fg = False
        attached_target = False
        try:
            if fg_tid and fg_tid != cur_tid:
                attached_fg = bool(user32.AttachThreadInput(cur_tid, fg_tid, True))
            if target_tid and target_tid != cur_tid:
                attached_target = bool(user32.AttachThreadInput(cur_tid, target_tid, True))
            user32.BringWindowToTop(hwnd)
            user32.SetForegroundWindow(hwnd)
        finally:
            if attached_target:
                user32.AttachThreadInput(cur_tid, target_tid, False)
            if attached_fg:
                user32.AttachThreadInput(cur_tid, fg_tid, False)
        if win32gui.GetForegroundWindow() != hwnd:
            # Force Z-order foreground fallback if Windows resisted background focus switch
            SWP_NOMOVE_NOSIZE = 0x0001 | 0x0002
            user32.SetWindowPos(hwnd, -1, 0, 0, 0, 0, SWP_NOMOVE_NOSIZE)
            user32.SetWindowPos(hwnd, -2, 0, 0, 0, 0, SWP_NOMOVE_NOSIZE)
            user32.SetForegroundWindow(hwnd)
        time.sleep(0.002)

    def _get_visible_rect(self, hwnd: int) -> tuple[int, int, int, int]:
        now = time.monotonic()
        cached = self._rect_cache.get(hwnd)
        if cached and (now - cached[0]) < 0.25:
            return cached[1]
        try:
            rect = wintypes.RECT()
            res = ctypes.windll.dwmapi.DwmGetWindowAttribute(
                hwnd, 9, ctypes.byref(rect), ctypes.sizeof(rect)
            )
            if res == 0 and rect.right > rect.left and rect.bottom > rect.top:
                out = (rect.left, rect.top, rect.right, rect.bottom)
                self._rect_cache[hwnd] = (now, out)
                return out
        except Exception:
            pass
        out = win32gui.GetWindowRect(hwnd)
        self._rect_cache[hwnd] = (now, out)
        return out

    def _to_abs_virtual(self, px: int, py: int) -> tuple[int, int]:
        now = time.monotonic()
        if (now - self._metrics_cache[0]) >= 2.0:
            vx = _USER32.GetSystemMetrics(76)
            vy = _USER32.GetSystemMetrics(77)
            vw = max(1, _USER32.GetSystemMetrics(78))
            vh = max(1, _USER32.GetSystemMetrics(79))
            self._metrics_cache = (now, (vx, vy, vw, vh))
        vx, vy, vw, vh = self._metrics_cache[1]
        abs_x = int(((px - vx) * 65535) / max(1, vw - 1))
        abs_y = int(((py - vy) * 65535) / max(1, vh - 1))
        return abs_x, abs_y

    def _move_cursor_abs(self, px: int, py: int) -> tuple[int, int]:
        abs_x, abs_y = self._to_abs_virtual(int(px), int(py))
        _USER32.SetCursorPos(int(px), int(py))
        # MOUSEEVENTF_MOVE | MOUSEEVENTF_ABSOLUTE | MOUSEEVENTF_VIRTUALDESK fires real WM_MOUSEMOVE + RawInput for Roblox GUI buttons
        PilotAgent._send_mouse_input(0x0001 | 0x8000 | 0x4000, dx=abs_x, dy=abs_y)
        return abs_x, abs_y

    @staticmethod
    def _send_mouse_input(flags: int, dx: int = 0, dy: int = 0, mouse_data: int = 0) -> int:
        inp = _INPUT(
            type=0,
            union=_INPUT_UNION(
                mi=_MOUSEINPUT(
                    dx=int(dx),
                    dy=int(dy),
                    mouseData=ctypes.c_uint32(int(mouse_data)).value,
                    dwFlags=int(flags),
                    time=0,
                    dwExtraInfo=0,
                )
            ),
        )
        return int(_USER32.SendInput(1, ctypes.byref(inp), ctypes.sizeof(_INPUT)))

    @staticmethod
    def _send_key_input(vk: int, is_up: bool = False) -> int:
        scan = _USER32.MapVirtualKeyW(int(vk), 0)
        flags = 0
        if vk in (0x25, 0x26, 0x27, 0x28, 0x21, 0x22, 0x23, 0x24, 0x2D, 0x2E, 0xA3, 0xA5):
            flags |= 0x0001  # KEYEVENTF_EXTENDEDKEY
        if is_up:
            flags |= 0x0002  # KEYEVENTF_KEYUP
        inp = _INPUT(
            type=1,
            union=_INPUT_UNION(
                ki=_KEYBDINPUT(
                    wVk=int(vk),
                    wScan=int(scan),
                    dwFlags=flags,
                    time=0,
                    dwExtraInfo=0,
                )
            ),
        )
        return int(_USER32.SendInput(1, ctypes.byref(inp), ctypes.sizeof(_INPUT)))

    @staticmethod
    def _resolve_vk(raw_key: str, raw_code: str) -> int | None:
        code_map = {
            "Space": 0x20, "Enter": 0x0D, "NumpadEnter": 0x0D, "Escape": 0x1B, "Tab": 0x09,
            "Backspace": 0x08, "ShiftLeft": 0xA0, "ShiftRight": 0xA1, "ControlLeft": 0xA2,
            "ControlRight": 0xA3, "AltLeft": 0xA4, "AltRight": 0xA5, "CapsLock": 0x14,
            "ArrowUp": 0x26, "ArrowDown": 0x28, "ArrowLeft": 0x25, "ArrowRight": 0x27,
            "Insert": 0x2D, "Delete": 0x2E, "Home": 0x24, "End": 0x23, "PageUp": 0x21, "PageDown": 0x22,
            "Backquote": 0xC0, "Minus": 0xBD, "Equal": 0xBB, "BracketLeft": 0xDB,
            "BracketRight": 0xDD, "Backslash": 0xDC, "Semicolon": 0xBA, "Quote": 0xDE,
            "Comma": 0xBC, "Period": 0xBE, "Slash": 0xBF,
        }
        if raw_code in code_map:
            return code_map[raw_code]
        if raw_code.startswith("Key") and len(raw_code) == 4:
            return ord(raw_code[3].upper())
        if raw_code.startswith("Digit") and len(raw_code) == 6:
            return ord(raw_code[5])
        if raw_code.startswith("Numpad") and len(raw_code) == 7 and raw_code[6].isdigit():
            return 0x60 + int(raw_code[6])
        if raw_code.startswith("F") and raw_code[1:].isdigit():
            fn = int(raw_code[1:])
            if 1 <= fn <= 12:
                return 0x6F + fn

        key_map = {
            " ": 0x20, "Space": 0x20, "Enter": 0x0D, "Escape": 0x1B, "Tab": 0x09,
            "Backspace": 0x08, "Shift": 0x10, "Control": 0x11, "Alt": 0x12,
            "ArrowUp": 0x26, "ArrowDown": 0x28, "ArrowLeft": 0x25, "ArrowRight": 0x27,
            "Delete": 0x2E, "Insert": 0x2D, "Home": 0x24, "End": 0x23, "PageUp": 0x21, "PageDown": 0x22,
        }
        if raw_key in key_map:
            return key_map[raw_key]
        if len(raw_key) == 1:
            if raw_key.isalnum():
                return ord(raw_key.upper())
            vk_scan = ctypes.windll.user32.VkKeyScanW(ord(raw_key))
            if vk_scan != -1:
                return vk_scan & 0xFF
        return None

    def execute_remote_input(self, cmd: dict):
        if self.demo or not HAS_WIN32:
            return
        # Skip stale queued hover moves so cursor never lags behind clicks/keys
        if cmd.get("type") == "move":
            mseq = cmd.get("_move_seq")
            if mseq is not None and mseq < self._latest_move_seq:
                return
        cmd_id = str(cmd.get("id") or "")
        if cmd_id:
            if cmd_id in self._seen_cmd_ids:
                return
            self._seen_cmd_ids.append(cmd_id)
            if len(self._seen_cmd_ids) > 200:
                del self._seen_cmd_ids[:100]

        hwnd = int(cmd.get("hwnd") or 0)
        if not hwnd or not win32gui.IsWindow(hwnd) or win32gui.IsIconic(hwnd):
            return
        with self.input_lock:
            try:
                ctype = cmd.get("type", "click")
                now_mono = time.monotonic()

                # Multi-client guard: never let passive hover from another window steal cursor mid-action
                if ctype == "move" and self._last_active_hwnd and hwnd != self._last_active_hwnd:
                    if (now_mono - self._last_action_at) < 0.45 or self._held_btn_by_hwnd.get(self._last_active_hwnd):
                        return

                # Clean per-HWND context switch: release previous window's held keys/buttons before focusing new window
                if ctype not in ("move_rel", "move"):
                    prev_hwnd = self._last_active_hwnd
                    if prev_hwnd and prev_hwnd != hwnd:
                        prev_btn = self._held_btn_by_hwnd.pop(prev_hwnd, None)
                        if prev_btn:
                            up_f = 0x0010 if prev_btn == "right" else (0x0040 if prev_btn == "middle" else 0x0004)
                            self._send_mouse_input(up_f)
                        for old_vk in list(self._held_keys_by_hwnd.get(prev_hwnd, ())):
                            self._send_key_input(old_vk, is_up=True)
                    self._focus_window(hwnd)
                    if prev_hwnd and prev_hwnd != hwnd:
                        for restore_vk in list(self._held_keys_by_hwnd.get(hwnd, ())):
                            self._send_key_input(restore_vk, is_up=False)
                    self._last_active_hwnd = hwnd
                    self._last_action_at = now_mono

                if ctype == "move_rel":
                    if self._last_active_hwnd and hwnd != self._last_active_hwnd:
                        return
                    dx = int(cmd.get("dx") or 0)
                    dy = int(cmd.get("dy") or 0)
                    if dx != 0 or dy != 0:
                        self._last_action_at = now_mono
                        sent = self._send_mouse_input(0x0001, dx=dx, dy=dy)
                        if sent == 0 and not self._uipi_warned:
                            self._uipi_warned = True
                            print(f"[Agent] WARNING: SendInput blocked (err={ctypes.get_last_error()}). If Roblox is Run as Admin, run agent as Admin too!", flush=True)
                elif ctype == "up":
                    btn = cmd.get("button", "left")
                    self._held_btn_by_hwnd.pop(hwnd, None)
                    up_flag = 0x0010 if btn == "right" else (0x0040 if btn == "middle" else 0x0004)
                    # Never move/wiggle cursor on button release so Roblox GuiButton clicks are never cancelled as drags
                    elapsed = time.monotonic() - self._mouse_down_at
                    if 0 <= elapsed < 0.032:
                        time.sleep(0.032 - elapsed)
                    self._send_mouse_input(up_flag)
                elif ctype in ("click", "down", "move", "wheel"):
                    left, top, right, bottom = self._get_visible_rect(hwnd)
                    w = max(1, right - left)
                    h = max(1, bottom - top)
                    nx = max(0.0, min(1.0, float(cmd.get("x", 0.5))))
                    ny = max(0.0, min(1.0, float(cmd.get("y", 0.5))))
                    px = int(left + nx * w)
                    py = int(top + ny * h)
                    abs_x, abs_y = self._move_cursor_abs(px, py)
                    btn = cmd.get("button", "left")
                    down_flag = 0x0008 if btn == "right" else (0x0020 if btn == "middle" else 0x0002)
                    up_flag = 0x0010 if btn == "right" else (0x0040 if btn == "middle" else 0x0004)
                    if ctype == "click":
                        time.sleep(0.004)
                        self._send_mouse_input(down_flag | 0x8000 | 0x4000, dx=abs_x, dy=abs_y)
                        time.sleep(0.032)
                        self._send_mouse_input(up_flag)
                    elif ctype == "down":
                        time.sleep(0.003)
                        sent = self._send_mouse_input(down_flag | 0x8000 | 0x4000, dx=abs_x, dy=abs_y)
                        self._mouse_down_at = time.monotonic()
                        self._held_btn_by_hwnd[hwnd] = btn
                        if sent == 0 and not self._uipi_warned:
                            self._uipi_warned = True
                            print(f"[Agent] WARNING: SendInput blocked (err={ctypes.get_last_error()}). If Roblox is Run as Admin, run agent as Admin too!", flush=True)
                    elif ctype == "wheel":
                        delta = -120 if float(cmd.get("deltaY", 0)) > 0 else 120
                        self._send_mouse_input(0x0800, mouse_data=delta)
                elif ctype == "key":
                    vk = self._resolve_vk(str(cmd.get("key", "")), str(cmd.get("code", "")))
                    if vk:
                        action = cmd.get("action", "press")
                        held_set = self._held_keys_by_hwnd.setdefault(hwnd, set())
                        if action == "press":
                            self._send_key_input(vk, is_up=False)
                            time.sleep(0.012)
                            self._send_key_input(vk, is_up=True)
                        elif action == "down":
                            held_set.add(vk)
                            sent = self._send_key_input(vk, is_up=False)
                            self._key_down_at[vk] = time.monotonic()
                            if sent == 0 and not self._uipi_warned:
                                self._uipi_warned = True
                                print(f"[Agent] WARNING: SendInput key blocked (err={ctypes.get_last_error()}). If Roblox is Run as Admin, run agent as Admin too!", flush=True)
                        elif action == "up":
                            held_set.discard(vk)
                            elapsed = time.monotonic() - self._key_down_at.get(vk, 0.0)
                            if 0 <= elapsed < 0.016:
                                time.sleep(0.016 - elapsed)
                            self._send_key_input(vk, is_up=True)
            except Exception as exc:
                print(f"[Agent] Input error: {exc}", flush=True)

    def _capture_and_upload(self, inst_id: str, inst: dict, rule: dict):
        try:
            tier = int(rule.get("tier", 1))
            fps = int(rule.get("fps", 5))
            max_w = int(rule.get("maxWidth", 960))
            quality = int(rule.get("quality", 68))
            with self.lock:
                seq = self.frame_seq.get(inst_id, 0) + 1
                self.frame_seq[inst_id] = seq

            if self.demo:
                captured = render_demo_frame(inst, tier, fps, seq, max_w, quality)
            else:
                captured = capture_window_frame(int(inst["hwnd"]), max_w, quality, wgc_pool=self.wgc_pool)

            if captured:
                frame_bytes, mime, fw, fh = captured
                self.get_session().post(
                    f"{self.server_url}/api/agent/frame/{quote(inst_id, safe='')}",
                    data=frame_bytes,
                    headers={
                        "Content-Type": mime,
                        "X-Frame-Width": str(fw),
                        "X-Frame-Height": str(fh),
                    },
                    timeout=(4, 8),
                )
        except Exception:
            pass
        finally:
            with self.lock:
                self.in_flight_count[inst_id] = max(0, self.in_flight_count.get(inst_id, 1) - 1)
            self.wake_event.set()

    def capture_loop(self):
        while not self.stop_event.is_set():
            now = time.monotonic()
            next_wait = 0.5
            active_hwnds: set[int] = set()

            with self.lock:
                for inst_id, rule in self.demand.items():
                    tier = int(rule.get("tier", 0))
                    if tier <= 0:
                        continue
                    inst = self.instances.get(inst_id)
                    if not inst:
                        continue
                    if not self.demo:
                        active_hwnds.add(int(inst["hwnd"]))
                    max_inflight = 10 if tier == 2 else 4
                    if self.in_flight_count.get(inst_id, 0) >= max_inflight:
                        continue
                    interval_s = max(0.006, float(rule.get("intervalMs", 200)) / 1000.0)
                    last_t = self.last_capture_at.get(inst_id, 0.0)
                    due_in = (last_t + interval_s) - now
                    if due_in <= 0:
                        self.last_capture_at[inst_id] = now
                        self.in_flight_count[inst_id] = self.in_flight_count.get(inst_id, 0) + 1
                        self.pool.submit(self._capture_and_upload, inst_id, dict(inst), dict(rule))
                    else:
                        next_wait = min(next_wait, due_in)

            if not self.demo:
                self.wgc_pool.sync_active(active_hwnds)

            self.wake_event.wait(timeout=max(0.002, min(next_wait, 0.5)))
            self.wake_event.clear()

    def run(self):
        if self.server_url.startswith("http://") and not any(
            h in self.server_url for h in ("127.0.0.1", "localhost", "[::1]")
        ):
            print("[SECURITY WARNING] Non-localhost server is using plain http://! Use https:// when hosted.", flush=True)
        enc = "OpenCV TurboJPEG" if HAS_CV2 else "Pillow JPEG"
        cap_backend = "WGC (Zero-Flicker)" if (HAS_WGC and HAS_CV2) else "Win32 Screen/PrintWindow"
        mode = "DEMO (3 simulated accounts)" if self.demo else f"WINDOWS CAPTURE (filter={self.filter_terms or 'ALL'}, {cap_backend})"
        print(f"[Agent:{self.machine_id}] Starting Clover Hub Pilot Agent -> {self.server_url} | Mode: {mode} | Encoder: {enc}", flush=True)
        t_sse = threading.Thread(target=self.sse_demand_loop, daemon=True)
        t_ws = threading.Thread(target=self.ws_control_loop, daemon=True)
        t_poll = threading.Thread(target=self.input_poll_loop, daemon=True)
        t_hb = threading.Thread(target=self.heartbeat_loop, daemon=True)
        t_sse.start()
        t_ws.start()
        t_poll.start()
        t_hb.start()
        try:
            self.capture_loop()
        except KeyboardInterrupt:
            print("\n[Agent] Shutting down cleanly...", flush=True)
            self.stop_event.set()
            self.wgc_pool.stop_all()
            self.pool.shutdown(wait=False)


def main():
    parser = argparse.ArgumentParser(description="Clover Hub Pilot Windows Capture Agent")
    parser.add_argument("--server", default=os.environ.get("PILOTHUB_SERVER", "http://127.0.0.1:3080"), help="Clover Hub Pilot server URL")
    parser.add_argument("--token", default=os.environ.get("AGENT_TOKEN", ""), help="Agent token (auto-read from data/local-secrets.json locally)")
    parser.add_argument("--pc", default=os.environ.get("PILOT_PC_NAME", ""), help="Unique PC name (e.g. PC-1, PC-2, PC-3; defaults to Windows hostname)")
    parser.add_argument("--filter", default="", help="Comma-separated process/title keywords to include (e.g. Roblox,MuMu)")
    parser.add_argument("--demo", action="store_true", help="Simulate 3 Roblox accounts with live animated frames")
    parser.add_argument("--include-managers", action="store_true", help="Include Account Manager / GlassPanelForm helper windows")
    args = parser.parse_args()

    token = args.token or load_local_agent_token()
    if not token:
        print("[Agent] Error: No agent token found. Start server.mjs first or pass --token.", file=sys.stderr)
        sys.exit(1)

    filter_terms = [x for x in args.filter.split(",") if x.strip()]
    agent = PilotAgent(args.server, token, filter_terms, demo=args.demo, include_managers=args.include_managers, machine_id=args.pc)
    _instance_mutex = None
    if os.name == "nt":
        safe_id = re.sub(r"[^A-Za-z0-9_-]", "_", agent.machine_id)
        _instance_mutex = ctypes.windll.kernel32.CreateMutexW(None, False, f"Local\\CloverHubPilotAgent_{safe_id}")
        if ctypes.windll.kernel32.GetLastError() == 183:
            print(f"[Agent:{agent.machine_id}] Already running — skipping duplicate launch.", flush=True)
            sys.exit(0)
    agent.run()


if __name__ == "__main__":
    main()
