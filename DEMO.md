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

## Start and inspect PM2

Before starting, stop any manually launched project processes in their own
terminals with Ctrl+C. Do not use `pm2 delete all`; it can remove unrelated
applications from your PM2 session.

From the project root:

```powershell
npm run pm2:start
pm2 status
```

Expected: six named processes are online:

- `instance-3001`
- `instance-3002`
- `instance-3003`
- `load-balancer`
- `socket-gateway`
- `message-service`

The browser entry point is `http://localhost:3000/`. Use the Messaging link to
open the one-to-one chat.

To view logs:

```powershell
npm run pm2:logs
```

PM2 also writes separate files under `logs/`, one output and one error file per
process. To restart one service:

```powershell
pm2 restart message-service
```

To stop the six demo processes without affecting unrelated PM2 apps:

```powershell
pm2 stop instance-3001
pm2 stop instance-3002
pm2 stop instance-3003
pm2 stop load-balancer
pm2 stop socket-gateway
pm2 stop message-service
```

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

For failover and UDP-heartbeat coverage:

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
