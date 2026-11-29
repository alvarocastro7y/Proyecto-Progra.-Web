// Las cuentas nuevas usan bcrypt; scrypt sigue admitido para solicitudes anteriores.
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

export function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password, encoded) {
  if (typeof encoded === 'string' && /^\$2[aby]\$/.test(encoded)) {
    return bcrypt.compareSync(password, encoded);
  }
  const parts = typeof encoded === 'string' ? encoded.split('$') : [];
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  try {
    const expected = Buffer.from(parts[2], 'base64url');
    const actual = crypto.scryptSync(password, parts[1], expected.length);
    return expected.length === 32 && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
