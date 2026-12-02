# Local demo run sheet

This project runs six Node.js processes: three application instances, the load
balancer, the Socket.IO gateway, and the message service. PM2 runs each in fork
mode; the load balancer remains responsible for distributing HTTP and Socket.IO
traffic.

## Before starting

1. Install Node.js and project dependencies:

   ```powershell
   npm install
   ```

2. Ensure MySQL is running and `chat_practice` exists. Configure the local
   `.env` file privately with the database, JWT, service-key, and Redis settings.
   Never paste `.env` values into chat or commit `.env`.
3. Ensure the configured Redis hostname resolves and is reachable. If using a
   hosted Redis service, use the new endpoint and keep its credentials private.
4. In MySQL Workbench, apply `db/chat-schema.sql` for a new database. For an
   existing database whose `message_media` table predates `sent_at`, run
   `db/2026-11-30-media-staging.sql` once as an administrator.
5. Do not start the old HTTP gateway demo at the same time; its port 4001 can
   conflict with signed authentication-event datagrams.

## PM2: what it does here

PM2 is a process manager. One command starts the six programs in the
background, restarts any that crash (`autorestart`, 1 s delay), timestamps
their output and writes one log file per program under `logs/`. Every program
runs in **fork mode** (its own process and port); the project's own load
balancer on port 3000 spreads the traffic, so PM2's cluster mode is not used.

`ecosystem.config.js` sets only non-secret variables (ports, `AUTH_EVENTS`,
`UDP_HEARTBEAT`, `ALGO=ip-hash`, `RATE_LIMIT_DISABLED=true`, gateway URL).
Each program still reads `.env` itself; a value set in `ecosystem.config.js`
wins over the same name in `.env` (dotenv never overrides an existing variable).

PM2 is installed **in this project only** (`node_modules`), so type
`npx pm2 ...` or use the npm scripts below; plain `pm2 ...` gives
"not recognized" unless PM2 is also installed globally (`npm install -g pm2`).

| Task | Command |
|---|---|
| Start all six | `npm run pm2:start` |
| Status table | `npm run pm2:status` (or `npx pm2 status`) |
| Live logs, all | `npm run pm2:logs` (Ctrl+C leaves the view, the apps keep running) |
| Last lines of one | `npx pm2 logs message-service --lines 20 --nostream` |
| Live CPU / memory | `npx pm2 monit` (q to quit) |
| Restart one | `npx pm2 restart message-service` |
| Restart all six (after a code or `.env` change) | `npm run pm2:restart` |
| Stop all six (they stay in the list) | `npm run pm2:stop` |
| Remove all six from PM2 | `npm run pm2:delete` |
| Stop PM2 itself | `npx pm2 kill` |

The stop/delete scripts name `ecosystem.config.js`, so they touch only these six
apps. Do not use `pm2 delete all`; it removes every app in your PM2 session.

## Start and check (step by step)

1. Stop every manually started copy (Ctrl+C in each terminal), then start PM2
   clean, so it takes the environment of this terminal:

   ```powershell
   npx pm2 kill
   Get-Service MySQL80                      # Status: Running
   npm run build; npm test                  # syntax OK, 3 passed / 0 failed
   ```

2. Start and look at the table:

   ```powershell
   npm run pm2:start
   npm run pm2:status
   ```

   Expected: six rows **online** with restarts (↺) at 0: `instance-3001`,
   `instance-3002`, `instance-3003`, `load-balancer`, `socket-gateway`,
   `message-service`. A row that shows `errored`, or ↺ climbing every few
   seconds, is crashing: read its error log (step 3).

3. Check each program started properly:

   ```powershell
   npx pm2 logs socket-gateway --lines 20 --nostream
   npx pm2 logs message-service --lines 20 --nostream
   npx pm2 logs load-balancer --lines 20 --nostream
   ```

   Expected: gateway `socket gateway on port 6100` and
   `auth events on udp 127.0.0.1:4001`; message service `MySQL connected` and
   `connected to gateway`, no `redis error`; balancer `UDP heartbeats on
   127.0.0.1:4000` and all three instances UP. Also
   `Invoke-RestMethod http://localhost:3000/__lb/status | ConvertTo-Json -Depth 4`
   shows `"udp": true` for 3001-3003.

4. Auto-restart (the reason to use PM2): kill a program and watch PM2 bring it
   back.

   ```powershell
   $svcPid = npx pm2 pid message-service
   Stop-Process -Id $svcPid
   npx pm2 status
   ```

   Expected: `message-service` is online again within about 1 s with ↺ = 1 and
   a new pid; its log shows `connected to gateway` again; chat still works.

5. Planned failover (an instance that stays down): PM2 does not restart an app
   that was stopped with `pm2 stop`.

   ```powershell
   npx pm2 stop instance-3002
   1..6 | ForEach-Object { curl.exe -s -D - -o NUL http://localhost:3000/api/health | Select-String 'X-Served-By' }
   npx pm2 start instance-3002
   ```

   Expected: while stopped, every answer comes from 3001 or 3003 and the
   dashboard marks 3002 DOWN; after the start it is UP again.

6. Open `http://localhost:3000/` and follow the demo flow below, then run the
   integration test (see Validation).

7. Finish: `npm run pm2:stop` (or `npm run pm2:delete`), then `npx pm2 kill`.

Logs: `logs/pm2-<name>-out-<id>.log` and `logs/pm2-<name>-error-<id>.log` (PM2
adds the id from the status table, e.g. `pm2-socket-gateway-out-5.log`). They grow
without limit; optional rotation: `npx pm2 install pm2-logrotate`.

After a Windows restart nothing starts by itself (`pm2 startup` does not
support Windows); run `npm run pm2:start` again. `npx pm2 save` followed later
by `npx pm2 resurrect` also restores the saved list.

PM2 Plus (pm2.io account, `pm2 link`) is optional and not needed here. When
linked, the PM2 daemon sends process data to pm2.io; the link keys are secrets
(never commit or paste them). `npx pm2 unlink` disconnects.

## Demo flow

1. Register or log in from the Home page in one browser.
2. Open **Messaging** in a second browser and log in as a different user.
3. Use an online contact or enter the other user's 9-digit Xid.
4. Send a text message; confirm it appears as a chat bubble.
5. Choose a PNG/JPEG under 5 MiB and send it.
6. On the recipient page, choose **Save image**. The browser saves a local file
   and stores a local IndexedDB copy before acknowledging the server.
7. Confirm the recipient can still see the image in **Saved on this device**.
8. Upload a profile picture. It should remain available and appear beside the
   account in online/friend lists.

Database checks in Workbench:

```sql
SELECT COUNT(*) AS remaining_message_images
FROM chat_practice.message_media;

SELECT user_xid, media_kind, original_name, mime_type, size_bytes
FROM chat_practice.user_media;
```

After a recipient successfully downloads and acknowledges an image, its
`message_media` row should be removed. Profile-picture rows in `user_media`
should remain.

## Validation

Run the local checks:

```powershell
npm run build
npm test
```

Run the integration test with PM2 services online:

```powershell
$env:SG_URL='http://localhost:6100'
$env:TEST_DB_PATH='true'
node scripts/integration-test.js
```

For failover and UDP-heartbeat coverage. **Under PM2** the test's
`Stop-Process` is undone by auto-restart after about 1 s, so step 9 (UDP DOWN
after about 3 s) is expected to fail and step 8 may be served by the restarted
instance; ignore the test's "Restart it: node scripts/start-instances.js" hint
(that would start a second copy on a busy port). Use step 5 above for failover
under PM2, or run these two steps with the manual `npm run cluster` setup:

```powershell
$env:TEST_FAILOVER='true'
$env:TEST_UDP='true'
node scripts/integration-test.js
Remove-Item Env:TEST_FAILOVER, Env:TEST_UDP -ErrorAction SilentlyContinue
```

## Troubleshooting

| Symptom | Check |
|---|---|
| T4 reports `ENOTFOUND` for Redis | The Redis hostname is invalid, deleted, or not resolvable. Replace the endpoint privately in `.env`, then restart `message-service`. |
| `Stream isn't writeable` from ioredis | A Redis command ran while the connection was down and offline queuing is disabled. Fix Redis connectivity; do not treat the mover as successful. |
| MySQL access denied | Confirm the `chatapp` account host/password matches the local `.env`, then restart the affected PM2 processes. |
| Browser cannot connect to gateway | Check `socket-gateway` status and confirm it is on port 6100 with the correct local `.env`. |
| Image upload rejected | Only PNG/JPEG files up to 5 MiB are accepted; the server checks both MIME type and image signature. |
| Image remains in MySQL | Confirm the recipient is the logged-in recipient, the full response downloaded, and the download acknowledgement returned successfully. |
