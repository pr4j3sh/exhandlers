const mongoose = require("mongoose");

/**
 * Connects to a MongoDB database using Mongoose.
 *
 * @async
 * @function initMongo
 * @param {Object} config - MongoDB connection configuration.
 * @param {string} config.uri - MongoDB connection URI.
 * @param {Object} [config.mongooseConfig={}] - Additional Mongoose connection options.
 *   See the official mongoose package documentation for more details:
 *   @see {@link https://www.npmjs.com/package/mongoose}
 *
 * @returns {Promise<Object>} Resolves to the Mongoose connection when connected.
 *
 * @throws {Error} Rejects if `config.uri` is missing or the connection fails.
 *
 * @example
 * ```js
 * const mongoose = await initMongo({ uri: "mongodb://localhost:27017/mydb" });
 * ```
 */
async function initMongo({ uri, ...mongooseConfig } = {}) {
  if (!uri) {
    throw new Error("mongo: config.uri is required");
  }
  try {
    await mongoose.connect(uri, mongooseConfig);
    console.log("connected to mongodb");
    return mongoose.connection;
  } catch (error) {
    throw new Error(`mongo: connection failed - ${error.message}`);
  }
}

module.exports = { initMongo };
