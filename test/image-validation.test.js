const test = require('node:test');
const assert = require('node:assert/strict');
const { MAX_IMAGE_BYTES, validateImage } = require('../services/imageValidation');

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0x00]);

test('accepts PNG and JPEG bytes matching their MIME type', () => {
  assert.equal(validateImage('image/png', png), null);
  assert.equal(validateImage('image/jpeg', jpeg), null);
});

test('rejects unsupported, mismatched, empty, and oversized uploads', () => {
  assert.match(validateImage('application/pdf', png), /only PNG and JPEG/);
  assert.match(validateImage('image/jpeg', png), /does not match/);
  assert.match(validateImage('image/png', Buffer.alloc(0)), /between 1 byte/);
  assert.match(validateImage('image/png', Buffer.concat([png, Buffer.alloc(MAX_IMAGE_BYTES)])), /between 1 byte/);
});
