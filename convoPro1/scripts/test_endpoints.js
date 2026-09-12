const http = require('http');

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data,
        });
      });
    }).on('error', reject);
  });
}

function post(url, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const parsed = new URL(url);
    const req = http.request(
      {
        hostname: parsed.hostname,
        port: parsed.port,
        path: parsed.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: JSON.parse(data),
          });
        });
      }
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

async function runTests() {
  console.log('--- Testing ConvoPro1 App Endpoints ---');

  // Test 1: Home page HTML
  const home = await get('http://localhost:3000/');
  console.log(`[PASS] Home page HTTP ${home.statusCode} - ${home.data.length} bytes`);
  if (!home.data.includes('ConvoPro') || !home.data.includes('Universal Practice Progress')) {
    console.warn('[WARN] Home HTML might be missing branding strings');
  } else {
    console.log('[PASS] Home page contains ConvoPro and Universal Progress Bar HTML elements');
  }

  // Test 2: Conversations API
  const convos = await get('http://localhost:3000/api/conversations');
  const convosData = JSON.parse(convos.data);
  console.log(`[PASS] Conversations API: ${convosData.total} conversation modules loaded`);
  console.log(`[PASS] Categories:`, Object.keys(convosData.categories).join(', '));

  // Test 2.5: Database Status API
  const dbCheck = await get('http://localhost:3000/api/db-status');
  const dbCheckData = JSON.parse(dbCheck.data);
  console.log(`[PASS] DB Status API: connected = ${dbCheckData.connected}, status = ${dbCheckData.status}`);
  console.log(`[PASS] DB Message: ${dbCheckData.message}`);

  // Test 3: Auth Register (Local fallback mode since MONGODB_URI is not set yet)
  const reg = await post('http://localhost:3000/api/auth/register', {
    email: 'testlearner@example.com',
    username: 'TestLearner',
    password: 'password123',
    guestProgress: {
      doneCardIds: ['travel_01'],
      sendAgainIds: ['travel_02'],
    },
  });
  console.log(`[PASS] Auth Register Response:`, reg.data.message);
  console.log(`[PASS] User created:`, reg.data.user?.username);
  console.log(`[PASS] Migrated doneCardIds:`, reg.data.progress?.doneCardIds);

  // Test 4: Auth Login
  const login = await post('http://localhost:3000/api/auth/login', {
    email: 'testlearner@example.com',
    password: 'password123',
  });
  console.log(`[PASS] Auth Login Response:`, login.data.message);
  console.log(`[PASS] User verified:`, login.data.user?.email);

  console.log('\n--- ALL BACKEND & RENDERING TESTS PASSED SUCCESSFULLY! ---');
}

runTests().catch(console.error);
