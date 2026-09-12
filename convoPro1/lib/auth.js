import jwt from 'jsonwebtoken';

/**
 * JWT_SECRET MUST be set in .env / .env.local.
 * We intentionally throw at startup if it is missing in production
 * so a misconfigured deploy fails loudly rather than silently using a weak key.
 */
function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('[Auth] JWT_SECRET environment variable is not set. Refusing to start in production without it.');
    }
    // Development-only fallback — never use in production
    console.warn('[Auth] WARNING: JWT_SECRET not set. Using insecure dev fallback. Set JWT_SECRET in .env.local');
    return 'convopro_INSECURE_dev_only_fallback_do_not_use_in_prod';
  }
  return secret;
}

export function signToken(payload) {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: '30d',
    algorithm: 'HS256',
  });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

export function getAuthUserFromRequest(request) {
  let token = null;

  // Prefer HTTP-only cookie (more secure)
  const cookieHeader = request.headers.get('cookie') || '';
  const cookieMatch = cookieHeader.match(/convopro_token=([^;]+)/);
  if (cookieMatch) {
    token = decodeURIComponent(cookieMatch[1]);
  }

  // Fallback: Authorization header (for API clients)
  if (!token) {
    const authHeader = request.headers.get('authorization') || '';
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    }
  }

  if (!token) return null;
  return verifyToken(token);
}
