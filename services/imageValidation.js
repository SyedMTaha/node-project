const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const signatures = {
  'image/png': Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  'image/jpeg': Buffer.from([0xff, 0xd8, 0xff]),
};

function validateImage(contentType, body) {
  const signature = signatures[contentType];
  if (!signature || !Buffer.isBuffer(body)) return 'only PNG and JPEG images are supported';
  if (body.length === 0 || body.length > MAX_IMAGE_BYTES) return 'image must be between 1 byte and 5 MiB';
  if (body.length < signature.length || !body.subarray(0, signature.length).equals(signature)) {
    return 'image content does not match its declared type';
  }
  return null;
}

module.exports = { MAX_IMAGE_BYTES, validateImage };
