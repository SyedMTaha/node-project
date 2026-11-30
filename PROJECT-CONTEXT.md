# Project context for a new Claude chat (updated 30 Nov 2026)

How to use this file in a Claude project:
1. Paste **Part A** into the project's custom instructions.
2. Upload this whole file as project knowledge, together with: `commands.md`, `DEMO.md`, `query-cost.md`, and the code files you will work on (see section B3). Never upload `.env`.
3. Re-upload this file when it changes. `sprint-29-user-stories.md` is kept in the repo as history only (Sprint 29 is complete); it is no longer needed as project knowledge.

---

## Part A: project instructions (paste into the project settings)

```
I am a junior Node.js intern (Enabling Systems) working on a practice project, a real-time chat backend (D:\Taha\node-project). The uploaded file PROJECT-CONTEXT.md describes the system, what is done and what is open; commands.md lists commands with [verified] / [not run yet] marks; DEMO.md is the PM2 run sheet. The uploaded files are the truth; if something is not in them, say you cannot verify it.

How to work with me:
- Explain the concept first, then the code and commands, how to test, and the expected output.
- I use Windows 10, PowerShell, VS Code, Node.js v20.13.1. Use PowerShell syntax: Invoke-RestMethod or curl.exe (never plain curl), $env:NAME='x' (per terminal, clear with Remove-Item Env:NAME), never the variable $pid (use $backendPid).
- Be honest: separate "verified (I pasted the output)" from "written but untested" and "prediction". Never claim a result I have not shown you.
- Before changing an existing file, show the exact change and say which function it belongs to. Small edits, no rewrites.
- Never ask for or print secrets (.env: JWT_SECRET, DB_PASSWORD, REDIS_URL, SERVICE_KEY).
- Keep answers focused; do not invent features, file contents or results.
- Portal tasks: Task type (Planned / Unplanned / Additional change), Est. hours, Effort (Low / Medium / High), Log comment. Logged per day, each day 8 h. Ongoing work is written "in progress"; only claim completion when I say so.
- Reports are Word (.docx).
```

---

## Part B: project context

### B1. Company background and sprints
- The company backend ("xpalserver") is a main server connected to several small services (cache, calling, deviceToken, upload, ...). Each service is its own codebase on its own port; services connect to the main server over Socket.IO and are chosen by name. The company project has no load balancing yet; this practice project is where concepts are learned and tested first.
- Supervisor reference: the company backend handles about 600 users at 60-70 ms.
- Sprint 28: 5-23 Oct 2026. Sprint 29: 26 Oct - 12 Nov 2026 (**complete**; plan kept in `sprint-29-user-stories.md`). **Sprint 30 ends Thu 3 Dec 2026.**

### B2. Architecture (ports)

| Program | Start command (PowerShell, see commands.md) | Port | Role |
|---|---|---|---|
| 3 instances (`server.js`) | `npm run cluster` (`scripts/start-instances.js`) | 3001-3003 | Express 5 API + Socket.IO public chat; register/login (users in MySQL; login by username **or** 9-digit Xid), JWT HS256 1 h with `sid`, bcrypt, rate limits, JSON request log; media upload/download API (`/api/media`) |
| Load balancer (`loadbalancer/lb.js`) | `npm run lb` | 3000 | HTTP + WebSocket proxy; algorithms `ALGO` = round-robin (default), least-connections, ip-hash, fill-first; cookie affinity; health checks; UDP heartbeats; retries GET/HEAD on ECONNRESET; `/__lb/status`, landing page `/`, dashboard, serves `gateway/demo.html` at `/demo.html` |
| Socket gateway (`gateway/socket-gateway.js`) | `$env:SG_PORT='6100'; node gateway/socket-gateway.js` | 6100 (default 6000; browsers block 6000) | Clients connect with a JWT (must contain an Xid and a current `sid`); services connect with `role:'service'` + `SERVICE_KEY`; event `service:action` is forwarded to that service; presence; `push` to users; CORS only for `http://localhost:3000`; UDP auth-event listener (kicks old sessions) |
| Message service (`microservices/message-service/index.js`) | `$env:GATEWAY_URL='http://localhost:6100'; node microservices/message-service/index.js` | (client of the gateway) | Direct messages, message requests / friendships / aliases (see B4); public cache-demo messages (MySQL + Redis cache-aside) |
| UDP heartbeats | `UDP_HEARTBEAT=true` on cluster **and** balancer | 4000 | Instance -> balancer; instance is UP only if the HTTP check and the heartbeat are fine |
| UDP auth events (`services/authEvents.js`) | `AUTH_EVENTS=true` on cluster **and** gateway | 4001 | Instance -> gateway: register / login / logout events, HMAC-SHA256 signed with `SERVICE_KEY`, 30 s age limit |
| PM2 (`ecosystem.config.js`) | `npm run pm2:start`, `pm2 status`, `npm run pm2:logs` (see DEMO.md) | | Runs the six processes above in fork mode with matching env. **Not run yet.** |
| Old HTTP gateway demo (`gateway/gateway.js`, `microservices/*.js`) | | 5000, 4001-4003 | Sprint 28 demo only (4001 clashes with the auth-event port; do not run both) |

Data: MySQL 8.0 (Windows service `MySQL80`, database `chat_practice`, app user `chatapp`); Redis Cloud (`REDIS_URL` in `.env`, ~213 ms per round trip from this PC; local MySQL ~0.5-1 ms). Browser: IndexedDB `chat-practice-local-media` (chat history and images, see B4).

Pages: `public/index.html` (login/register; Logout calls the logout API), `public/socketio.html` (public room chat, broadcast per instance, logout), `gateway/demo.html` (**Messaging**: chat-app style direct chat, online users, requests and friends with aliases, profile picture, image attachments, history saved on the device, Reconnect + Logout; the cache demo section is hidden), `loadbalancer/home.html`, `loadbalancer/dashboard.html` (shared nav, light/dark theme). `public/session-watch.js`: shared toast and the "session ended" watcher.

### B3. Main files
- `server.js`, `app.js`, `routes/` (`auth.js`, `messages.js`, `media.js`), `controllers/authController.js` (register / login / logout, Xid + sid in the JWT, auth events, previous-device notice), `controllers/mediaController.js` (message images and profile pictures), `middleware/` (`authenticate.js` checks the session), `services/db.js` (MySQL pool), `services/userStore.js` (users in MySQL, Xid assigned in a transaction, `findByLoginIdentifier`), `services/sessionStore.js`, `services/geo.js` (offline GeoIP), `services/imageValidation.js` (PNG/JPEG signature + 5 MiB limit), `services/heartbeat.js`, `services/authEvents.js`.
- `loadbalancer/lb.js`, `gateway/socket-gateway.js`, `microservices/message-service/index.js`.
- `db/chat-schema.sql`: full schema for a **new** database (users, connections, direct_messages, sessions, friendships, message_media, user_media). `db/2026-11-30-media-staging.sql`: migration for a database created before 30 Nov (adds `message_media.sent_at` + index; applied locally on 30 Nov, do not run again). The 23 Oct migration `db/2026-10-23-delivered.sql` (`is_delivered`, `delivered_at`) was applied but never committed; its columns are already in `chat-schema.sql`.
- Tests: `npm test` (`test/image-validation.test.js`, `test/login-identifier.test.js`), `npm run build` (`scripts/check-syntax.js`, syntax of all JS files), `scripts/integration-test.js` (main end-to-end test), `scripts/compare.js`, `scripts/redis-pending.js`, `scripts/udp-listen.js`, `scripts/sio-test.js`, `loadtest/`.
- Docs: `commands.md`, `DEMO.md` (PM2 run sheet, demo flow, troubleshooting), `query-cost.md`, `readme.md`.
- `firebase.js`: Firebase web SDK setup, added for possible image storage. **Not used anywhere** (nothing imports it; it uses ES `import` syntax in a CommonJS project, so `require` would fail). Images will go to **Cloudinary or ImageKit** instead (not decided, not started). Note: the file is committed to git with the Firebase web config.

### B4. Messaging design
- Users have a 9-digit zero-padded sequential Xid (e.g. `000000012`). 1-to-1 chats; chat name `chatroom<xidA>_<xidB>`.
- **The server keeps no message history.** Recipient online: delivered at once (`source=direct`). Offline: held in Redis sorted set `pending:<xid>` (set `pending:users`; no TTL); after `PENDING_MAX_S` (300 s) the mover (every `MOVER_INTERVAL_S` 30 s) moves it to MySQL `direct_messages` (bulk INSERT IGNORE). On login: waiting messages are pushed in one batch; after the page acknowledges, Redis entries are removed and MySQL rows flagged `is_delivered = 1`; a delete queue removes flagged rows in batches (`DELETE_BATCH` 100 every `DELETE_EVERY_MS` 1000). Senders get a `dm:delivered` receipt. Redis down: falls back to MySQL.
- **History lives in the browser (30 Nov).** The Messaging page saves every message (text, status, attachment info) and image Blobs in IndexedDB, stores `messages` (key `[owner, uid]`) and `media` (key `[owner, mediaId]`), `owner` = the logged-in Xid, so users on the same browser do not see each other's chats. History is loaded before the socket connects (no duplicates); held messages are saved locally before the page acknowledges them. Logout keeps the history for that user. No expiry; when the browser quota is full the oldest images, then the oldest 50 messages, are deleted. Last open chat remembered in localStorage (`lastChat:<xid>`). Forced logout (login on another device) clears localStorage but not IndexedDB.
- **Message requests (Sprint 29 story 3):** table `friendships` (canonical pair, requester, status pending / accepted / declined, `messages_sent`, `alias_a` / `alias_b`). The first 3 messages to a non-friend are delivered and create a request; the recipient replies only after accepting; decline blocks the sender permanently; private aliases for accepted friends.
- **Images (Sprint 29 story 4):** uploaded over HTTP (`POST /api/media?to=<xid>`, PNG/JPEG, max 5 MiB, checked by file signature), stored temporarily in MySQL `message_media` (MEDIUMBLOB). Staged upload: a row without `sent_at` is cleaned after 1 day; the message marks it sent. The recipient clicks **Save image**: the page saves it in IndexedDB, then `POST /api/media/<id>/downloaded` deletes the server row. The sender's own image is saved in IndexedDB at send time. Profile pictures in `user_media` (kept until replaced), visible to all logged-in users.
- What the server still stores: `users`, `sessions`, `connections`, `friendships` (status + alias), `user_media` (profile pictures), and `message_media` rows for images the recipient has not saved yet (no expiry for these).

### B5. Verified results (output was seen)
- Sprint 28: health checks and failover; Socket.IO polling needs sticky routing (ip-hash 6/6); fill-first capacity and hard limit; trust proxy; cookie affinity and re-pinning; dashboard; HTTP gateway demo; socket gateway send/list/broadcast; MySQL + Redis cache flow (MISS, HIT, edit).
- Load: 5,000 requests / 50 users went from ~30 s to 10.5 s (476 req/s) after pagination + ETag fix; 3 instances ~1,425-1,535 req/s; balancer v1 with one client slower than direct (cause not established).
- 22-23 Oct: users in MySQL; presence; direct / Redis / MySQL delivery paths; mover; delete queue (incl. restart and batching); CORS; UDP heartbeats.
- Sprint 29 (26 Oct - 12 Nov): 1.1 signed Dgram auth events; story 2 integration test 7/0/2 with `left: nothing`; 1.2 sessions; 1.3 old device logged out (all pages); 1.4 server-side session check (old token 401 / "Session ended", integration step 10 PASS); 1.5 location lookup and previousDevice (browser toast not checked); 5.2 ECONNRESET failover fix (step 8 PASS, 7/0/2); story 3 rules (2 Nov, fresh Xids 000000057-059).
- 30 Nov: `npm test` 3 passed, 0 failed; `npm run build` syntax OK for 56 files; send validation toasts; login sends a 9-digit Xid as `identifier`; messages render only in the selected contact's thread. Device storage: IndexedDB rows for messages and media with `owner`; chat kept after refresh; history back after logout and login; after Save image the server held no copy of the image.

### B6. Status (30 Nov 2026)
- Sprint 29 stories 1-5: done, except PM2 startup (task 5.1 file written, not run).
- Since then: chat-app style Messaging page, image attachments and profile pictures, login by Xid, device-side history in IndexedDB, Logout on the Messaging page, `index.html` logout now calls the logout API (untested), DEMO.md, unit tests and syntax check.
- **Open / not run yet:** PM2 startup and the full regression under PM2 (needs the migration and a reachable Redis); IndexedDB "storage full" eviction; the 1.5 browser toast; the 1.3 incognito check (commands.md 10r); the 10n startup-race check.
- **To decide with the supervisor:** expiry for images never saved by the recipient; whether forced logout should also delete the chats saved on the old device; that browser-saved chats are not encrypted; image hosting with Cloudinary or ImageKit (and whether images are deleted there after download, to keep "server holds nothing").

### B7. Supervisor decisions
- Broadcasting stays per instance; no queue and no fixed connection limit; one copy per service; MySQL is the source of truth, Redis kept in sync; public (cache-demo) messages may be kept; encryption scope = password hashing only; single-device login instead of device revoke.
- MySQL binary log keeps deleted message text for 30 days: **kept as it is (28 Oct), gap accepted.** Redis Cloud backups not checked (user's decision).
- Server keeps nothing of users except account data, alias names and profile pictures; chats and images live on the device.

### B8. Pitfalls
- Environment variables are per terminal and are read when a program starts: change them, then restart the program.
- Balancer and cluster need the same `UDP_HEARTBEAT` setting, or all instances show DOWN. `AUTH_EVENTS=true` is needed on the cluster **and** the gateway.
- `SG_URL` / `GATEWAY_URL` / `SG_PORT` must match (6100), or clients get `xhr poll error`.
- Start the message service only after the gateway; check it prints `connected to gateway` before testing.
- Tokens expire after 1 h; register is limited to 5 per hour per IP (`RATE_LIMIT_DISABLED=true` for tests).
- Do not run `npm run dev` (port 3000) together with the balancer, and do not run manual copies together with PM2.
- `localhost:3000` and `127.0.0.1:3000` are different origins: each has its own localStorage and IndexedDB (saved chats appear on only one of them).
- When pasting output from several terminals, label which terminal printed it (T1 cluster, T2 balancer, T3 gateway, T4 message service, T5 tests).
