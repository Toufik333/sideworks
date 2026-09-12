/**
 * In-memory rate limiter for API routes.
 * Uses a sliding-window approach per IP address.
 * In production at scale, swap the store for Redis.
 */

// Map<ip, { count, resetAt }>
const store = new Map();

// Cleanup old entries every 5 minutes to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt <= now) store.delete(key);
  }
}, 5 * 60 * 1000);

/**
 * @param {Request} request - Next.js request object
 * @param {object} options
 * @param {number} options.limit      - Max requests per window
 * @param {number} options.windowSecs - Window size in seconds
 * @returns {{ limited: boolean, remaining: number, resetAt: number }}
 */
export function rateLimit(request, { limit = 10, windowSecs = 60 } = {}) {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = (forwarded ? forwarded.split(',')[0] : '127.0.0.1').trim();
  const key = `${ip}:${request.nextUrl?.pathname ?? ''}`;

  const now = Date.now();
  const windowMs = windowSecs * 1000;

  let entry = store.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + windowMs };
    store.set(key, entry);
  }

  entry.count += 1;
  const remaining = Math.max(0, limit - entry.count);
  const limited = entry.count > limit;

  return { limited, remaining, resetAt: entry.resetAt };
}
