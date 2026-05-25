const redis = require('redis');

let client = null;

async function getRedisClient() {
  if (client && client.isOpen) return client;
  client = redis.createClient({
    socket: {
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
    },
    password: process.env.REDIS_PASSWORD || undefined,
  });
  client.on('error', (err) => console.error('Redis Error:', err));
  await client.connect();
  return client;
}

async function closeRedis() {
  if (client) await client.quit();
}

module.exports = { getRedisClient, closeRedis };
