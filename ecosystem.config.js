const path = require('path');
const root = __dirname;
const log = (name, stream) => path.join(root, 'logs', `pm2-${name}-${stream}.log`);

const instance = (port) => ({
  name: `instance-${port}`,
  script: 'server.js',
  cwd: root,
  exec_mode: 'fork',
  instances: 1,
  autorestart: true,
  restart_delay: 1000,
  max_restarts: 10,
  out_file: log(`instance-${port}`, 'out'),
  error_file: log(`instance-${port}`, 'error'),
  time: true,
  env: {
    PORT: String(port),
    INSTANCE_ID: `instance-${port}`,
    AUTH_EVENTS: 'true',
    UDP_HEARTBEAT: 'true',
    RATE_LIMIT_DISABLED: 'true',
  },
});

module.exports = {
  apps: [
    instance(3001),
    instance(3002),
    instance(3003),
    {
      name: 'load-balancer',
      script: 'loadbalancer/lb.js',
      cwd: root,
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      restart_delay: 1000,
      out_file: log('load-balancer', 'out'),
      error_file: log('load-balancer', 'error'),
      time: true,
      env: {
        LB_PORT: '3000',
        ALGO: 'ip-hash',
        HARD_LIMIT: 'false',
        QUEUE_MAX: '0',
        UDP_HEARTBEAT: 'true',
        DEMO_GATEWAY_URL: 'http://localhost:6100',
      },
    },
    {
      name: 'socket-gateway',
      script: 'gateway/socket-gateway.js',
      cwd: root,
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      restart_delay: 1000,
      out_file: log('socket-gateway', 'out'),
      error_file: log('socket-gateway', 'error'),
      time: true,
      env: { SG_PORT: '6100', AUTH_EVENTS: 'true', AUTH_UDP_PORT: '4001' },
    },
    {
      name: 'message-service',
      script: 'microservices/message-service/index.js',
      cwd: root,
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      restart_delay: 1000,
      out_file: log('message-service', 'out'),
      error_file: log('message-service', 'error'),
      time: true,
      env: { GATEWAY_URL: 'http://localhost:6100', PENDING_MAX_S: '300', MOVER_INTERVAL_S: '30' },
    },
  ],
};
