cHTTP vs WEBSOCKETS:
half duplex - full duplex
request/response cycle - request/hand shake synced live communication
one way - two way 
usage: messaging apps, docs, live location, games, live stream, 
stateless connection open request - persistant stays open until closed


MIDDLEWARES:
express functions that run during the request response cycle 


server.js -	Starts the HTTP server, attaches WebSockets, loads .env
app.js - Builds the Express app: middleware, then routes, then error handling
routes/*.js	- Maps URL + method to a handler
controllers/*.js - The actual logic (what happens when the route is hit)
middleware/*.js - Reusable checks that run before or after handlers
websocket/index.js - Handles WebSocket connections and messages


--Learned About:
- 1. WS Package
- 2. JWT Tokenization (header, payload, signature)
- 3. Broadcasting
- 4. Server & Client side syncing
- 5. Middleware Implementation
- 6. Routes
- 7. Nodemon package
- 8. Socket.io (lib build on WS)
- 9. syncing test done
- 10. FS + Path Package
- 11. Pagination
- 12. E-tags for express
- 13. Rate limiter 429  
- 14. Multiple Instances
- 15. Load Balancer (distribute requests - user traffic with round robin, least connection, IP hash)
- 16. Round robin (in a sequential order)
- 17. Least connection (minimum connection per instance)
- 18. IP hash (based on the client ip address it sends request to the socket if same ip same instance)
- 19. Fill first (connection based on the socket limit )
- 20. Reverse proxy (HTTP proxy, WS proxy, Socket.io proxy)
- 21. Plausibale (New connections spilling to the next instance) ?
- 22. caveat (warning)
- 23. Multiple Sockets 
- 24. Commands for network request (HTTP): Invoke-RestMethod & curl.exe
- 25. Long Pooling (request over HTTP repeatedly by user) ?
- 26. Trust proxy (built-in express setting )
- 27. Sticky session (session affinity - load balancer remembers which instance served a client )
- 28. Pooling (group of server running same service )
- 29. Cookie session 
- 30. Callbacks (function to call something later)
- 31. Flight mode (current request being handled)
- 32. Gateway (main entry point of the project )
- 33. Redis (in app cache memory)
- 34. Redis cloud
- 35. SQL Workbench 
- 36. Dgram (node module & UDP is a protocol)
- 37. TCP (for connection building, delivery confirmed, handshake first, eg. API, emails, chats)
- 38. UDP (no handshake, delivery not confirmed, data can be lost, use heartbeats to identify, eg. live calls, live streaming, online games )
- 39. TTL (time to live)
- 40. Heartbeat ()
- 41. port 3000 (TCP - Load balancer)
- 42. port 3001,3002,3003 (instances)
- 43. port 4000 UDP (heartbeat)
- 44. port 6100 TCP (socket gateway)
- 45. port 6000 (X11)
- 46. query cost (MySql different query have different cost )
- 47. Terminal $env: UDP_Heartbeat: instances send UDP packet, Rate_limiter: off register and login, Queue_Max: wait for new connection  , SG_port: socket gateway port   , Gateway: url, Pending_Max: msg wait in redis, Mover_interval: check for old msg, Delete_every: empty DB & Redis  
- 48. Hashing/Encryption (bycrypt version 2b + 10 cost 2^10 rounds & random salt 16 random bytes)
- 49. Alias 
- 50. AWS Bucket
- 51. Binlog (binary log in MySQL)
- 52. DB-IP
- 53. MMDB (max mind database IP address lookup )
- 54. Proxy 39.32.0.1 (Pakistan) & 8.8.8.8 (US)
- 55. Cloudfare tunnel for public IP
- 56. MySQL MediumBLOB (Binary large object)
- 57. Mime type (String value for BLOB)
- 58. PM2 (Process Manager for node.js)
- 59. UDID (Unique device identifier)
- 60. Stored Procedures in MySql 
- 61. Collation in stored procedures (comparision)
- 62. utf8mb4_general_ci (older character set)
- 63. utf8mb4_0900_ai_ci (newer character set with case insensitive and accent insensitive)
- 64. Find in whole directory CTRL + SHIFT + F
- 65. Go to line CTRL + P + : + line number or CTRL + G
- 66. Code commit check
- 67. Ingress (the entry gate of the production Kubernetes cluster)
- 68. IndexedDB (any type, variable space based free disk space, asynchronous )
- 69. Localstorage (JSON format, only 5 MB, synchronous)
- 70. Appended URL's
- 71. Outbound vs Inbound endpoints
- 72. Cold/Warm cache (no data/ yes data)
- 73. IIS (Internet Information Services) web server built into windows uses .NET app




- Sprint 28: (05 OCT - 22 OCT)
- Load Balancer implementation.
- Multiple Sockets interconnections.
- Dgram implementation.
- Sticky Sessions.  


- Sprint 29: (26 OCT - 12 Nov)
- Hashing.
- Access denied across multiple devices
- Alias
- 1-1 chatting
- IP checking
- AWS Bucket
- PM2
- Cache (Redis) implementation
- Messages and Media deletion from server preserved only on local storage
- User location fetching through IP
- User conversation storage


Sprint 30: (16 NOV - 3 DEC)
- Xpal Sphere Transporter Issues
- Multiple device login issue
- Join via group link issue
- Fetching friend list issue
- App notification issue
- Call push notification issue
- Call reject issue user is busy


Sprint 31: (04 DEC - 24 DEC)
- Shifting from local to Dev URL's
- Dev DB connection
- Cross platform syncing
- Single device login only
- Delete for me event issue
- Terminate admin event issue
- sync user setting event issue


Sprint 32: (28 DEC - 14 JAN)
- IIS Manager introduction and api deployment
- Group event syncing issues
- Employee resetPin and privilleges event issue
