const amqplib = require("amqplib");

/**
 * Establishes a connection to a RabbitMQ server.
 *
 * @async
 * @function initQueue
 * @param {Object} config - AMQP connection configuration.
 * @param {string} config.uri - The AMQP server connection URI.
 * @param {Object} [config.amqpOptions={}] - Additional amqplib socket options.
 *   See the official amqplib package documentation for more details:
 *   @see {@link https://www.npmjs.com/package/amqplib}
 *
 * @returns {Promise<Object>} Resolves to a RabbitMQ connection instance.
 *
 * @throws {Error} Rejects if `config.uri` is missing or the connection fails.
 *
 * @example
 * ```js
 * const conn = await initQueue({ uri: "amqp://localhost" });
 * const channel = await conn.createChannel();
 * ```
 */
async function initQueue({ uri, ...amqpOptions } = {}) {
  if (!uri) {
    throw new Error("amqp: config.uri is required");
  }
  try {
    const conn = await amqplib.connect(uri, amqpOptions);
    console.log("connected to amqp");
    return conn;
  } catch (error) {
    throw new Error(`amqp: connection failed - ${error.message}`);
  }
}

module.exports = { initQueue };