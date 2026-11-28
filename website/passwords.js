// Formato propio para nuevas cuentas: scrypt de Node, sal aleatoria y comparación constante.
import crypto from 'crypto';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('base64url');
  const hash = crypto.scryptSync(password, salt, 32).toString('base64url');
  return ['scrypt', salt, hash].join('$');
}

export function verifyPassword(password, encoded) {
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
