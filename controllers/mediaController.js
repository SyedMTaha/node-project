const { randomUUID } = require('crypto');
const db = require('../services/db');
const { validateImage } = require('../services/imageValidation');

function imageBody(req, res) {
  const error = validateImage(req.headers['content-type'], req.body);
  if (error) {
    const status = error.includes('between 1 byte') ? 413 : 415;
    res.status(status).json({ error });
    return null;
  }
  return req.body;
}

function fileName(req) {
  const value = String(req.headers['x-file-name'] || 'image');
  return value.replace(/[^\w.\- ()]/g, '_').slice(0, 255) || 'image';
}

exports.uploadMessage = async (req, res, next) => {
  try {
    const content = imageBody(req, res);
    if (!content) return;
    const recipient = String(req.query.to || '');
    if (!/^\d{9}$/.test(recipient) || recipient === req.user.xid) {
      return res.status(400).json({ error: 'a different recipient xid is required' });
    }
    const [[user]] = await db.execute('SELECT user_xid FROM users WHERE user_xid = ?', [recipient]);
    if (!user) return res.status(404).json({ error: 'No such user found.' });
    await db.execute(
      'DELETE FROM message_media WHERE sent_at IS NULL AND created_at < CURRENT_TIMESTAMP(3) - INTERVAL 1 DAY'
    );
    const mediaId = randomUUID();
    await db.execute(
      `INSERT INTO message_media
       (media_id, message_uid, sender_xid, recipient_xid, original_name, mime_type, size_bytes, content)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [mediaId, mediaId, req.user.xid, recipient, fileName(req), req.headers['content-type'], content.length, content]
    );
    res.status(201).json({ mediaId, name: fileName(req), mimeType: req.headers['content-type'], sizeBytes: content.length });
  } catch (err) {
    next(err);
  }
};

exports.cancelMessageUpload = async (req, res, next) => {
  try {
    await db.execute(
      'DELETE FROM message_media WHERE media_id = ? AND sender_xid = ? AND sent_at IS NULL',
      [req.params.mediaId, req.user.xid]
    );
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

exports.downloadMessage = async (req, res, next) => {
  try {
    const [[media]] = await db.execute(
      `SELECT original_name, mime_type, size_bytes, content
         FROM message_media
        WHERE media_id = ? AND recipient_xid = ? AND sent_at IS NOT NULL AND downloaded_at IS NULL`,
      [req.params.mediaId, req.user.xid]
    );
    if (!media) return res.status(404).json({ error: 'media not found or already downloaded' });
    res.setHeader('Content-Type', media.mime_type);
    res.setHeader('Content-Length', media.size_bytes);
    res.setHeader('Content-Disposition', `inline; filename="${media.original_name.replace(/["\\\r\n]/g, '_')}"`);
    res.send(media.content);
  } catch (err) {
    next(err);
  }
};

exports.acknowledgeMessageDownload = async (req, res, next) => {
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [result] = await connection.execute(
      'UPDATE message_media SET downloaded_at = CURRENT_TIMESTAMP(3) WHERE media_id = ? AND recipient_xid = ? AND downloaded_at IS NULL',
      [req.params.mediaId, req.user.xid]
    );
    if (!result.affectedRows) {
      await connection.rollback();
      return res.status(404).json({ error: 'media not found or already acknowledged' });
    }
    await connection.execute('DELETE FROM message_media WHERE media_id = ? AND recipient_xid = ?', [req.params.mediaId, req.user.xid]);
    await connection.commit();
    res.status(204).send();
  } catch (err) {
    if (connection) await connection.rollback();
    next(err);
  } finally {
    if (connection) connection.release();
  }
};

exports.uploadProfile = async (req, res, next) => {
  try {
    const content = imageBody(req, res);
    if (!content) return;
    await db.execute(
      `INSERT INTO user_media
       (user_xid, media_kind, original_name, mime_type, size_bytes, content)
       VALUES (?, 'profile_picture', ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE original_name = VALUES(original_name),
         mime_type = VALUES(mime_type), size_bytes = VALUES(size_bytes), content = VALUES(content)`,
      [req.user.xid, fileName(req), req.headers['content-type'], content.length, content]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
};

exports.downloadProfile = async (req, res, next) => {
  try {
    const [[media]] = await db.execute(
      `SELECT original_name, mime_type, size_bytes, content
         FROM user_media
        WHERE user_xid = ? AND media_kind = 'profile_picture'`,
      [req.params.xid]
    );
    if (!media) return res.status(404).json({ error: 'profile picture not found' });
    res.setHeader('Content-Type', media.mime_type);
    res.setHeader('Content-Length', media.size_bytes);
    res.setHeader('Content-Disposition', `inline; filename="${media.original_name.replace(/["\\\r\n]/g, '_')}"`);
    res.send(media.content);
  } catch (err) {
    next(err);
  }
};
