const Redis = require('ioredis');
require('dotenv').config({ quiet: true });

// Redis is optional. If REDIS_URL is empty (or we are running tests)
// every function here just does nothing and the app reads from postgres.
let redis = null;

if (process.env.REDIS_URL && process.env.NODE_ENV !== 'test') {
  redis = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false, // fail fast if redis is down
  });

  let warned = false;
  redis.on('error', (err) => {
    if (!warned) {
      console.log('Redis not available, cache is off:', err.message);
      warned = true;
    }
  });
  redis.on('ready', () => {
    warned = false;
    console.log('Connected to Redis');
  });
}

const REPORT_TTL = 60 * 60; // 1 hour

async function getCache(key) {
  if (!redis) return null;
  try {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    return null;
  }
}

async function setCache(key, value) {
  if (!redis) return;
  try {
    await redis.set(key, JSON.stringify(value), 'EX', REPORT_TTL);
  } catch (err) {
    // ignore, cache is not important
  }
}

// called whenever a reading is added / edited / deleted
async function clearUserReports(userId) {
  if (!redis) return;
  try {
    const keys = await redis.keys(`report:${userId}:*`);
    if (keys.length > 0) {
      await redis.del(keys);
    }
  } catch (err) {
    // ignore
  }
}

module.exports = { getCache, setCache, clearUserReports };
