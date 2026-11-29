// Serverless MongoDB Atlas client helper for Vercel functions.
// Reuses the MongoClient promise on globalThis across warm invocations to avoid TCP/TLS connection churn.
const { MongoClient } = require('mongodb');

const MONGODB_URI = (process.env.MONGODB_URI || '').trim();
const MONGODB_DB = (process.env.MONGODB_DB || 'bazaar').trim();

function isMongoConfigured() {
  return Boolean(MONGODB_URI);
}

function _getClientPromise() {
  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured.');
  }
  if (!globalThis._bzrMongoClientPromise) {
    const client = new MongoClient(MONGODB_URI, {
      // Serverless per-instance cap: prevents Atlas cluster connection exhaustion across concurrent Lambdas
      maxPoolSize: 5,
      // Avoid holding idle connections/RAM when traffic is quiet
      minPoolSize: 0,
      // Release unused sockets quickly between bursts
      maxIdleTimeMS: 15000,
      // Fail fast if Atlas network access / IP allowlist blocks the connection
      connectTimeoutMS: 8000,
      // Prevent hanging DB queries on Vercel serverless timeouts
      socketTimeoutMS: 20000,
      // Quick replica-set election / server selection failover
      serverSelectionTimeoutMS: 8000
    });
    globalThis._bzrMongoClientPromise = client.connect().catch(err => {
      // Clear cached failed promise so the next request can retry cleanly
      globalThis._bzrMongoClientPromise = null;
      throw err;
    });
  }
  return globalThis._bzrMongoClientPromise;
}

async function getDb() {
  const client = await _getClientPromise();
  return client.db(MONGODB_DB);
}

async function getUsersCollection() {
  const db = await getDb();
  const col = db.collection('users');
  if (!globalThis._bzrUsersIndexed) {
    await Promise.all([
      col.createIndex({ emailLower: 1 }, { unique: true, name: 'uniq_email_lower' }),
      col.createIndex({ usernameLower: 1 }, { unique: true, name: 'uniq_username_lower' })
    ]);
    globalThis._bzrUsersIndexed = true;
  }
  return col;
}

module.exports = {
  MONGODB_DB,
  isMongoConfigured,
  getDb,
  getUsersCollection
};
