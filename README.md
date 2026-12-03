# Clover Hub Pilot

A read-only, viewer-aware live client tracking portal and Windows capture agent for Roblox account pilots.

## Highlights
- **6×6 Marketing Visitor Showcase:** Displays the exact number of currently running game instances as locked `Online` cards (zero client names, usernames, codes, or screenshots exposed publicly) + RoALT-style live counter pill in the header.
- **1 Code = Multiple Grouped Accounts:** Generate one access code (`PLT-XXXX-XXXX`) per client and lock accounts exclusively per client group.
- **Automatic Roblox Username & Strict Auto-Rebind:** Matches each `RobloxPlayerBeta.exe` window to its exact in-game Roblox username & `UserId`. If a linked Roblox window disconnects and reconnects on the *same* account, it snaps straight back into the client's dashboard — and **never** binds a different account to the wrong client.
- **Viewer-Aware Capture (`1–120 FPS`):** `0%` capture CPU when nobody is viewing; parallel OpenCV TurboJPEG capture + native MJPEG focused streaming; per-card independent drag-to-resize and 6-dot drag-to-reorder.
- **Security & Privacy Hardened:** `HttpOnly; SameSite=Strict` admin cookie auth (zero tokens in URLs), proxy-safe rate limiting on both client lookup and admin login, CSP, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, HSTS on HTTPS, and 1-click Privacy Shield (`423 Locked`).

---

## Run Locally (Windows)
Double-click `start-local.bat` and `start-agent.bat`, or run in two PowerShell terminals:

```powershell
# Terminal 1 (Server — Node 24+, zero npm install)
node server.mjs

# Terminal 2 (Windows Capture Agent)
python agent.py --filter Roblox
```

- **Admin Console:** `http://127.0.0.1:3080/admin` (copy `Admin Token` from Terminal 1 or `data/local-secrets.json`)
- **Client Portal:** `http://127.0.0.1:3080/`
- **Tests:** `node --test test.mjs`

---

## Publish Online (Home IP 100% Hidden)

### Option 1: Free Instant Online Test — Cloudflare Tunnel (Recommended First!)
1. Install once: `winget install --id Cloudflare.cloudflared`
2. Start server with proxy trust enabled:
   ```powershell
   $env:TRUST_PROXY="1"
   node server.mjs
   ```
3. Start agent (`python agent.py --filter Roblox`).
4. In Terminal 3:
   ```powershell
   cloudflared tunnel --url http://127.0.0.1:3080
   ```
5. Share the `https://....trycloudflare.com` URL — your Home IP is completely hidden behind Cloudflare.

### Option 2: Permanent Free Cloud Hosting — Render.com (1-Click Blueprint)
1. Push the `pilot-hub/` folder to a **private GitHub repository** (`.gitignore` already excludes `data/` and `*.db`).
2. Go to [render.com](https://render.com) → **New +** → **Blueprint** → select your repo (`render.yaml` configures Docker Node 24, `TRUST_PROXY=1`, `/healthz`, and auto-generates strong `ADMIN_TOKEN` & `AGENT_TOKEN`).
3. Open your Render service → **Environment** → copy your generated `ADMIN_TOKEN` and `AGENT_TOKEN`.
4. On your Windows Pilot PC, point `agent.py` to your live Render URL:
   ```powershell
   python agent.py --server https://YOUR-APP.onrender.com --token YOUR_AGENT_TOKEN --filter Roblox
   ```
5. Unlock `https://YOUR-APP.onrender.com/admin` with your `ADMIN_TOKEN`.

### Option 3: Docker / Any VPS (Railway, Fly.io, DigitalOcean, Oracle Free Tier)
```bash
docker build -t clover-hub-pilot .
docker run -d --name clover-hub-pilot \
  -p 3080:3080 \
  -v clover_data:/app/data \
  -e TRUST_PROXY=1 \
  -e ADMIN_TOKEN="adm_your_long_secret" \
  -e AGENT_TOKEN="agt_your_long_secret" \
  clover-hub-pilot
```
Place behind Nginx/Caddy/Cloudflare HTTPS and run `agent.py --server https://your-domain.com --token <AGENT_TOKEN> --filter Roblox`.
