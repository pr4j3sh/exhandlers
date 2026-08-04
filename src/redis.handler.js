const { createClient } = require("redis");

/**
 * Initializes a Redis client using the `redis` package.
 *
 * @async
 * @function initRedis
 * @param {Object} config - Redis configuration options.
 *   See the official redis package documentation for more details:
 *   @see {@link https://www.npmjs.com/package/redis}
 *
 * @param {string} config.url - Redis connection URL.
 * @param {Object} [config.redisConfig={}] - Additional redis client configuration options.
 * @returns {Promise<Object>} Resolves to a connected Redis client instance.
 *
 * @throws {Error} Rejects if `config.url` is missing or the connection fails.
 *
 * @example
 * ```js
 * const redisClient = await initRedis({ url: "redis://localhost:6379" });
 * ```
 */
async function initRedis({ url, ...redisConfig } = {}) {
  if (!url) {
    throw new Error("redis: config.url is required");
  }
  const client = createClient({ url, ...redisConfig });

  client.on("error", (error) => {
    console.error(`redis: ${error.message}`);
  });

  try {
    await client.connect();
    console.log("connected to redis");
    return client;
  } catch (error) {
    throw new Error(`redis: connection failed - ${error.message}`);
  }
}

module.exports = { initRedis };
