/**
 * Automated Security & Hardening Test Suite for ConvoPro1
 * Verifies:
 * 1. Security Headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options)
 * 2. Rate Limiting on Auth Endpoints
 * 3. Honeypot Bot Trap Detection
 * 4. Input Validation & Password Complexity Enforcement
 * 5. Projection Trimming (Password hash never leaked)
 */

const BASE_URL = 'http://localhost:3000';

async function runSecurityTests() {
  console.log('🔒 Starting Security & Hardening Verification Suite...\n');
  let passed = 0;
  let failed = 0;

  // Helper
  const assert = (condition, testName) => {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName}`);
      failed++;
    }
  };

  try {
    // 1. Check Security Headers
    console.log('--- 1. Testing HTTP Security Headers ---');
    const rootRes = await fetch(`${BASE_URL}/api/conversations`);
    const hsts = rootRes.headers.get('strict-transport-security');
    const xfo = rootRes.headers.get('x-frame-options');
    const xcto = rootRes.headers.get('x-content-type-options');
    const csp = rootRes.headers.get('content-security-policy');
    const poweredBy = rootRes.headers.get('x-powered-by');

    assert(Boolean(hsts && hsts.includes('max-age=')), 'HSTS (Strict-Transport-Security) enforced');
    assert(xfo === 'DENY', 'X-Frame-Options set to DENY');
    assert(xcto === 'nosniff', 'X-Content-Type-Options set to nosniff');
    assert(Boolean(csp && csp.includes("default-src 'self'")), 'Content-Security-Policy configured');
    assert(!poweredBy, 'X-Powered-By header disabled/hidden');

    // 2. Testing Password Complexity & Input Validation
    console.log('\n--- 2. Testing Input Validation & Password Rules ---');
    const weakPassRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'attacker@evil.com',
        username: 'validuser',
        password: '123', // Too short, no uppercase
      }),
    });
    const weakPassData = await weakPassRes.json();
    assert(
      weakPassRes.status === 400 && !weakPassData.success,
      `Weak password rejected (Status 400: "${weakPassData.message}")`
    );

    const invalidEmailRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'invalid-email-format',
        username: 'validuser',
        password: 'SecurePassword123!',
      }),
    });
    const invalidEmailData = await invalidEmailRes.json();
    assert(
      invalidEmailRes.status === 400 && !invalidEmailData.success,
      `Malformed email rejected (Status 400: "${invalidEmailData.message}")`
    );

    // 3. Testing Bot Honeypot Trap
    console.log('\n--- 3. Testing Honeypot Bot Trap ---');
    const botRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'bot@spamnetwork.com',
        username: 'spambot',
        password: 'SpamPassword123!',
        website_hp: 'i-am-a-bot-crawling-forms', // Honeypot filled!
      }),
    });
    const botData = await botRes.json();
    assert(
      botRes.status === 200 && !botData.user,
      'Bot honeypot triggered: synthetic response returned without creating account'
    );

    // 4. Testing Projection Trimming & Password Leak Prevention
    console.log('\n--- 4. Testing Projection Trimming & Leak Prevention ---');
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `sec_test_${Date.now()}@example.com`,
        username: 'SecurityTester',
        password: 'SuperSecurePassword2026!',
      }),
    });
    const regData = await regRes.json();
    assert(regData.success, 'Valid user registered successfully');
    assert(
      regData.user && !regData.user.password && !regData.user.__v,
      'Projection trimmed: password and __v are never returned to client'
    );

    // 5. Testing Rate Limiting
    console.log('\n--- 5. Testing Sliding-Window Rate Limiter ---');
    let rateLimited = false;
    for (let i = 0; i < 18; i++) {
      const burstRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'ratelimit_target@example.com',
          password: 'WrongPassword123!',
        }),
      });
      if (burstRes.status === 429) {
        rateLimited = true;
        break;
      }
    }
    assert(rateLimited, 'Brute-force attack blocked with 429 Too Many Requests');

    console.log(`\n========================================`);
    console.log(`Security Test Summary: ${passed} Passed, ${failed} Failed`);
    console.log(`========================================\n`);
  } catch (err) {
    console.error('Security test run error:', err);
  }
}

runSecurityTests();
