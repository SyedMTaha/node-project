const test = require('node:test');
const assert = require('node:assert/strict');
const users = require('../services/userStore');

test('finds accounts by username or falls back to a nine-digit Xid', async (t) => {
  const originalFindByUsername = users.findByUsername;
  const originalFindByXid = users.findByXid;
  let xidLookups = 0;
  users.findByUsername = async (value) => {
    if (value === 'alex') return { username: 'alex', xid: '000000001' };
    if (value === '000000003') return { username: 'numeric-name', xid: '000000005' };
    return null;
  };
  users.findByXid = async (value) => {
    xidLookups++;
    return value === '000000002' ? { username: 'sam', xid: value } : null;
  };
  t.after(() => {
    users.findByUsername = originalFindByUsername;
    users.findByXid = originalFindByXid;
  });

  assert.equal((await users.findByLoginIdentifier('alex')).xid, '000000001');
  assert.equal((await users.findByLoginIdentifier('000000002')).username, 'sam');
  assert.equal((await users.findByLoginIdentifier('000000003')).username, 'numeric-name');
  assert.equal(await users.findByLoginIdentifier('unknown'), null);
  assert.equal(xidLookups, 1);
});
