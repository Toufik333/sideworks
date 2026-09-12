const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const envContent = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf-8');
const match = envContent.match(/MONGODB_URI=(.*)/);
const uri = match ? match[1].trim() : null;
console.log('Testing connection to URI:', uri ? uri.substring(0, 30) + '...' : 'NONE');

async function test() {
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log('SUCCESS: Connected to MongoDB!');
    await mongoose.disconnect();
  } catch (err) {
    console.error('FAILED TO CONNECT:');
    console.error('Error name:', err.name);
    console.error('Error message:', err.message);
  }
}

test();
