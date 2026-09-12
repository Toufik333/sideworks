/**
 * Centralized input validation & sanitization for ConvoPro1.
 * All user-supplied data must pass through these helpers before use.
 */

// Strip HTML tags and trim whitespace to prevent XSS
export function sanitizeString(str, maxLen = 255) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/<[^>]*>/g, '')   // strip HTML tags
    .replace(/[<>"'`]/g, '')   // strip remaining dangerous chars
    .trim()
    .slice(0, maxLen);
}

// RFC-5322 inspired email pattern (permissive but catches obvious garbage)
const EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

export function validateEmail(email) {
  if (!email || typeof email !== 'string') return { valid: false, message: 'Email is required.' };
  const cleaned = email.trim().toLowerCase().slice(0, 254);
  if (!EMAIL_REGEX.test(cleaned)) return { valid: false, message: 'Please enter a valid email address.' };
  return { valid: true, value: cleaned };
}

export function validatePassword(password) {
  if (!password || typeof password !== 'string') return { valid: false, message: 'Password is required.' };
  if (password.length < 8) return { valid: false, message: 'Password must be at least 8 characters.' };
  if (password.length > 128) return { valid: false, message: 'Password is too long (max 128 characters).' };
  if (!/[A-Z]/.test(password)) return { valid: false, message: 'Password must contain at least one uppercase letter.' };
  if (!/[0-9]/.test(password)) return { valid: false, message: 'Password must contain at least one number.' };
  return { valid: true, value: password };
}

export function validateUsername(username) {
  if (!username || typeof username !== 'string') return { valid: false, message: 'Username is required.' };
  const cleaned = sanitizeString(username, 50);
  if (cleaned.length < 2) return { valid: false, message: 'Username must be at least 2 characters.' };
  if (cleaned.length > 50) return { valid: false, message: 'Username is too long (max 50 characters).' };
  // Only allow letters, numbers, underscores, hyphens
  if (!/^[a-zA-Z0-9_\- ]+$/.test(cleaned)) {
    return { valid: false, message: 'Username may only contain letters, numbers, spaces, underscores, and hyphens.' };
  }
  return { valid: true, value: cleaned };
}

// Validate an array of card IDs (must all be strings, no HTML)
export function validateCardIds(ids) {
  if (!Array.isArray(ids)) return [];
  return ids
    .filter(id => typeof id === 'string' && id.length > 0 && id.length < 100)
    .map(id => sanitizeString(id, 100))
    .slice(0, 5000); // hard cap to prevent payload abuse
}
