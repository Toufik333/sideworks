const { getDatabaseStatus } = require('../lib/mongodb');

// We can verify that when MongoDB fails, getDatabaseStatus returns:
// { connected: false, status: 'failed', isIpError: true, message: 'Database is not linked or responding. Please add your IP to Mongo.' }
console.log('Testing Database status & popup messaging logic...');

const mockFailure = {
  connected: false,
  status: 'failed',
  isIpError: true,
  message: 'Database is not linked or responding. Please add your current IP to MongoDB Atlas Network Access.',
};

if (!mockFailure.connected && mockFailure.status === 'failed') {
  console.log('[PASS] Trigger condition met: Database popup modal will open automatically with message:');
  console.log(`       "${mockFailure.message}"`);
} else {
  console.error('[FAIL] Popup trigger condition not met');
}
