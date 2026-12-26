const crypto = require('crypto');
const { promisify } = require('util');
const scrypt = promisify(crypto.scrypt);

const SESSION_HOURS = 12;
const MAX_FAILED_LOGINS = 10;
const LOCK_MINUTES = 5;

// -------------------------------------------------------------
// PASSWORD
// -------------------------------------------------------------
// Format tersimpan: scrypt$<salt>$<hash>
const isHashed = (stored) => stored.startsWith('scrypt$');

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${hash.toString('hex')}`;
}

async function verifyPassword(password, stored) {
  if (!isHashed(stored)) return false;
  const [, salt, hash] = stored.split('$');
  return crypto.timingSafeEqual(await scrypt(password, salt, 64), Buffer.from(hash, 'hex'));
}

// -------------------------------------------------------------
// TOKEN LOGIN
// -------------------------------------------------------------
// Password (hash) user ikut ditandatangani, jadi token lama gugur saat password diganti
function sign(user, expires, secret) {
  return crypto.createHmac('sha256', secret).update(`${user.id}.${expires}.${user.password}`).digest('hex');
}

function createToken(user, secret) {
  const expires = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  return `${user.id}.${expires}.${sign(user, expires, secret)}`;
}

// Mengembalikan user pemilik token, atau null jika token tidak sah
async function verifyToken(token, secret, findUser) {
  const [id, expires, signature] = String(token).split('.');
  if (!id || !signature || !(Number(expires) > Date.now())) return null;

  const user = await findUser(id);
  if (!user || user.status === 'Nonaktif') return null;

  const expected = Buffer.from(sign(user, expires, secret));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return null;
  return user;
}

// -------------------------------------------------------------
// PEMBATAS PERCOBAAN LOGIN
// -------------------------------------------------------------
const failures = new Map(); // key -> { count, until }

function isLocked(key) {
  const entry = failures.get(key);
  if (entry && entry.until < Date.now()) failures.delete(key);
  return (failures.get(key)?.count || 0) >= MAX_FAILED_LOGINS;
}

function recordFailure(key) {
  if (failures.size > 5000) failures.clear();
  const count = (failures.get(key)?.count || 0) + 1;
  failures.set(key, { count, until: Date.now() + LOCK_MINUTES * 60 * 1000 });
}

const clearFailures = (key) => failures.delete(key);

module.exports = { isHashed, hashPassword, verifyPassword, createToken, verifyToken, isLocked, recordFailure, clearFailures };
