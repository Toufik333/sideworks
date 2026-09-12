import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

/**
 * Global is used here to maintain a cached connection across hot reloads
 * in development.
 */
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = {
    conn: null,
    promise: null,
    status: 'idle', // 'connected' | 'connecting' | 'failed' | 'not_configured'
    lastError: null,
    isIpError: false,
    message: '',
    checkedAt: null,
  };
}

export function isMongoConfigured() {
  const uri = process.env.MONGODB_URI || MONGODB_URI;
  return Boolean(
    uri &&
    !uri.includes('your_username') &&
    !uri.includes('<username>') &&
    uri.startsWith('mongodb')
  );
}

export async function connectToDatabase(forceRetry = false) {
  const uri = process.env.MONGODB_URI || MONGODB_URI;

  if (!isMongoConfigured()) {
    cached.status = 'not_configured';
    cached.message = 'MongoDB URI is not configured in .env file.';
    cached.isIpError = false;
    cached.checkedAt = new Date();
    return null;
  }

  if (forceRetry) {
    cached.conn = null;
    cached.promise = null;
    try {
      await mongoose.disconnect();
    } catch (e) {}
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    cached.status = 'connected';
    cached.message = 'Connected successfully to MongoDB.';
    cached.isIpError = false;
    cached.checkedAt = new Date();
    return cached.conn;
  }

  if (!cached.promise) {
    cached.status = 'connecting';
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000, // Timeout fast (5s) if IP not whitelisted
      connectTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
    };

    cached.promise = mongoose
      .connect(uri, opts)
      .then((mongooseInstance) => {
        cached.status = 'connected';
        cached.lastError = null;
        cached.isIpError = false;
        cached.message = 'Connected to MongoDB Atlas.';
        cached.checkedAt = new Date();
        console.log('[MongoDB] Connected successfully to database');
        return mongooseInstance;
      })
      .catch((err) => {
        const errMsg = err.message || '';
        const isIpError =
          err.name === 'MongooseServerSelectionError' ||
          errMsg.toLowerCase().includes('whitelist') ||
          errMsg.toLowerCase().includes('timed out') ||
          errMsg.toLowerCase().includes('timeout') ||
          errMsg.toLowerCase().includes('enotfound') ||
          errMsg.toLowerCase().includes('econnrefused');

        cached.status = 'failed';
        cached.lastError = errMsg;
        cached.isIpError = isIpError;
        cached.message = isIpError
          ? 'Database is not linked or responding. Please add your current IP to MongoDB Atlas Network Access.'
          : `Database error: ${errMsg}`;
        cached.checkedAt = new Date();

        console.error('[MongoDB] Connection error:', errMsg);
        cached.promise = null;
        return null;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    return null;
  }

  return cached.conn;
}

export async function getDatabaseStatus(forceRetry = false) {
  if (!isMongoConfigured()) {
    return {
      connected: false,
      status: 'not_configured',
      isIpError: false,
      message: 'MongoDB URI is not linked or set in .env yet.',
    };
  }

  const conn = await connectToDatabase(forceRetry);
  const isConnected = Boolean(conn && mongoose.connection.readyState === 1);

  return {
    connected: isConnected,
    status: cached.status,
    isIpError: cached.isIpError,
    message: cached.message || (isConnected ? 'Connected to MongoDB' : 'Database is not responding or linked. Please add your IP to Mongo.'),
    lastError: cached.lastError,
    checkedAt: cached.checkedAt,
  };
}

export default connectToDatabase;
